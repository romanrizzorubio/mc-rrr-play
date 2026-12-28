import {RESOURCES_X} from 'mc-shared';
import {Effect} from './effect.js';
import {PayCostEffect} from './pay-cost-effect.js';
import {ResourceCost} from '../model/costs/resource-cost.js';


export class PayPrintedCostEffect extends Effect {
    constructor({
        deckId,
        position,
    }) {
        super(arguments[0]);

        this.deckId = deckId;
        this.position = position;
        this.isPaid = false;
        this.resourceCost = undefined;
        this.resourceCostSession = undefined;
        this.playCardEffect = undefined;
        this.outputParams = ['playCardEffect'];
    }

    getResourceCost(card) {
        return new ResourceCost({
            amount: card.cost,
            allowOverpay: card.card?.allowOverpay ??
                card.allowOverpay ??
                false,
        });
    }
    setPlayCardEffect(params, resourceCost, payment) {
        const resourcesPaid = payment?.resources ?? [];
        const isVariableCost = resourceCost.amount === RESOURCES_X;
        const requiredResourceCount = isVariableCost ?
            resourcesPaid.length :
            Math.max(
                resourceCost.getRequiredResources().length,
                resourceCost.requirement.length
            );

        this.playCardEffect = {
            isPrintedCostPayment: true,
            resourcesPaid,
            resourcesOverpaid: !isVariableCost && resourceCost.allowOverpay ?
                Math.max(0, resourcesPaid.length - requiredResourceCount) :
                0,
            ...(isVariableCost ? {xValue: resourcesPaid.length} : {}),
        };
        params.playCardEffect = this.playCardEffect;
    }

    isResolved() {
        return this.isPaid;
    }
    isFullResolved() {
        return this.isPaid;
    }
    getCard(params) {
        const selectedTarget = this.selectedTarget;
        const selectedTargetCard = selectedTarget &&
            selectedTarget.cost !== undefined ?
            selectedTarget :
            undefined;

        return params.selectedCard ||
            selectedTargetCard ||
            params.card ||
            selectedTarget;
    }
    getCostPaymentEffects(params) {
        const card = this.getCard(params);
        const allowOverpay = card?.card?.allowOverpay ??
            card?.allowOverpay ??
            false;
        if (!card ||
            (!(card.cost > 0) &&
                card.cost !== RESOURCES_X &&
                !allowOverpay)) {
            this.resourceCost = undefined;

            return [];
        }

        if (this.resourceCostSession !== params.costPaymentSession) {
            this.resourceCost = undefined;
            this.resourceCostSession = params.costPaymentSession;
        }
        if (!this.resourceCost) {
            this.resourceCost = this.getResourceCost(card);
        }

        return this.resourceCost.requiresPayment ? [this] : [];
    }
    applyCostReduction(reduction) {
        if (!this.resourceCost ||
            this.resourceCost.amount === RESOURCES_X ||
            !Number.isSafeInteger(reduction) ||
            reduction < 0) {
            return 0;
        }

        const appliedReduction = Math.min(
            this.resourceCost.amount,
            reduction
        );
        this.resourceCost.amount -= appliedReduction;

        return appliedReduction;
    }
    getCostPaymentTitle(params) {
        const card = this.getCard(params);

        return this.title || `Pagar el coste de ${card.name}`;
    }
    async preparePayment(params, session) {
        const {player} = params;
        const card = this.getCard(params);
        const cost = this.resourceCost ?? this.getResourceCost(card);
        if (!cost.requiresPayment) {
            return {
                generators: [],
                hand: [],
                resourceRequirements: [],
                resources: [],
            };
        }

        const excludedCardIds = session.getResourcePaymentExcludedCardIds();
        const resourceUsage = session.getRemainingResources();
        const payment = cost.amount === RESOURCES_X ?
            await player.spendResourcesX(
                cost.requirement,
                card,
                cost.resourceType,
                excludedCardIds,
                resourceUsage,
                true
            ) :
            await player.spendResources(
                cost.getRequiredResources(),
                card,
                excludedCardIds,
                {
                    allowOverpay: cost.allowOverpay,
                    isCost: true,
                    showCancel: true,
                    resourceUsage,
                }
            );

        return payment && {
            ...payment,
            cardToPay: card,
            ...(cost.amount === RESOURCES_X ? {} : {
                resourceRequirements: cost.getRequiredResources(),
            }),
        };
    }

    async execute(params) {
        const {player} = params;
        const card = this.getCard(params);

        this.isPaid = false;
        this.playCardEffect = undefined;
        
        if (!card) {
            this.isPaid = true;
            return;
        }

        const resourceCost = this.resourceCost ??
            this.getResourceCost(card);
        if (!resourceCost.requiresPayment) {
            if (params.costPaymentSession?.hasPayment(this)) {
                params.costPaymentSession.getPayment(this);
            }
            this.setPlayCardEffect(params, resourceCost);
            this.isPaid = true;
            return;
        }

        const paid = params.costPaymentSession ?
            params.costPaymentSession.getPayment(this) :
            resourceCost.amount === RESOURCES_X ?
                await player.spendResourcesX(
                    resourceCost.requirement,
                    card,
                    resourceCost.resourceType,
                    new Set(),
                    undefined,
                    true
                ) :
                await player.spendResources(
                    resourceCost.getRequiredResources(),
                    card,
                    new Set(),
                    {
                        allowOverpay: resourceCost.allowOverpay,
                        isCost: true,
                    }
                );

        if (paid) {
            const payCostEffect = new PayCostEffect({
                hand: paid.hand,
                generators: paid.generators,
                selectedTarget: card,
                match: this.match,
            });

            await payCostEffect.runEffect(params);
            this.setPlayCardEffect(params, resourceCost, paid);
            this.isPaid = true;
        } else {
            this.paymentCancelled = true;
        }
    }
}
