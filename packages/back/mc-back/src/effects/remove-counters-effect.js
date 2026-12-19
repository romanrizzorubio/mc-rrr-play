import {
    DIALOG_LIST,
    TARGET_CARD,
    TRIGGER_THIS_COUNTERS_REMOVED,
} from 'mc-shared';
import {path} from '../engine/utils.js';
import {checkConditionWithEffectiveTraits} from '../utils/effective-condition.js';
import {selectItemForResolution} from '../utils/select-item-for-resolution.js';
import {splitTargetCondition} from '../utils/target-condition-utils.js';
import {DiscardFromGameEffect} from './discard-from-game-effect.js';
import {Effect} from './effect.js';

export class RemoveCountersEffect extends Effect {
    constructor({
        count,
        upTo = false,
        allowZero = false,
        cards: cardsSource,
        chooseOrder = false,
        condition,
        ...params
    }) {
        super({
            ...params,
            condition: RemoveCountersEffect.stripTraitConditions(condition),
        });

        this.count = count;
        this.upTo = upTo;
        this.allowZero = allowZero;
        this.cardsSource = cardsSource;
        this.chooseOrder = chooseOrder;
        this.condition = condition;
        this.effectiveCondition = splitTargetCondition(condition).condition;
        if (typeof this.allowZero !== 'boolean') {
            throw new TypeError('RemoveCountersEffect allowZero must be a boolean.');
        }
        if (typeof this.chooseOrder !== 'boolean') {
            throw new TypeError('RemoveCountersEffect chooseOrder must be a boolean.');
        }
    }
    static hasTraitCondition(condition) {
        if (Array.isArray(condition)) {
            return condition.some(alternative =>
                RemoveCountersEffect.hasTraitCondition(alternative));
        }
        if (!condition || typeof condition !== 'object') {
            return false;
        }

        return Object.hasOwn(condition, 'traits') ||
            Object.values(condition).some(value =>
                RemoveCountersEffect.hasTraitCondition(value));
    }
    static stripTraitConditions(condition) {
        if (Array.isArray(condition)) {
            return condition.map(alternative =>
                RemoveCountersEffect.stripTraitConditions(alternative));
        }
        if (!condition || typeof condition !== 'object') {
            return condition;
        }

        return Object.entries(condition).reduce((result, [key, value]) => {
            if (key === 'traits' ||
                (key === 'not' &&
                    RemoveCountersEffect.hasTraitCondition(value))) {
                return result;
            }

            result[key] = RemoveCountersEffect.stripTraitConditions(value);

            return result;
        }, {});
    }
    getTargetParams(params) {
        if (this.cardsSource === undefined) {
            return params;
        }

        const cards = typeof this.cardsSource === 'string' ?
            path(params, this.cardsSource) :
            this.cardsSource;
        if (!Array.isArray(cards)) {
            throw new TypeError(
                'RemoveCountersEffect cards must resolve to a card list.'
            );
        }

        return {...params, cards};
    }
    async getValidTarget(params) {
        const targetParams = this.getTargetParams(params);
        const validTargets = await super.getValidTarget(targetParams);
        if (!RemoveCountersEffect.hasTraitCondition(this.effectiveCondition)) {
            return validTargets;
        }

        const filterEffectiveCondition = async targets => {
            const filteredTargets = [];
            for (const target of targets) {
                if (Array.isArray(target)) {
                    const filteredGroup = await filterEffectiveCondition(target);
                    if (filteredGroup.length) {
                        filteredTargets.push(filteredGroup);
                    }

                    continue;
                }

                if (!target) {
                    continue;
                }

                const conditionContext = Object.create(target);
                conditionContext.player = targetParams.player;
                if (await checkConditionWithEffectiveTraits(
                    conditionContext,
                    this.effectiveCondition
                )) {
                    filteredTargets.push(target);
                }
            }

            return filteredTargets;
        };
        const effectiveTargets = await filterEffectiveCondition(validTargets);
        const isPreselected = params.fixedPreselectedTarget ||
            params.preselectedEffectTargets?.has(this);
        if (isPreselected &&
            effectiveTargets.flat(Infinity).length !==
                validTargets.flat(Infinity).length) {
            return [];
        }

        return effectiveTargets;
    }
    async selectTarget(params) {
        const {selectedTarget} = this;
        const isPreselected = params.fixedPreselectedTarget ||
            params.preselectedEffectTargets?.has(this);
        if (isPreselected && selectedTarget) {
            return (await this.getValidTarget(params)).length ?
                selectedTarget :
                null;
        }
        if (selectedTarget && !this.refreshTarget) {
            return (await this.getValidTarget(params)).length ?
                selectedTarget :
                null;
        }

        const targetCandidates = (
            await this.getValidTarget(params)
        ).flat(Infinity);

        return this.validTarget.selectTarget({
            ...this.getTargetParams(params),
            ability: this.ability,
            source: this.source ?? params.source,
            target: this.target,
            selectCount: params.selectCount ?? this.selectCount,
            selectUpTo: this.selectUpTo,
            showCancel: params.showCancel ?? this.showCancel,
            showSingleTargetDialog:
                params.showSingleTargetDialog ??
                this.showSingleTargetDialog,
            ...(params.dialogTitle || this.dialogTitle ? {
                dialogTitle: params.dialogTitle || this.dialogTitle,
            } : {}),
            targetCandidates,
        });
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.removedCounters = 0;
        this.selectedCount = undefined;
        this.results = [];
        this.allTargetsFullResolved = true;
    }
    async getCount(params) {
        const count = this.paramsCalc ?
            await this.calculate(params) :
            this.count;

        if (!Number.isFinite(count) || count < 0) {
            throw new Error('RemoveCountersEffect requires a non-negative counter count.');
        }
        if (this.upTo && !Number.isSafeInteger(count)) {
            throw new Error('RemoveCountersEffect upTo requires an integer counter count.');
        }

        return count;
    }
    async getMaxSelectableCount(params, counters = Infinity) {
        let paymentTargetLimit = params.paymentTargetLimit;
        if (paymentTargetLimit === undefined && this.upTo) {
            paymentTargetLimit =
                await this.ability?.costs?.getPaymentTargetLimit?.({
                    ...params,
                    ability: this.ability ?? params.ability,
                    abilityEffect: this.ability?.effect,
                });
        }

        return Math.min(
            this.count,
            counters,
            paymentTargetLimit ?? Infinity
        );
    }
    filterTarget(card, params) {
        const isFixedCost = (this.isCost || params?.isCost) && !this.upTo;
        const hasAvailableCounters = isFixedCost ?
            card.counters >= this.count :
            this.allowZero || card.counters > 0;

        return hasAvailableCounters &&
            super.filterTarget.apply(this, arguments);
    }
    async canRun(params) {
        this.count = await this.getCount(params);

        const maxSelectableCount = this.upTo ?
            await this.getMaxSelectableCount(params) :
            this.count;

        return this.count > 0 &&
            (this.allowZero || maxSelectableCount > 0) &&
            super.canRun(params);
    }
    async prepare(params) {
        this.count = await this.getCount(params);
        await super.prepare(params);
    }
    isResolved() {
        return this.removedCounters > 0;
    }
    isFullResolved() {
        if (Array.isArray(this.selectedTarget)) {
            return this.allTargetsFullResolved;
        }

        return this.removedCounters === (
            this.upTo ? this.selectedCount : this.count
        );
    }
    getTriggersEnds(params) {
        const triggerTypes = super.getTriggersEnds(params);

        return Array.isArray(this.selectedTarget) ?
            triggerTypes :
            triggerTypes.concat(this.removedCounters > 0 ?
                [TRIGGER_THIS_COUNTERS_REMOVED] :
                []);
    }
    async selectCounterCount(params, maxCount) {
        if (!this.upTo) {
            return maxCount;
        }
        if (maxCount < 1) {
            throw new Error('RemoveCountersEffect upTo requires at least one available counter.');
        }

        const {player} = params;
        const card = this.ability?.card ?? params.card;
        if (!player) {
            throw new Error('RemoveCountersEffect upTo requires a player.');
        }
        const cardData = typeof card?.toObj === 'function' ?
            card.toObj(params) :
            undefined;
        const response = await this.openDialog({
            dialogType: DIALOG_LIST,
            hideOk: true,
            showCancel: true,
            targetPlayer: player.id || player.userId || player.name,
            targetPlayerName: player.name,
            title: this.dialogTitle || 'Elige cuántos contadores quieres quitar',
            data: {
                ...(cardData ? {card: cardData} : {}),
                    options: Array.from({length: maxCount}, (_value, index) => {
                        const count = index + 1;

                        return {
                            id: count,
                            text: `${count} ${count === 1 ? 'contador' : 'contadores'}`,
                        };
                    }),
                },
        });
        const selected = response?.selected;
        if (selected === null || selected === undefined) {
            this.paymentCancelled = true;

            return undefined;
        }

        const selectedCount = selected.id;
        if (!Number.isSafeInteger(selectedCount) ||
                selectedCount < 1 ||
                selectedCount > maxCount) {
            throw new Error('RemoveCountersEffect received an invalid counter count.');
        }

        return selectedCount;
    }
    async selectNextTarget(targets, params) {
        return selectItemForResolution({
            items: targets,
            openDialog: dialog => this.openDialog(dialog),
            targetPlayer: params.player,
            title: this.dialogTitle ||
                'Elige el próximo objetivo al que quitar un contador',
            showCounters: true,
            getCard: target => ({
                ...target.toObj(params),
                id: target.id,
            }),
            getText: target => target.toObj(params).name ??
                target.card?.name ??
                target.id,
            invalidSelectionMessage:
                'RemoveCountersEffect received an invalid target order selection.',
        });
    }
    async resolvePrepared(effectParams, triggersParams) {
        const victoryDisplayCount = this.match.victoryDisplay?.length || 0;

        await super.resolvePrepared(effectParams, triggersParams);

        if ((this.match.victoryDisplay?.length || 0) > victoryDisplayCount) {
            await this.refreshMatchAfterResolution(effectParams);
        }
    }
    async removeCountersFromTarget(selectedTarget, params) {
        const counters = selectedTarget.counters ?? 0;
        if (!Number.isSafeInteger(counters) || counters < 0) {
            throw new Error('RemoveCountersEffect requires a non-negative counter total.');
        }
        const maxCount = await this.getMaxSelectableCount(params, counters);
        const selectedCount = this.upTo ?
            await this.selectCounterCount(params, maxCount) :
            this.count;
        if (selectedCount === undefined) {
            return;
        }
        this.selectedCount = selectedCount;

        this.removedCounters = Math.min(
            this.selectedCount,
            counters
        );
        if (!this.removedCounters) {
            return;
        }

        selectedTarget.removeCounters(this.removedCounters);

        await selectedTarget.refresh();

        if (selectedTarget.counters < 1 && selectedTarget.uses) {
            if (selectedTarget.hasVictory) {
                await selectedTarget.moveToVictoryDisplay({
                    player: params.player,
                    refresh: false,
                    effectParams: params,
                });
            } else {
                const discardFromGameEffect = new DiscardFromGameEffect({
                    selectedTarget,
                    match: this.match,
                });

                await discardFromGameEffect.runEffect(params);
            }
        }
    }
    async execute(params) {
        const {selectedTarget} = this;
        if (!selectedTarget) {
            return;
        }
        if (!Array.isArray(selectedTarget)) {
            await this.removeCountersFromTarget(selectedTarget, params);

            return;
        }

        this.removedCounters = 0;
        this.selectedCount = 0;
        this.allTargetsFullResolved = true;
        this.results = [];
        const remainingTargets = selectedTarget.slice();
        while (remainingTargets.length) {
            const target = this.chooseOrder && remainingTargets.length > 1 ?
                await this.selectNextTarget(remainingTargets, params) :
                remainingTargets[0];
            remainingTargets.splice(remainingTargets.indexOf(target), 1);

            const effect = this.createInstance({
                target: TARGET_CARD,
                selectedTarget: target,
                ability: this.ability,
            });
            await effect.runEffect({
                ...params,
                card: target,
                resolvedCard: target,
                resolvedCards: selectedTarget,
            });

            this.removedCounters += effect.removedCounters;
            this.selectedCount += effect.selectedCount ?? 0;
            this.allTargetsFullResolved &&= effect.fullResolved;
            this.paymentCancelled ||= effect.paymentCancelled;
            this.results.push({
                target,
                effect,
                removedCounters: effect.removedCounters,
            });
            if (effect.paymentCancelled) {
                break;
            }
        }
    }
}