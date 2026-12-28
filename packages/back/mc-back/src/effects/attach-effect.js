import {Effect} from './effect.js';
import {getAttachmentHost} from '../utils/attachment-utils.js';
import {checkCondition, path} from '../engine/utils.js';
import {splitTargetCondition} from '../utils/target-condition-utils.js';
import {GetTraitsEffect} from './get-traits-effect.js';

export class AttachEffect extends Effect {
    constructor({
        card,
        cardSource,
        cardCondition,
        fallbackCondition,
        fallbackTarget,
    }) {
        super(arguments[0]);

        this._card = card;
        this.cardSource = cardSource;
        this.cardCondition = cardCondition;
        this.referenceCard = cardSource === undefined ? this.card : undefined;
        this.fallbackCondition = fallbackCondition;
        this.fallbackTarget = fallbackTarget;
        this.usingFallbackTarget = false;
    }
    get card() {
        return this._card ?? this.ability?.card;
    }
    set card(card) {
        this._card = card;
    }
    getCard(params = {}) {
        if (this.cardSource === undefined) {
            this.referenceCard = this.card;

            return this.card;
        }

        const source = typeof this.cardSource === 'string' ?
            path({
                ...params,
                match: params.match ?? this.match,
            }, this.cardSource) :
            this.cardSource;
        if (source === undefined || source === null) {
            this.referenceCard = undefined;

            return undefined;
        }
        if (Array.isArray(source)) {
            const card = source.find(card =>
                card &&
                (!this.cardCondition ||
                    checkCondition(card, this.cardCondition)));
            this.referenceCard = card;

            return card;
        }
        if (typeof source === 'object') {
            const card = !this.cardCondition ||
                checkCondition(source, this.cardCondition) ?
                source :
                undefined;
            this.referenceCard = card;

            return card;
        }

        throw new TypeError(
            'AttachEffect cardSource must resolve to a card or card list.'
        );
    }
    async getValidTarget(params) {
        const targets = await this.getValidTargets(params);
        if (targets.length || !this.fallbackTarget || this.usingFallbackTarget) {
            return targets;
        }

        this.usingFallbackTarget = true;
        this.target = this.fallbackTarget;
        this.condition = this.fallbackCondition;
        this.validTarget.condition = this.fallbackCondition;

        return this.getValidTargets(params);
    }
    async getValidTargets(params) {
        const condition = this.condition;
        if (!condition || Array.isArray(condition) ||
            !Object.hasOwn(condition, 'traits')) {
            return super.getValidTarget(params);
        }

        const conditionWithoutTraits = {...condition};
        const requiredTraits = Array.isArray(conditionWithoutTraits.traits) ?
            conditionWithoutTraits.traits :
            [conditionWithoutTraits.traits];
        delete conditionWithoutTraits.traits;
        this.condition = conditionWithoutTraits;
        this.validTarget.condition = conditionWithoutTraits;

        try {
            const targets = await super.getValidTarget(params);

            return this.promisesSequentialFilter(targets.flat(Infinity), async target => {
                const traitsEffect = new GetTraitsEffect({
                    selectedTarget: target.currentSide ?? target,
                    match: this.match,
                });
                await traitsEffect.runEffect({
                    ...params,
                    player: target.controller ?? params.player,
                });

                return requiredTraits.some(trait =>
                    traitsEffect.traits.includes(trait));
            });
        } finally {
            this.condition = condition;
            this.validTarget.condition = condition;
        }
    }
    async selectTarget(params) {
        if (!(await this.getValidTarget(params)).length) {
            return null;
        }

        return super.selectTarget(params);
    }
    filterTarget(target, params) {
        const card = this.getCard(params);
        const {condition} = splitTargetCondition(this.condition);
        if (!card ||
            !super.filterTarget(target, params) ||
            (condition && !checkCondition(target, condition))) {
            return false;
        }

        return card.canAttach(target, params.player);
    }

    async execute(params) {
        const {selectedTarget} = this;
        const card = this.getCard(params);
        if (!card) {
            throw new TypeError(
                'AttachEffect requires a card or matching cardSource.'
            );
        }
        this.referenceCard = card;

        const attachedTo = getAttachmentHost(selectedTarget);

        if (card.attachedTo === attachedTo) {
            return;
        }

        const previousHost = card.attachedTo;
        if (previousHost) {
            await previousHost.removeAttached(card);
            card.attachedTo = undefined;
            await previousHost.refresh();
        }

        attachedTo.attached.push(card);
        card.attachedTo = attachedTo;

        await attachedTo.refresh();

        const attackEffect = [
            params.enemyActivation,
            params.activation?.effect,
            params.effect?.enemyActivation,
        ].find(effect =>
            effect?.isAttack &&
            effect.character === attachedTo &&
            typeof effect.resolveAttachedAttackModifiers === 'function');
        if (attackEffect) {
            await attackEffect.resolveAttachedAttackModifiers(card, params);
        }
    }
}