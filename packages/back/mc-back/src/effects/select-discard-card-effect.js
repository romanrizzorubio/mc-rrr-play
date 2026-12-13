import {DIALOG_DISCARD_HAND} from 'mc-shared';

import {DiscardFromHandEffect} from './discard-from-hand-effect.js';
import {Effect} from './effect.js';
import {createEffectInstance} from '../utils/create-effect-instance.js';
import {checkCondition} from '../engine/utils.js';
import {
    filterTargetCandidates,
    splitTargetCondition,
} from '../utils/target-condition-utils.js';

export class SelectDiscardCardEffect extends Effect {
    static #getEffectAtPath(effect, effectPath) {
        return effectPath.reduce(
            (current, property) => current?.[property],
            effect
        );
    }
    static #hasCostOutputDependency(effect, costEffectPath) {
        if (!effect || !Array.isArray(costEffectPath)) {
            return false;
        }

        const costCardsPath = `effect.ability.arrow.cost${
            costEffectPath.length ? `.${costEffectPath.join('.')}` : ''
        }.cards`;
        const visited = new Set();
        const hasDependency = current => {
            if (!current || visited.has(current)) {
                return false;
            }
            visited.add(current);

            const referencesCostOutput = Object.entries(current).some(
                ([key, value]) =>
                    key.endsWith('Calc') &&
                    typeof value?.target === 'string' &&
                    (value.target === costCardsPath ||
                        value.target.startsWith(`${costCardsPath}.`))
            );
            if (referencesCostOutput) {
                return true;
            }

            for (const child of current.getResolutionChildEffects()) {
                if (hasDependency(child)) {
                    return true;
                }
            }

            return false;
        };

        return hasDependency(effect);
    }
    static getTargetParams(effect, params) {
        return {
            ...params,
            ability: effect.ability,
            effect,
            source: effect.source ?? params.source,
            target: effect.target,
        };
    }
    static async getTargetCandidates(effect, params) {
        return effect.validTarget.getValidTarget(
            SelectDiscardCardEffect.getTargetParams(effect, params)
        );
    }
    static async resetInvalidSelectedTarget(effect, params) {
        const {selectedTarget} = effect;
        if (!selectedTarget) {
            return true;
        }

        const selectedTargets = Array.isArray(selectedTarget) ?
            selectedTarget :
            [selectedTarget];
        const validTargets = await effect.validTarget.resolveSelectedTargets(
            selectedTarget,
            SelectDiscardCardEffect.getTargetParams(effect, params)
        );
        if (validTargets.length === selectedTargets.length &&
            validTargets.every(Boolean)) {
            effect.selectedTarget = Array.isArray(selectedTarget) ?
                validTargets :
                validTargets[0];

            return true;
        }

        if (params.preselectedEffectTargets?.has(effect)) {
            return false;
        }

        effect.selectedTarget = undefined;

        return true;
    }
    constructor({
        count = 1,
        showDialog = true,
        countFromHand = false,
        upTo = false,
        minCount = 1,
        filter = {},
    }) {
        super(arguments[0]);

        this.count = count;
        this.showDialog = showDialog;
        this.countFromHand = countFromHand;
        this.upTo = upTo;
        this.minCount = minCount;
        this.cardFilter = filter;

        this.cards = [];
    }
    async prepare(params) {
        if (!await SelectDiscardCardEffect.resetInvalidSelectedTarget(
            this,
            params
        )) {
            return;
        }

        return super.prepare({
            ...params,
            selectCount: this.selectCount,
        });
    }
    async #canRunWithDiscardedCard(card, params) {
        const ability = params.ability ?? this.ability;
        const abilityEffect = params.abilityEffect ?? ability?.effect;
        const arrowCost = ability?.arrow?.cost;
        if (!ability || !abilityEffect || !arrowCost) {
            return true;
        }

        const simulatedAbility = Object.create(ability);
        const simulatedArrow = Object.create(ability.arrow);
        simulatedAbility.arrow = simulatedArrow;

        const simulatedCost = createEffectInstance(arrowCost, {
            ability: simulatedAbility,
        }).effect;
        if (!simulatedCost) {
            throw new TypeError(
                'SelectDiscardCardEffect could not copy the ability arrow cost.'
            );
        }
        simulatedArrow.cost = simulatedCost;

        const simulatedCostEffect =
            SelectDiscardCardEffect.#getEffectAtPath(
                simulatedCost,
                this._costEffectPath
            );
        if (!(simulatedCostEffect instanceof SelectDiscardCardEffect)) {
            throw new TypeError(
                'SelectDiscardCardEffect could not locate its copied cost.'
            );
        }
        simulatedCostEffect.cards = [card];

        const simulatedAbilityEffect = createEffectInstance(abilityEffect, {
            ability: simulatedAbility,
            preserveNestedSelectedTargets: true,
            preserveSelectedTarget: true,
            selectedTarget: abilityEffect.selectedTarget,
        }).effect;
        simulatedAbility.effect = simulatedAbilityEffect;

        return simulatedAbilityEffect.canRun({
            ...params,
            ability: simulatedAbility,
            abilityEffect: simulatedAbilityEffect,
            arrowPaid: true,
            costPaymentSession: undefined,
        });
    }
    async getEligibleCards(player, params = {}) {
        const {condition, selectionConditions} =
            splitTargetCondition(this.cardFilter);
        const cards = player.hand.cards.filter(card =>
            checkCondition(card, condition));
        const eligibleCards = filterTargetCandidates(
            cards,
            selectionConditions
        );
        const ability = params.ability ?? this.ability;
        const abilityEffect = params.abilityEffect ?? ability?.effect;
        if (!this.isCost ||
            params.arrowPaid ||
            !SelectDiscardCardEffect.#hasCostOutputDependency(
                abilityEffect,
                this._costEffectPath
            )) {
            return eligibleCards;
        }

        const validCards = [];
        for (const card of eligibleCards) {
            if (await this.#canRunWithDiscardedCard(card, params)) {
                validCards.push(card);
            }
        }

        return validCards;
    }
    async resolveParams(params) {
        const resolvedParams = await super.resolveParams(params);
        if (!this.paramsCalc) {
            return resolvedParams;
        }

        const count = await this.calculate(resolvedParams);
        if (!Number.isSafeInteger(count) || count < 0) {
            throw new Error('El número de cartas descartadas debe ser un entero no negativo.');
        }

        return {
            ...resolvedParams,
            selectCount: count,
        };
    }
    async canRun(params) {
        const resolvedParams = await this.resolveParams(params);
        if (!await SelectDiscardCardEffect.resetInvalidSelectedTarget(
            this,
            resolvedParams
        )) {
            return false;
        }
        if (!await super.canRun(resolvedParams)) {
            return false;
        }

        const count = resolvedParams.selectCount ?? this.count;
        const targets = this.selectedTarget ?
            (Array.isArray(this.selectedTarget) ?
                this.selectedTarget :
                [this.selectedTarget]) :
            await SelectDiscardCardEffect.getTargetCandidates(
                this,
                resolvedParams
            );

        return this.upTo || this.countFromHand ||
            this.promisesSequentialSome(targets, async target =>
                count <= (await this.getEligibleCards(
                    target,
                    resolvedParams
                )).length);
    }
    getCostPaymentEffects(params) {
        return this.shouldPromptForPayment(params) ? [this] : [];
    }
    shouldPromptForPayment(params) {
        return (params.selectCount ?? this.count) > 0;
    }
    getCostPaymentTitle() {
        return this.title || 'Descartar cartas de la mano';
    }
    async preparePayment(params, session) {
        const {selectedTarget} = this;
        const excludedCardIds = session.getExcludedCardIds();
        const cards = (await this.getEligibleCards(
            selectedTarget,
            params
        )).filter(card => !excludedCardIds.has(card.id));
        const countFromHand = this.countFromHand ? cards.length : undefined;
        const preparedParams = session.getPreparedEffect(this).effectParams;
        const count = countFromHand ??
            params.selectCount ??
            preparedParams.selectCount ??
            this.count;
        const minCount = this.upTo ? this.minCount : count;
        if (cards.length < minCount) {
            return undefined;
        }

        const response = await this.openDialog({
            dialogType: DIALOG_DISCARD_HAND,
            showCancel: true,
            targetPlayer: params.player,
            title: this.title,
            data: {
                count,
                upTo: this.upTo,
                minCount,
                cards: cards.map(card => card.toObj(params)),
            },
        });
        if (!response) {
            return undefined;
        }

        const selected = response.selected || [];
        if (selected.length < minCount || selected.length > count) {
            throw new Error('La selección de descarte no es válida.');
        }

        const selectedCards = selected.map(selectedCard => {
            const card = cards.find(candidate => candidate.id === selectedCard.id);
            if (!card) {
                throw new Error('La selección de descarte no es válida.');
            }

            return card;
        });

        return {
            cards: selectedCards,
            generators: [],
            hand: selectedCards,
        };
    }
    async execute(params) {
        const {selectedTarget} = this;
        this.cards = [];

        if (params.costPaymentSession?.hasPayment(this)) {
            this.cards = params.costPaymentSession.getPayment(this).cards;
        } else {
            const count = params.selectCount ?? this.count;
            const eligibleCards = await this.getEligibleCards(
                selectedTarget,
                params
            );
            const dialogCount = this.countFromHand ?
                eligibleCards.length :
                count;
            if (!this.upTo && count === 0) {
                return;
            }

            const response = await this.openDialog({
                dialogType: DIALOG_DISCARD_HAND,
                targetPlayer: params.player,
                title: this.title,
                data: {
                    count: dialogCount,
                    upTo: this.upTo,
                    minCount: this.minCount,
                    cards: eligibleCards.map(card => card.toObj(arguments[0]))
                },
            });

            const {selected} = response || {};

            if (selected) {
                this.cards = selected.map(card =>
                    eligibleCards.find(c => c.id === card.id));
            }
        }

        const discardFromHandEffect = new DiscardFromHandEffect({
            match: this.match,
        });

        await this.promisesSequential(this.cards, async card => {
            discardFromHandEffect.selectedTarget = card;

            await discardFromHandEffect.runEffect(params);
        });
    }
}