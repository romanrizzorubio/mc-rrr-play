import {TARGET_ALL_PLAYERS} from 'mc-shared';

import {
    getConditionExcludePaths,
    getExcludedTargets,
    isExcludedTarget,
} from '../utils/target-condition-utils.js';
import {checkConditionWithEffectiveTraits} from '../utils/effective-condition.js';

import {Effect} from './effect.js';

export class ForEachEffect extends Effect {
    constructor({effectDefinition, condition, ...params}) {
        super({...params, condition: undefined});

        if (!effectDefinition || typeof effectDefinition !== 'object' ||
            Array.isArray(effectDefinition)) {
            throw new TypeError('ForEachEffect requires an effect definition.');
        }
        if (condition && (typeof condition !== 'object' ||
            Array.isArray(condition))) {
            throw new TypeError('ForEachEffect condition must be an object.');
        }
        getConditionExcludePaths(condition);

        this.effectDefinition = effectDefinition;
        this.condition = condition;
        this.results = [];
        this.refreshTarget = true;
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.results = [];
    }
    filterTarget(target, params) {
        if (!super.filterTarget(target, params)) {
            return false;
        }

        if (!this.condition) {
            return true;
        }

        const excludedTargets = getExcludedTargets(
            getConditionExcludePaths(this.condition),
            params
        );
        if (isExcludedTarget(target, excludedTargets)) {
            return false;
        }

        return true;
    }
    async filterTargetsByCondition(targets, condition, params) {
        const filteredTargets = [];
        for (const target of targets) {
            if (Array.isArray(target)) {
                const filtered = await this.filterTargetsByCondition(
                    target,
                    condition,
                    params
                );
                if (filtered.length) {
                    filteredTargets.push(filtered);
                }
            } else {
                const conditionContext = Object.create(target);
                conditionContext.player = params.player;
                if (await checkConditionWithEffectiveTraits(
                    conditionContext,
                    condition
                )) {
                    filteredTargets.push(target);
                }
            }
        }

        return filteredTargets;
    }
    async getValidTarget(params) {
        return this.getTargets(params);
    }
    async getTargets(params) {
        const validTargets = await super.getValidTarget(params);
        const targets = validTargets.length === 1 &&
            Array.isArray(validTargets[0]) ?
            validTargets[0] :
            validTargets;
        const targetCondition = {...this.condition};
        delete targetCondition.exclude;
        const filteredTargets = Object.keys(targetCondition).length ?
            await this.filterTargetsByCondition(
                targets,
                targetCondition,
                params
            ) :
            targets;
        if (this.target !== TARGET_ALL_PLAYERS) {
            return filteredTargets;
        }

        const players = this.match?.players;
        const initialPlayerIndex = Array.isArray(players) ?
            players.indexOf(this.match?.initialPlayer) :
            -1;
        if (initialPlayerIndex < 0) {
            return filteredTargets;
        }

        const turnOrder = players.slice(initialPlayerIndex)
            .concat(players.slice(0, initialPlayerIndex));
        const remainingTargets = new Set(filteredTargets);

        return [
            ...turnOrder.filter(target => remainingTargets.delete(target)),
            ...filteredTargets.filter(target => remainingTargets.delete(target)),
        ];
    }
    async getTargetSelectionEntries(params) {
        const targets = await this.getTargets(params);
        const entries = [];

        for (const target of targets) {
            entries.push({
                effect: this.createTargetEffect(),
                params: this.getTargetParams(params, target),
                isResolutionChild: true,
            });
        }

        return entries;
    }
    createTargetEffect() {
        const effect = this.match.effectsFactory.parseEffect(this.effectDefinition);
        if (!effect) {
            throw new Error('ForEachEffect could not create its nested effect.');
        }

        effect.ability = this.ability;

        return effect;
    }
    getTargetParams(params, target) {
        const isPlayer = target?.isPlayer;

        return {
            ...params,
            ...(isPlayer ? {player: target, targetPlayer: target} : {}),
            forEachTarget: target,
        };
    }
    async canRun(params) {
        const targets = await this.getTargets(params);

        return this.promisesSequentialSome(targets, async target => {
            const effect = this.createTargetEffect();

            return effect.canRun(this.getTargetParams(params, target));
        });
    }
    async prepare(params) {
        this.selectedTarget = await this.getTargets(params);
    }
    async execute(params) {
        this.results = [];
        const targets = Array.isArray(this.selectedTarget) ?
            this.selectedTarget :
            this.selectedTarget ? [this.selectedTarget] : [];

        for (const target of targets) {
            const effect = this.createTargetEffect();
            const targetParams = this.getTargetParams(params, target);
            targetParams.forEachResults = [...this.results];
            if (effect.target === this.target) {
                effect.selectedTarget = target;
                effect.refreshTarget = false;
            }

            await effect.runEffect(targetParams);
            this.results.push(effect);

            if (effect.paymentCancelled) {
                this.paymentCancelled = true;
                return false;
            }
        }
    }
    isResolved() {
        return this.results.some(effect => effect.isResolved());
    }
    isFullResolved() {
        return this.results.every(effect => effect.isFullResolved());
    }
}
