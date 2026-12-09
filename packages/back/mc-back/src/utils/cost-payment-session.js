import {
    DIALOG_LIST,
    RESOURCE_WILD,
    RESOURCES_X,
} from 'mc-shared';
import {
    getResourceIcons,
    normalizeResourceRequirements,
    resourceSatisfiesRequirement,
} from './resource-requirements.js';

export class CostPaymentSession {
    constructor() {
        this.committing = false;
        this.executionParams = new Map();
        this.preparedEffects = new Map();
        this.skippedEffects = new Set();
        this.stagedPayments = new Map();
        this.excludedCardIds = new Set();
        this.remainingCostOnlyByCard = new Map();
        this.remainingResourcesByCard = new Map();
        this.resourcePaymentReservedCardIds = new Set();
        this.committedHandCardIds = new Set();
        this.deferredPayments = [];
        this.deferredResponses = [];
        this.requireAllCosts = false;
    }
    deferPayment(callback) {
        if (typeof callback !== 'function') {
            throw new TypeError('El pago diferido debe ser una función.');
        }

        this.deferredPayments.push(callback);
    }
    deferResponse(callback) {
        this.deferredResponses.push(callback);
    }
    getExcludedCardIds() {
        return new Set(this.excludedCardIds);
    }
    getResourcePaymentExcludedCardIds() {
        const excludedCardIds = new Set(this.excludedCardIds);

        this.remainingResourcesByCard.forEach((resources, cardId) => {
            if (resources.length) {
                excludedCardIds.delete(cardId);
            }
        });
        this.resourcePaymentReservedCardIds.forEach(cardId =>
            excludedCardIds.add(cardId));

        return excludedCardIds;
    }
    getRemainingResources() {
        return new Map([...this.remainingResourcesByCard].map(([cardId, resources]) =>
            [cardId, resources.slice()]));
    }
    getRemainingCostOnlyResourceIndexes() {
        return new Map([...this.remainingCostOnlyByCard].map(([cardId, resources]) =>
            [cardId, resources.flatMap((costOnly, index) =>
                costOnly ? [index] : [])]));
    }
    getPreparedEffect(effect) {
        return this.preparedEffects.get(effect);
    }
    getExecutionParams(effect) {
        return this.executionParams.get(effect);
    }
    getPayment(effect) {
        if (!this.stagedPayments.has(effect)) {
            throw new Error('No se preparó el pago del efecto de coste.');
        }

        const payment = this.stagedPayments.get(effect);
        this.stagedPayments.delete(effect);

        const hand = (payment.hand || []).filter(card => {
            if (this.committedHandCardIds.has(card.id)) {
                return false;
            }

            this.committedHandCardIds.add(card.id);

            return true;
        });

        return {
            ...payment,
            hand,
        };
    }
    getPaymentResourceRequirements(effect, payment) {
        if (Array.isArray(payment.resourceRequirements)) {
            return payment.resourceRequirements;
        }
        if (Array.isArray(effect.resources)) {
            return effect.resources;
        }
        if (effect.resourceCost) {
            return effect.resourceCost.getRequiredResources();
        }
    }
    getPaymentResourceUnits(payment, params) {
        const cardToPay = payment.cardToPay || params.card;
        const availableUnits = [];
        const allowWildConversion = payment.allowWildConversion !== false;

        (payment.hand || []).forEach(card => {
            const resources = this.remainingResourcesByCard.get(card.id) || [];
            const costOnlyResources =
                this.remainingCostOnlyByCard.get(card.id) || [];
            resources.forEach((resource, index) => {
                availableUnits.push({
                    cardId: card.id,
                    index,
                    resource,
                    source: 'hand',
                    costOnly: Boolean(costOnlyResources[index]),
                });
            });
        });

        (payment.generators || []).forEach(generator => {
            (generator.abilities || [])
                .filter(ability => ability.isResource)
                .forEach(ability => {
                    const resources = typeof ability.getGeneratedResources === 'function' ?
                        ability.getGeneratedResources({
                            player: generator.controller || generator.owner,
                            card: generator,
                            cardToPay,
                        }) :
                        ability.resources || (ability.resource ? [ability.resource] : []);
                    resources.forEach(resource =>
                        availableUnits.push({resource}));
                });
        });

        const usedUnitIndexes = new Set();

        if (Array.isArray(payment.resourceUnits)) {
            const selectedUnits = payment.resourceUnits.map(unit => {
                if (unit.source !== 'hand') {
                    return {
                        resource: unit.resource,
                        source: unit.source,
                    };
                }

                const availableUnit = availableUnits.find(available =>
                    available.source === unit.source &&
                    available.cardId === unit.cardId &&
                    available.index === unit.resourceIndex);
                if (!availableUnit ||
                    (unit.originalResource !== undefined &&
                        unit.originalResource !== availableUnit.resource)) {
                    throw new Error('El pago contiene una unidad de recurso no disponible.');
                }

                const resource = unit.resource ?? availableUnit.resource;
                if (resource !== availableUnit.resource &&
                    !(availableUnit.resource === RESOURCE_WILD &&
                        allowWildConversion)) {
                    throw new Error('El pago contiene una conversión de recurso no válida.');
                }

                return {
                    ...availableUnit,
                    resource,
                };
            });
            const resources = payment.resources ||
                selectedUnits.map(({resource}) => resource);

            return resources.map(resource => {
                const unitIndex = selectedUnits.findIndex((unit, index) =>
                    !usedUnitIndexes.has(index) &&
                    unit.resource === resource);
                if (unitIndex < 0) {
                    throw new Error('El pago contiene un recurso que no está disponible.');
                }

                usedUnitIndexes.add(unitIndex);

                return selectedUnits[unitIndex];
            });
        }

        return (payment.resources || []).map(resource => {
            const unitIndex = availableUnits.findIndex((unit, index) =>
                !usedUnitIndexes.has(index) &&
                (unit.resource === resource ||
                    allowWildConversion && unit.resource === RESOURCE_WILD));
            if (unitIndex < 0) {
                throw new Error('El pago contiene un recurso que no está disponible.');
            }

            usedUnitIndexes.add(unitIndex);

            return {
                ...availableUnits[unitIndex],
                resource,
            };
        });
    }
    assignPaymentResources(
        units,
        requirements,
        {allowPartial = false, allowWildConversion = true} = {}
    ) {
        const normalizedRequirements = normalizeResourceRequirements(
            requirements
        );
        const findAssignment = (requirementIndex, assigned, usedUnitIndexes) => {
            if (requirementIndex === normalizedRequirements.length) {
                return !allowPartial ||
                    usedUnitIndexes.size === units.length ?
                    assigned :
                    undefined;
            }

            const requirement = normalizedRequirements[requirementIndex];
            if (allowPartial) {
                const skippedAssignment = findAssignment(
                    requirementIndex + 1,
                    assigned,
                    usedUnitIndexes
                );
                if (skippedAssignment) {
                    return skippedAssignment;
                }
            }

            for (let index = 0; index < units.length; index++) {
                if (usedUnitIndexes.has(index)) {
                    continue;
                }

                const {resource} = units[index];
                if (!resourceSatisfiesRequirement(
                    resource,
                    requirement,
                    {allowWildConversion}
                )) {
                    continue;
                }

                const assignment = findAssignment(
                    requirementIndex + 1,
                    [...assigned, units[index]],
                    new Set([...usedUnitIndexes, index])
                );
                if (assignment) {
                    return assignment;
                }
            }
        };

        if (allowPartial && !units.length) {
            return undefined;
        }

        return findAssignment(0, [], new Set());
    }
    consumePaymentResources(effect, payment, params) {
        const isResourcePayment =
            Array.isArray(payment.resourceRequirements) ||
            Array.isArray(effect.resources) ||
            typeof effect.resources === 'number' ||
            Boolean(effect.resourceCost);
        if (!isResourcePayment) {
            return [];
        }
        if (!Array.isArray(payment.resources)) {
            throw new TypeError('El pago de recursos no contiene los recursos pagados.');
        }

        const units = this.getPaymentResourceUnits(payment, params);
        const requirements = this.getPaymentResourceRequirements(effect, payment);
        const allowPartial =
            typeof effect.allowPartialPayment === 'function' &&
            effect.allowPartialPayment(params);
        const requiredUnits = requirements ?
            this.assignPaymentResources(
                units.slice().sort((left, right) =>
                    Number(Boolean(left.costOnly)) -
                    Number(Boolean(right.costOnly))),
                requirements,
                {
                    allowPartial,
                    allowWildConversion: payment.allowWildConversion !== false,
                }
            ) :
            units;

        if (!requiredUnits) {
            throw new Error('El pago no satisface los requisitos de recursos.');
        }
        const requiredUnitSet = new Set(requiredUnits);
        const isVariableResourceCost =
            effect.resourceCost?.amount === RESOURCES_X;
        const usedUnits = isVariableResourceCost ?
            units :
            effect.resourceCost?.allowOverpay ?
            units.filter(unit =>
                requiredUnitSet.has(unit) || !unit.costOnly) :
            requiredUnits;
        const resourceRequirements = effect.resourceCost?.requirement || [];
        if (resourceRequirements.length) {
            const qualifyingUnits = this.assignPaymentResources(
                units,
                resourceRequirements,
                {
                    allowWildConversion: payment.allowWildConversion !== false,
                }
            );
            if (!qualifyingUnits) {
                throw new Error('El pago no satisface los requisitos de recursos.');
            }

            const usedUnitSet = new Set(usedUnits);
            qualifyingUnits.forEach(unit => {
                if (!usedUnitSet.has(unit)) {
                    usedUnits.push(unit);
                    usedUnitSet.add(unit);
                }
            });
        }

        const usedIndexesByCard = new Map();
        usedUnits.forEach(unit => {
            if (!unit.cardId) {
                return;
            }

            const indexes = usedIndexesByCard.get(unit.cardId) || [];
            indexes.push(unit.index);
            usedIndexesByCard.set(unit.cardId, indexes);
        });
        usedIndexesByCard.forEach((indexes, cardId) => {
            const remainingResources = this.remainingResourcesByCard.get(cardId);
            const remainingCostOnly =
                this.remainingCostOnlyByCard.get(cardId);
            indexes.sort((left, right) => right - left)
                .forEach(index => {
                    remainingResources.splice(index, 1);
                    remainingCostOnly?.splice(index, 1);
                });
        });

        return usedUnits;
    }
    reserveResourcePaymentCard(card) {
        if (card?.id) {
            this.resourcePaymentReservedCardIds.add(card.id);
        }
    }
    hasPayment(effect) {
        return this.stagedPayments.has(effect);
    }
    isPrepared(effect) {
        return this.preparedEffects.has(effect);
    }
    isSkipped(effect) {
        return this.skippedEffects.has(effect);
    }
    prepareEffect(effect, effectParams, triggersParams) {
        this.preparedEffects.set(effect, {effectParams, triggersParams});
    }
    prepareExecutionParams(effect, params) {
        this.executionParams.set(effect, params);
    }
    stagePayment(effect, payment, params = {}) {
        (payment.generators || []).forEach(card =>
            this.excludedCardIds.add(card.id));
        (payment.reservedCards || []).forEach(card =>
            this.excludedCardIds.add(card.id));

        const cardToPay = payment.cardToPay || params.card;
        const isResourcePayment =
            Array.isArray(payment.resourceRequirements) ||
            Array.isArray(effect.resources) ||
            typeof effect.resources === 'number' ||
            Boolean(effect.resourceCost);
        const hand = payment.hand || [];
        hand.forEach(card => {
            this.excludedCardIds.add(card.id);

            if (isResourcePayment &&
                !this.remainingResourcesByCard.has(card.id)) {
                const resources = getResourceIcons(card, {
                    printed: payment.printedResources === true,
                    cardToPay,
                });
                this.remainingResourcesByCard.set(card.id, resources.slice());
                const costOnlyIndexes =
                    card.card?.getCostOnlyResourceIndexes?.(cardToPay) || [];
                this.remainingCostOnlyByCard.set(
                    card.id,
                    resources.map((_resource, index) =>
                        costOnlyIndexes.includes(index))
                );
            }
        });

        const usedUnits = this.consumePaymentResources(effect, payment, params);
        this.stagedPayments.set(effect, isResourcePayment ? {
            ...payment,
            resources: usedUnits.map(unit => unit.resource),
        } : payment);
    }
    skipEffect(effect) {
        this.skippedEffects.add(effect);
        effect.resolved = false;
        effect.fullResolved = false;
        effect.paymentCancelled = false;
        effect.effects?.forEach(child => this.skipEffect(child));
    }
    takePreparedEffect(effect) {
        const prepared = this.preparedEffects.get(effect);
        this.preparedEffects.delete(effect);

        return prepared;
    }
    async resolve(effect, params, {requireAllCosts = false} = {}) {
        this.requireAllCosts = requireAllCosts;
        const effectParams = {
            ...params,
            effect: requireAllCosts ? effect : params.effect ?? effect,
            costPaymentSession: this,
            ...(requireAllCosts ? {matchAll: true} : {}),
        };

        if (!await effect.prepareCost(effectParams, this)) {
            return {blocked: true, cancelled: false, resolved: false};
        }

        while (true) {
            const costPaymentEffects = await effect.getCostPaymentEffects(effectParams);
            const pendingPayments = costPaymentEffects
                .filter(paymentEffect =>
                    this.isPrepared(paymentEffect) &&
                    !this.isSkipped(paymentEffect) &&
                    !this.hasPayment(paymentEffect));
            const effectsWithDialogs = [];
            for (const paymentEffect of pendingPayments) {
                if (await paymentEffect.shouldPromptForPayment(effectParams, this)) {
                    effectsWithDialogs.push(paymentEffect);
                }
            }
            if (!effectsWithDialogs.length) {
                break;
            }

            let paymentEffect = effectsWithDialogs[0];
            if (effectsWithDialogs.length > 1) {
                paymentEffect = await this.choosePaymentEffect(
                    effect,
                    effectsWithDialogs,
                    effectParams
                );
            }
            if (!paymentEffect) {
                this.discardDeferredPayments();
                this.discardDeferredResponses();
                return {blocked: false, cancelled: true, resolved: false};
            }

            const playCardEffect = effectParams.playCardEffect;
            const remainingCostReduction =
                playCardEffect?.costReductionRemaining ?? 0;
            if (playCardEffect?.costReductionRemaining !== undefined) {
                if (!Number.isSafeInteger(remainingCostReduction) ||
                    remainingCostReduction < 0) {
                    throw new Error('La reducción de coste restante no es válida.');
                }
            }

            if (remainingCostReduction > 0 &&
                typeof paymentEffect.applyCostReduction === 'function') {
                const appliedReduction =
                    await paymentEffect.applyCostReduction(
                        remainingCostReduction
                    );
                if (!Number.isSafeInteger(appliedReduction) ||
                    appliedReduction < 0 ||
                    appliedReduction > remainingCostReduction) {
                    throw new Error('El efecto de pago aplicó una reducción de coste no válida.');
                }
                playCardEffect.costReductionRemaining =
                    remainingCostReduction - appliedReduction;
            }

            const payment = await paymentEffect.preparePayment(effectParams, this);
            if (!payment) {
                this.discardDeferredPayments();
                this.discardDeferredResponses();
                return {blocked: false, cancelled: true, resolved: false};
            }
            this.stagePayment(paymentEffect, payment, effectParams);
        }

        if (!await effect.canRun(effectParams)) {
            this.discardDeferredPayments();
            this.discardDeferredResponses();
            return {blocked: true, cancelled: false, resolved: false};
        }

        this.committing = true;
        try {
            await effect.runEffect(effectParams);
        } catch (error) {
            this.discardDeferredPayments();
            this.discardDeferredResponses();
            throw error;
        } finally {
            this.committing = false;
        }

        if (effect.paymentCancelled ||
            (requireAllCosts && !effect.fullResolved)) {
            const cancelled = effect.paymentCancelled;
            this.discardDeferredPayments();
            this.discardDeferredResponses();
            return {
                blocked: !cancelled,
                cancelled,
                resolved: false,
            };
        }

        this.committing = true;
        try {
            await this.commitPayments();
        } catch (error) {
            this.discardDeferredPayments();
            this.discardDeferredResponses();
            throw error;
        } finally {
            this.committing = false;
        }

        await this.resolveResponses();

        return {
            blocked: false,
            cancelled: false,
            effectParams,
            resolved: true,
        };
    }
    async choosePaymentEffect(effect, paymentEffects, params) {
        const card = params.cardToPay ||
            params.playCardEffect?.card ||
            params.card ||
            params.ability?.card ||
            effect.ability?.card;
        const cardData = typeof card?.toObj === 'function' ?
            card.toObj(params) :
            card;

        const response = await effect.openDialog({
            dialogType: DIALOG_LIST,
            targetPlayer: params.player,
            showCancel: true,
            hideOk: true,
            title: '¿Qué coste quieres pagar ahora?',
            data: {
                ...(cardData ? {card: cardData} : {}),
                options: paymentEffects.map((paymentEffect, id) => ({
                    id,
                    text: paymentEffect.getCostPaymentTitle(params),
                })),
            },
        });
        const selectedIndex = paymentEffects.findIndex((_paymentEffect, index) =>
            index === response?.selected?.id);

        if (selectedIndex < 0) {
            if (!response) {
                return undefined;
            }

            throw new Error('La selección del coste no es válida.');
        }

        return paymentEffects[selectedIndex];
    }
    discardDeferredResponses() {
        this.deferredResponses = [];
    }
    discardDeferredPayments() {
        this.deferredPayments = [];
    }
    async commitPayments() {
        while (this.deferredPayments.length) {
            const callback = this.deferredPayments.shift();
            await callback();
        }
    }
    async resolveResponses() {
        this.committing = false;

        while (this.deferredResponses.length) {
            const callback = this.deferredResponses.shift();
            await callback();
        }
    }
}
