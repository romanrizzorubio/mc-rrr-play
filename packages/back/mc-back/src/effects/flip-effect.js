import {
    PRIORITY_CONSTANT,
    PRIORITY_FORCED_RESPONSE,
    PRIORITY_RESPONSE,
    TARGET_ALTEREGO_SIDE,
    TARGET_HERO_SIDE,
    TARGET_SIDE,
    TRIGGER_SUPERHERO_FLIPS,
    TRIGGER_THIS_FLIP,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
    FORM_TYPE_ENERGY,
} from 'mc-shared';
import {ValidTarget} from '../targets/valid-target.js';

import {Effect} from './effect.js';
import {RevealEncounterEffect} from './reveal-encounter-effect.js';

export class FlipEffect extends Effect {
    static async canFlipTarget(target, params, sideIndex) {
        if (!target) {
            return true;
        }

        const card = target.parent?.sides?.includes(target) ?
            target.parent :
            target;
        const selectedSide = Number.isInteger(sideIndex) ?
            card.sides?.[sideIndex] :
            undefined;
        if (card.isForm &&
            card.currentSide?.form === FORM_TYPE_ENERGY &&
            selectedSide &&
            selectedSide.form !== FORM_TYPE_ENERGY) {
            return true;
        }

        if (!card.isSuperhero && !card.isForm) {
            return true;
        }

        const owner = card.owner;
        if (!owner?.isPlayer || typeof owner.canFlip !== 'function') {
            return true;
        }

        return owner.canFlip({...params, card});
    }
    constructor({
        deferTriggers = false,
        formTarget,
        identityChange = false,
        selectedFormTarget,
        sideIndex,
    }) {
        super(arguments[0]);

        if (sideIndex !== undefined &&
            (!Number.isInteger(sideIndex) || sideIndex < 0)) {
            throw new TypeError('FlipEffect sideIndex must be a non-negative integer.');
        }

        this.deferTriggers = deferTriggers;
        this.formTarget = formTarget;
        this.identityChange = identityChange;
        this.selectedFormTarget = selectedFormTarget;
        this.sideIndex = sideIndex;
        this.blocked = false;
    }
    async canFlipTarget(target, params) {
        const card = target.parent?.sides?.includes(target) ?
            target.parent :
            target;
        const sideIndex = this.sideIndex ??
            (this.selectedFormTarget ?
                card.sides?.indexOf(this.selectedFormTarget) :
                undefined);

        return FlipEffect.canFlipTarget(target, params, sideIndex);
    }
    getTargetDialogCard(target) {
        if (this.formTarget !== TARGET_SIDE || !target.isForm) {
            return undefined;
        }

        return target.sides?.find(side =>
            side.isForm && side !== target.currentSide);
    }
    filterTarget(card) {
        if (super.filterTarget.apply(this, arguments)) {
            const {formTarget} = this;

            switch (formTarget) {
                case TARGET_ALTEREGO_SIDE:
                    return !card.isAlterEgo;
                case TARGET_HERO_SIDE:
                    return !card.isHero ||
                        Boolean(card.sides?.some(side =>
                            side.isHero && side !== card.currentSide));
            }

            return true;
        }

        return false;
    }

    async prepare(params) {
        await super.prepare(params);

        if (this.sideIndex !== undefined) {
            this.selectedFormTarget = this.selectedTarget?.sides?.[this.sideIndex];
            if (!this.selectedFormTarget) {
                throw new RangeError(
                    `FlipEffect sideIndex ${this.sideIndex} is not available on the selected card.`
                );
            }

            return;
        }

        if (!this.selectedFormTarget) {
            const {formTarget} = this;
            const dialogTitle = formTarget === TARGET_HERO_SIDE ?
                'Elige tu identidad de héroe' :
                formTarget === TARGET_ALTEREGO_SIDE ?
                    'Elige tu identidad de alter ego' :
                    formTarget === TARGET_SIDE ?
                        'Elige tu identidad' :
                        undefined;

            const selectsHeroSide = formTarget === TARGET_HERO_SIDE;
            const validTarget = new ValidTarget({
                match: this.match,
                ...(selectsHeroSide ? {
                    filter: side => side.isHero,
                } : {}),
            });

            this.selectedFormTarget = await validTarget.selectTarget({
                ...params,
                card: this.selectedTarget,
                target: selectsHeroSide ? TARGET_SIDE : formTarget,
                ...(!params.dialogTitle && dialogTitle ? {dialogTitle} : {}),
            });
        }
    }

    async canRun(params) {
        if (!await super.canRun(params)) {
            return false;
        }

        const targets = (await this.getValidTarget(params)).flat(Infinity);

        return this.promisesSequentialSome(targets, target =>
            this.canFlipTarget(target, params));
    }

    async execute(params) {
        const {selectedTarget, selectedFormTarget} = this;
        const {sides} = selectedTarget;
        const {own} = params;
        const sideIndex = sides.indexOf(selectedFormTarget);

        this.blocked = !await this.canFlipTarget(selectedTarget, params);
        if (this.blocked) {
            return;
        }

        if (own && selectedTarget.isSuperhero) {
            selectedTarget.flipped = true;
        }

        if (typeof selectedTarget.flipToSide === 'function') {
            await selectedTarget.flipToSide(sideIndex, {
                ...params,
                reveal: async card => {
                    const revealEffect = new RevealEncounterEffect({
                        selectedTarget: card,
                        putInPlay: true,
                        match: this.match,
                    });
                    await revealEffect.runEffect({
                        ...params,
                        player: params.player || this.match.initialPlayer,
                    });
                },
            });
        } else {
            selectedTarget.endTriggers();
            selectedTarget.selectedSide = sideIndex;
            await selectedTarget.initTriggers(params);
        }

        if (typeof selectedTarget.flipToSide !== 'function') {
            await selectedTarget.refresh();
        }
        const {owner} = selectedTarget;
        if (owner && owner.isPlayer) {
            await owner.hand.refresh();
        }

        const triggerTypes = [TRIGGER_THIS_FLIP];
        const isSuperhero = selectedTarget.isSuperhero;
        const changesForm = isSuperhero || selectedTarget.isForm;
        const changesIdentity = isSuperhero ||
            (this.identityChange && selectedTarget.isForm);
        if (owner?.isPlayer && changesIdentity) {
            triggerTypes.push(
                TRIGGER_SUPERHERO_FLIPS,
                TRIGGER_YOUR_SUPERHERO_FLIPS,
            );
        }
        const triggerParams = {
            ...this.getTriggersParams(params),
            card: selectedTarget,
            triggeredCard: selectedTarget,
            ...(owner?.isPlayer && changesForm ? {player: owner} : {}),
        };

        const resolveTriggers = async () => {
            await this.trigger(PRIORITY_CONSTANT, triggerTypes, triggerParams);
            await this.trigger(
                PRIORITY_FORCED_RESPONSE,
                triggerTypes,
                triggerParams
            );
            await this.trigger(PRIORITY_RESPONSE, triggerTypes, triggerParams);
        };
        if (this.deferTriggers) {
            const callbacks = params.deferredTriggerCallbacks;
            if (!Array.isArray(callbacks)) {
                throw new TypeError(
                    'FlipEffect deferTriggers requires an enclosing simultaneous effect.'
                );
            }

            callbacks.push(resolveTriggers);
        } else {
            await resolveTriggers();
        }
    }
    isResolved() {
        return !this.blocked;
    }
}