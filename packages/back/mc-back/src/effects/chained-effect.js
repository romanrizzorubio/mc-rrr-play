import {TARGET_PARENT} from 'mc-shared';
import {getCurrentVillainStage} from '../utils/target-utils.js';

import {Effect} from './effect.js';

export class ChainedEffect extends Effect {
    static getNestedEffects(value) {
        if (value instanceof Effect) {
            return [value];
        }

        return Array.isArray(value) ?
            value.flatMap(nested => this.getNestedEffects(nested)) :
            [];
    }
    static inheritTargetCondition(effect, target, condition, visited = new Set()) {
        if (visited.has(effect)) {
            return;
        }
        visited.add(effect);

        if (effect.target === target && !effect.condition) {
            effect.condition = condition;
            effect.validTarget.condition = condition;
        }

        Object.values(effect)
            .flatMap(value => this.getNestedEffects(value))
            .forEach(nestedEffect =>
                this.inheritTargetCondition(
                    nestedEffect,
                    target,
                    condition,
                    visited
                ));
    }
    constructor({
// ChainedEffect
        effects = [],
        hasAdditional = false,
        outputParams = [],
        deckId,
    }) {
        super(arguments[0]);

        this.effects = effects;
        this.hasAdditional = hasAdditional;
        this.outputParams = outputParams;
        this.deckId = deckId;

        if (hasAdditional &&
            (effects.length < 2 ||
                !Number.isFinite(effects[0]?.damageModifier))) {
            throw new TypeError(
                'An additional-damage chain requires a damage effect first.'
            );
        }

        effects.forEach(effect => {
            if (!effect.target) {
                effect.target = this.target;
            }
            if (this.condition?.name) {
                this.constructor.inheritTargetCondition(
                    effect,
                    this.target,
                    this.condition
                );
            }

            return effect;
        });
    }
    get ability() {
        return super.ability;
    }
    set ability(ability) {
        super.ability = ability;
        this.effects.forEach(effect => {
            effect.ability = ability;
        });
    }
    get activationEnd() {
        return this.effects.every(effect => effect.activationEnd);
    }
    isResolved() {
        return this.effects.some(effect => effect.resolved);
    }
    isFullResolved() {
        return this.effects.every(effect => effect.fullResolved);
    }
    async getCostPaymentEffects(params) {
        const newParams = await this.getEffectParams(params);
        const effects = await Promise.all(this.effects.map(effect =>
            effect.getCostPaymentEffects(newParams)));

        return effects.flat();
    }
    async getEffectParams(params) {
        const {selectedTarget} = this;
        const effectParams = {...params};
        delete effectParams.showSingleTargetDialog;
        const targetPlayer = selectedTarget && selectedTarget.isPlayer ?
            selectedTarget :
            params.targetPlayer;
        const parentTargets = selectedTarget === undefined ?
            (await this.getValidTarget(params)).flat(Infinity) :
            selectedTarget === null ?
                [] :
                Array.isArray(selectedTarget) ?
                    selectedTarget.flat(Infinity) :
                    [selectedTarget];

        return {
            ...effectParams,
            effects: this.effects,
            parentTargets,
            ...(targetPlayer ? {targetPlayer} : {}),
        };
    }
    getPaymentResourcePreferences() {
        return [
            ...super.getPaymentResourcePreferences(),
            ...this.effects.flatMap(effect =>
                effect.getPaymentResourcePreferences())
        ];
    }
    getExclusivePaymentResourcePreferences() {
        return [
            ...super.getExclusivePaymentResourcePreferences(),
            ...this.effects.flatMap(effect =>
                effect.getExclusivePaymentResourcePreferences())
        ];
    }
    async confirmBeforeResolve(params) {
        const effectParams = await this.getEffectParams(params);
        for (const effect of this.effects) {
            if (typeof effect.confirmBeforeResolve === 'function' &&
                await effect.canRun(effectParams) &&
                !await effect.confirmBeforeResolve(effectParams)) {
                return false;
            }
        }

        return true;
    }
    requiresAll(params) {
        if (this.isCost) {
            return true;
        }
        if (Object.hasOwn(params, 'triggeredEffect')) {
            return false;
        }

        return Boolean(params.isCost || params.costPaymentSession?.requireAllCosts);
    }
    async getCanRunParams(params) {
        if (this.selectedTarget !== undefined ||
            params.targetPlayer?.isPlayer ||
            this.validTarget.isAllTarget({target: this.target})) {
            return [await this.getEffectParams(params)];
        }

        const targets = (await this.getValidTarget(params)).flat(Infinity);
        const playerTargets = targets.filter(target => target?.isPlayer);
        if (!playerTargets.length) {
            return [await this.getEffectParams(params)];
        }

        return Promise.all(playerTargets.map(async targetPlayer => ({
            ...await this.getEffectParams({...params, targetPlayer}),
            parentTargets: [targetPlayer],
            targetPlayer,
        })));
    }
    async canRun(params) {
        if (this.showCancel && this.selectedTarget === null) {
            return true;
        }

        const effectParams = await this.getCanRunParams(params);

        if (this.requiresAll(params)) {
            for (const newParams of effectParams) {
                const deferredOutputParams = new Set(
                    params.deferredOutputParams || []
                );
                let canRun = true;
                for (const effect of this.effects) {
                    if (!await effect.canRun({
                        ...newParams,
                        deferredOutputParams,
                    })) {
                        canRun = false;
                        break;
                    }
                    (effect.outputParams || []).forEach(param =>
                        deferredOutputParams.add(param));
                }

                if (canRun) {
                    return true;
                }
            }

            return false;
        }

        if (this.hasAdditional) {
            return this.promisesSequentialSome(effectParams, newParams =>
                this.effects[0].canRun(newParams));
        }

        return this.promisesSequentialSome(effectParams, newParams =>
            this.promisesSequentialSome(this.effects, effect =>
                effect.canRun(newParams)));
    }
    async prepare(params) {
        await super.prepare(params);

        await this.promisesSequential(this.effects, async effect => {
            if (effect.target === this.target ||
                effect.target === TARGET_PARENT) {
                effect.selectedTarget = this.selectedTarget;
            } else if (effect.refreshTarget &&
                !params.preserveNestedSelectedTargets &&
                !params.preselectedEffectTargets?.has(effect)) {
                effect.selectedTarget = undefined;
            }
        });

        return this.selectedTarget;
    }
    async prepareCost(params, session) {
        if (!await super.prepareCost(params, session)) {
            return false;
        }

        const {effectParams} = session.getPreparedEffect(this);
        const newParams = await this.getEffectParams(effectParams);
        const deferredOutputParams = new Set(
            params.deferredOutputParams ||
            effectParams.deferredOutputParams ||
            []
        );
        // Prepared children share this context so earlier outputs reach later ones.
        newParams.deferredOutputParams = deferredOutputParams;
        session.prepareExecutionParams(this, newParams);

        for (const effect of this.effects) {
            if (!await effect.prepareCost(newParams, session)) {
                return false;
            }
            (effect.outputParams || []).forEach(param =>
                deferredOutputParams.add(param));
        }
        delete newParams.deferredOutputParams;

        return true;
    }
    async execute(params) {
        if (this.showCancel && this.selectedTarget === null) {
            this.paymentCancelled = true;
            return;
        }

        const requiresAll = this.requiresAll(params);
        const newParams = params.costPaymentSession?.getExecutionParams(this) ||
            await this.getEffectParams(params);

        const effects = this.hasAdditional ?
            [...this.effects.slice(1), this.effects[0]] :
            this.effects;
        await this.promisesSequential(effects, async effect => {
            this.selectedTarget = getCurrentVillainStage(
                this.selectedTarget,
                this.match
            );
            if (effect.target === this.target ||
                effect.target === TARGET_PARENT) {
                effect.selectedTarget = this.selectedTarget;
            }

            if (newParams.costPaymentSession?.isPrepared(effect) ||
                await effect.canRun(newParams)) {
                await effect.runEffect(newParams);

                if (effect.paymentCancelled) {
                    this.paymentCancelled = true;
                    return false;
                }

                if (requiresAll && !effect.isFullResolved()) {
                    return false;
                }
            } else if (requiresAll) {
                return false;
            }
        });

        this.outputParams.forEach(param => {
            params[param] = newParams[param];
        });
    }
}