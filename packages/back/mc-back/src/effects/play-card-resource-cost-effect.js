import {RESOURCES_X, TARGET_YOU} from 'mc-shared';
import {Effect} from './effect.js';
import {PayCostEffect} from './pay-cost-effect.js';

export class PlayCardResourceCostEffect extends Effect {
    constructor({
        resourceCost,
        playCardEffect,
        match = playCardEffect.match,
    }) {
        super({
            match,
            target: TARGET_YOU,
            isCost: true,
        });

        this.resourceCost = resourceCost;
        this.playCardEffect = playCardEffect;
        this.isPaid = false;
    }
    getResolutionChildEffects() {
        const effects = super.getResolutionChildEffects();

        // The owning play effect is context, not a child to reset during payment.
        effects.delete(this.playCardEffect);

        return effects;
    }
    getCostPaymentEffects() {
        return [this];
    }
    getCostPaymentTitle() {
        return this.title || `Pagar el coste de ${this.resourceCost.card.name}`;
    }
    applyCostReduction(reduction) {
        if (this.resourceCost.amount === RESOURCES_X ||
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
    async preparePayment(params, session) {
        if (!this.resourceCost.requiresPayment) {
            return {
                generators: [],
                hand: [],
                resourceRequirements: [],
                resources: [],
            };
        }

        return this.playCardEffect.payCost(
            params,
            session,
            this.resourceCost
        );
    }
    isResolved() {
        return this.isPaid;
    }
    isFullResolved() {
        return this.isPaid;
    }
    async execute(params) {
        const payment = params.costPaymentSession.getPayment(this);
        const payCostEffect = new PayCostEffect({
            generators: payment.generators,
            hand: payment.hand,
            match: this.match,
            selectedTarget: this.resourceCost.card,
        });

        const costPaymentSession = params.costPaymentSession;
        if (costPaymentSession?.committing) {
            costPaymentSession.deferPayment(() =>
                payCostEffect.runEffect(params)
            );
        } else {
            await payCostEffect.runEffect(params);
            if (!payCostEffect.resolved || payCostEffect.paymentCancelled) {
                this.paymentCancelled = payCostEffect.paymentCancelled;

                return;
            }
        }

        this.playCardEffect.resourcesPaid = payment.resources;
        const isVariableCost = this.resourceCost.amount === RESOURCES_X;
        if (isVariableCost) {
            const costModifier = this.playCardEffect.modifyCost;
            if (!Number.isSafeInteger(costModifier)) {
                throw new Error('PlayCardResourceCostEffect has an invalid cost reduction for X.');
            }
            const xValue = payment.resources.length - costModifier;
            if (xValue < 0) {
                throw new Error('PlayCardResourceCostEffect calculated a negative value for X.');
            }
            this.playCardEffect.xValue = xValue;
        }
        const requiredResourceCount = isVariableCost ?
            payment.resources.length :
            Math.max(
                this.resourceCost.getRequiredResources().length,
                this.resourceCost.requirement.length
            );
        this.playCardEffect.resourcesOverpaid =
            !isVariableCost && this.resourceCost.allowOverpay ?
                Math.max(0, payment.resources.length - requiredResourceCount) :
                0;
        this.isPaid = true;
    }
}
