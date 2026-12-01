import {
    RESOURCE_ANY,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
} from 'mc-shared';

import {Effect} from './effect.js';
import {PayCostEffect} from './pay-cost-effect.js';
import {getResourceName} from '../utils/resource-name.js';

export class SpendEffect extends Effect {
    constructor({
        resources,
        differentTypes = false,
        sameType = false,
        allowPartial = false,
        minResources = 0,
    }) {
        super(arguments[0]);

        if (!Array.isArray(resources)) {
            throw new TypeError('SpendEffect resources must be an array.');
        }
        if (!Number.isSafeInteger(minResources) ||
            minResources < 0 ||
            minResources > resources.length) {
            throw new TypeError(
                'SpendEffect minResources must be a non-negative integer no greater than its resource count.'
            );
        }
        if (minResources > 0 && !allowPartial) {
            throw new TypeError(
                'SpendEffect minResources requires allowPartial.'
            );
        }

        this.resources = resources;
        this.differentTypes = differentTypes;
        this.sameType = sameType;
        this.allowPartial = allowPartial;
        this.minResources = minResources;

        this.isPaid = false;
        this.isFullyPaid = false;
        this.paidResources = [];
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.isPaid = false;
        this.isFullyPaid = false;
        this.paidResources = [];
    }
    async canRun(params) {
        if (!await super.canRun(params)) {
            return false;
        }

        if (params.costPaymentSession?.hasPayment(this)) {
            return true;
        }

        if (!this.allowPartialPayment(params) || !this.resources.length) {
            return true;
        }

        const excludedCardIds = params.costPaymentSession ?
            params.costPaymentSession.getResourcePaymentExcludedCardIds() :
            new Set();
        const resourceUsage =
            params.costPaymentSession?.getRemainingResources();
        const targets = (await this.getValidTarget(params)).flat(Infinity);

        for (const target of targets) {
            for (const resource of this.resources) {
                const resourceTypes = resource === RESOURCE_ANY ? [
                    RESOURCE_ENERGY,
                    RESOURCE_MENTAL,
                    RESOURCE_PHYSICAL,
                    RESOURCE_WILD,
                ] : [resource];

                for (const resourceType of resourceTypes) {
                    const {generators, hand} = await target.getCardsToPay(
                        params.card,
                        resourceType,
                        excludedCardIds,
                        resourceUsage
                    );

                    if (generators.length || hand.length) {
                        return true;
                    }
                }
            }
        }

        return false;
    }
    allowPartialPayment(params) {
        return this.allowPartial ||
            (!this.isCost &&
            !params.isCost &&
            !params.costPaymentSession?.requireAllCosts);
    }
    isResolved() {
        return this.isPaid;
    }
    isFullResolved() {
        return this.isFullyPaid ||
            (this.minResources > 0 &&
                this.paidResources.length >= this.minResources);
    }
    getCostPaymentEffects() {
        return this.resources.length ? [this] : [];
    }
    shouldPromptForPayment() {
        return this.resources.length > 0;
    }
    getCostPaymentTitle() {
        const cost = this.resources.map(getResourceName).join(' + ');

        return this.title || `Pagar ${cost}`;
    }
    async preparePayment(params, session) {
        if (params.resourcePayment !== undefined) {
            const payment = await this.selectedTarget.getDirectResourcePayment({
                ...params.resourcePayment,
                cardToPay: params.card,
                excludedCardIds: session.getResourcePaymentExcludedCardIds(),
                resourceUsage: session.getRemainingResources(),
            });
            if (payment && this.sameType &&
                new Set(payment.resources ?? []).size > 1) {
                throw new Error('El pago requiere recursos del mismo tipo.');
            }

            return payment;
        }

        return this.selectedTarget.spendResources(
            this.resources,
            params.card,
            session.getResourcePaymentExcludedCardIds(),
            {
                allowPartial: this.allowPartialPayment(params),
                differentTypes: this.differentTypes,
                isCost: this.isCost || params.isCost,
                minResources: this.minResources,
                showCancel: this.showCancel ||
                    !this.allowPartialPayment(params),
                sameType: this.sameType,
                resourceUsage: session.getRemainingResources(),
            }
        );
    }
    async execute(params) {
        const {selectedTarget} = this;
        const {card} = params;
        const allowPartial = this.allowPartialPayment(params);

        this.isPaid = false;
        this.isFullyPaid = false;
        if (!this.resources.length) {
            this.isPaid = true;
            this.isFullyPaid = true;
            return;
        }

        const paid = params.costPaymentSession?.hasPayment(this) ?
            params.costPaymentSession.getPayment(this) :
            await selectedTarget.spendResources(
                this.resources,
                card,
                new Set(),
                {
                    allowPartial,
                    minResources: this.minResources,
                    showCancel: this.showCancel ||
                        !allowPartial ||
                        Boolean(params.isChosenOption),
                    differentTypes: this.differentTypes,
                    isCost: this.isCost || params.isCost,
                    sameType: this.sameType,
                }
            );

        if (paid && !allowPartial && paid.fullyPaid === false) {
            this.paymentCancelled = true;
            return;
        }

        if (paid) {
            this.isPaid = true;
            this.isFullyPaid = paid.fullyPaid ?? !allowPartial;
            this.paidResources = paid.resources || [];

            const payCostEffect = new PayCostEffect({
                hand: paid.hand,
                generators: paid.generators,
                selectedTarget: card,
                match: this.match,
            });

            await payCostEffect.runEffect(params);
        } else {
            this.paymentCancelled = true;
        }
    }
}
