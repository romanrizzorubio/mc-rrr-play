import {
    ABILITY_ACTION,
    TARGET_YOUR_HERO,
} from 'mc-shared';

import {Effect} from './effect.js';
import {PlayCardEffect} from './play-card-effect.js';

export class PlayCardActionEffect extends Effect {
    constructor({
        costReduction = 0,
        ignoreResourceCost = false,
        requiresSharedTrait = true,
    }) {
        const params = arguments[0];
        const requiresHeroTrait = requiresSharedTrait && !ignoreResourceCost;
        const defaultCondition = requiresHeroTrait ?
            {sharedTraitsWith: TARGET_YOUR_HERO} :
            undefined;
        const condition = params.condition === undefined ?
            defaultCondition :
            requiresHeroTrait && !Array.isArray(params.condition) ?
                {
                    ...params.condition,
                    sharedTraitsWith: params.condition.sharedTraitsWith ??
                        TARGET_YOUR_HERO,
                } :
                params.condition;
        super({...params, condition});

        if (!Number.isFinite(costReduction) || costReduction < 0) {
            throw new TypeError('PlayCardActionEffect costReduction must be a non-negative number.');
        }
        if (typeof ignoreResourceCost !== 'boolean') {
            throw new TypeError('PlayCardActionEffect ignoreResourceCost must be a boolean.');
        }
        if (typeof requiresSharedTrait !== 'boolean') {
            throw new TypeError('PlayCardActionEffect requiresSharedTrait must be a boolean.');
        }

        this.costReduction = costReduction;
        this.ignoreResourceCost = ignoreResourceCost;
        this.requiresSharedTrait = requiresSharedTrait;
        this.playCardEffect = undefined;
    }
    filterTarget(card, params) {
        if (card === this.ability?.card ||
            !super.filterTarget(card, params) ||
            !card.isPlayerCard ||
            card.isResource) {
            return false;
        }

        return true;
    }
    async getPlayableTargets(params) {
        const candidates = (await super.getValidTarget(params)).flat(Infinity);
        const playable = [];

        for (const card of candidates) {
            const playCardEffect = new PlayCardEffect({
                abilityType: ABILITY_ACTION,
                card,
                ignoreResourceCost: this.ignoreResourceCost,
                match: this.match,
            });
            playCardEffect.modifyCost = -this.costReduction;

            if (await playCardEffect.canRun({
                ...params,
                card,
                playCardEffect,
                checkOnly: true,
            })) {
                playable.push(card);
            }
        }

        return playable;
    }
    async getValidTarget(params) {
        const targets = await this.getPlayableTargets(params);

        if (!this.selectedTarget) {
            return targets;
        }

        return targets.includes(this.selectedTarget) ?
            [this.selectedTarget] :
            [];
    }
    async selectTarget(params) {
        const targets = await this.getPlayableTargets(params);
        if (params.selectedTarget &&
            (params.fixedPreselectedTarget ||
                params.preselectedEffectTargets?.has(this))) {
            return targets.includes(params.selectedTarget) ?
                params.selectedTarget :
                null;
        }

        return this.validTarget.selectSingleTarget(targets, params);
    }
    isResolved() {
        return this.playCardEffect?.played ?? false;
    }
    isFullResolved() {
        return this.isResolved();
    }
    async execute(params) {
        const {player} = params;
        const card = this.selectedTarget;
        if (!card) {
            this.paymentCancelled = true;
            return;
        }

        const candidates = await this.getPlayableTargets(params);
        if (!candidates.includes(card)) {
            this.paymentCancelled = true;
            return;
        }

        const playCardEffect = new PlayCardEffect({
            abilityType: ABILITY_ACTION,
            card,
            ignoreResourceCost: this.ignoreResourceCost,
            match: this.match,
        });
        playCardEffect.modifyCost = -this.costReduction;
        this.playCardEffect = playCardEffect;

        const playParams = {...params};
        delete playParams.ability;
        delete playParams.card;
        delete playParams.source;

        await playCardEffect.runEffect({
            ...playParams,
            card,
            match: this.match,
            player,
        });
        this.paymentCancelled = playCardEffect.paymentCancelled ||
            !playCardEffect.played;
    }
}
