import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    CARD_TYPE_ALLY,
    DIALOG_LIST,
    DIALOG_PAY_COST,
    DIALOG_SELECT_CARD,
    PLACE_DISCARD_PILE,
    RESOURCE_ANY,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    TARGET_ALL_PLAYERS,
    TARGET_YOU,
    TRIGGER_CARD_ENTER_PLAY,
} from 'mc-shared';
import {Arrow} from '../../src/abilities/core/arrow.js';
import {ResponseAbility} from '../../src/abilities/response/response-ability.js';
import {ChainedEffect} from '../../src/effects/chained-effect.js';
import {DoIfHasPaidEffect} from '../../src/effects/do-if-has-paid-effect.js';
import {Effect} from '../../src/effects/effect.js';
import {PlayCardEffect} from '../../src/effects/play-card-effect.js';
import {PayPrintedCostEffect} from '../../src/effects/pay-printed-cost-effect.js';
import {SearchCardsEffect} from '../../src/effects/search-cards-effect.js';
import {SimultaneousEffect} from '../../src/effects/simultaneous-effect.js';
import {SpendEffect} from '../../src/effects/spend-effect.js';
import {SpendXEffect} from '../../src/effects/spend-x-effect.js';
import {BasicActivationCost} from '../../src/model/costs/basic-activation-cost.js';
import {CostGroup} from '../../src/model/costs/cost-group.js';
import {CostPaymentSession} from '../../src/utils/cost-payment-session.js';

class CancelledPaymentEffect extends Effect {
    getCostPaymentEffects() {
        return [this];
    }
    getCostPaymentTitle() {
        return 'Pagar el coste de prueba';
    }
    async preparePayment() {
        return undefined;
    }
}

function createPlayCardEffect({
    calculatedCost,
    requirement = [],
    resourceType,
    ability,
    cardAbilities = [],
}) {
    const card = {
        abilities: cardAbilities,
        cost: 3,
        isUpgrade: false,
        resourceType,
        requirement,
        currentSide: {abilities: cardAbilities},
        toObj: () => ({name: 'Test card'}),
    };
    const calls = {
        dialogs: [],
        getCardsToPay: 0,
        getCardsToPayParams: undefined,
    };
    const availableResources = {
        id: 'available-resource-icons',
        resources: Array(10).fill(RESOURCE_WILD),
        toObj() {
            return {
                id: this.id,
                resources: this.resources,
            };
        },
    };
    const player = {
        async getCardsToPay(...params) {
            calls.getCardsToPay++;
            calls.getCardsToPayParams = params;

            return {
                generators: [],
                hand: [availableResources],
            };
        },
        getCard: cardToGet => cardToGet,
        hand: {
            getCard: cardToGet => cardToGet,
        },
    };
    const effect = new PlayCardEffect({
        ability,
        card,
        match: {},
    });

    effect.getCost = async () => calculatedCost;
    effect.openDialog = async options => {
        calls.dialogs.push(options);
        return {
            paid: {
                generators: [],
                hand: [],
            },
            resources: [],
        };
    };

    return {calls, effect, player};
}

describe('PlayCardEffect payment cost', () => {
    test('keeps X arrow payments real and applies the reduction to the printed cost', async () => {
        const card = {
            cost: 1,
            currentSide: {abilities: []},
            id: 'test-event',
            isEvent: true,
            name: 'Test event',
            requirement: [],
            resourceType: RESOURCE_ANY,
            toObj: () => ({id: 'test-event', name: 'Test event'}),
        };
        const player = {
            isPlayer: true,
            async getCardsToPay(_cardToPay, _resourceType, excluded = new Set()) {
                return {
                    generators: generators.filter(generator =>
                        !excluded.has(generator.id)),
                    hand: [],
                };
            },
            getCard: cardToGet => cardToGet,
            hand: {
                getCard: cardToGet => cardToGet,
            },
            async spendResourcesX() {
                return {
                    generators: [generator],
                    hand: [],
                    resources: [RESOURCE_ENERGY],
                };
            },
        };
        const generator = {
            abilities: [{
                isResource: true,
                resource: RESOURCE_ENERGY,
            }],
            id: 'energy-resource',
            owner: player,
            async resolveResourceAbility() {},
            toObj() {
                return {id: this.id};
            },
        };
        const generators = [generator];
        const match = {
            refresh: async () => {},
            triggerCards: {},
        };
        const playCardEffect = new PlayCardEffect({card, match});

        playCardEffect.getCost = async () => card.cost;
        playCardEffect.modifyCost = -1;
        const resourceCost = await playCardEffect.getResourceCost(
            {card, match, player},
            {deferCostReduction: true}
        );
        const spendXEffect = new SpendXEffect({
            match,
            resourceType: RESOURCE_ENERGY,
            selectedTarget: player,
        });
        const arrow = new Arrow({cost: spendXEffect, match});
        const costGroup = new CostGroup({
            costs: [resourceCost, arrow],
            match,
        });
        const params = {card, match, player, playCardEffect};
        const effect = await costGroup.getEffect(params);

        effect.openDialog = async dialog => ({
            selected: dialog.data.options[1],
        });
        const result = await costGroup.pay(params, params, effect);

        assert.equal(result.resolved, true);
        assert.deepEqual(spendXEffect.paid, [RESOURCE_ENERGY]);
        assert.equal(resourceCost.amount, 0);
        assert.equal(playCardEffect.costReductionRemaining, 0);
    });

    test('applies a cost reduction to the first resource cost chosen', async () => {
        const runPayment = async payArrowFirst => {
            const calls = {
                costChoices: [],
                printedCostAmounts: [],
                spendRequirements: [],
            };
            const card = {
                cost: 2,
                id: 'test-event',
                isEvent: true,
                name: 'Test event',
                requirement: [],
                resourceType: RESOURCE_ANY,
                currentSide: {abilities: []},
                toObj: () => ({id: 'test-event', name: 'Test event'}),
            };
            const player = {
                isPlayer: true,
                async getCardsToPay(_cardToPay, _resourceType, excluded = new Set()) {
                    return {
                        generators: generators.filter(generator =>
                            !excluded.has(generator.id)),
                        hand: [],
                    };
                },
                getCard: cardToGet => cardToGet,
                hand: {
                    getCard: cardToGet => cardToGet,
                },
                async spendResources(requirements, cardToPay, excluded) {
                    calls.spendRequirements.push(requirements);
                    const {generators: availableGenerators} =
                        await this.getCardsToPay(
                            cardToPay,
                            RESOURCE_ANY,
                            excluded
                        );
                    const paidGenerators =
                        availableGenerators.slice(0, requirements.length);

                    return {
                        fullyPaid: true,
                        generators: paidGenerators,
                        hand: [],
                        resources: paidGenerators.map(() => RESOURCE_PHYSICAL),
                    };
                },
            };
            const generators = Array.from({length: 3}, (_value, index) => ({
                abilities: [{
                    isResource: true,
                    resource: RESOURCE_PHYSICAL,
                }],
                id: `resource-${index}`,
                owner: player,
                async resolveResourceAbility() {},
                toObj() {
                    return {id: this.id};
                },
            }));
            const match = {
                refresh: async () => {},
                triggerCards: {},
            };
            const playCardEffect = new PlayCardEffect({card, match});

            playCardEffect.getCost = async () => card.cost;
            playCardEffect.modifyCost = -1;
            playCardEffect.openDialog = async dialog => {
                calls.printedCostAmounts.push(dialog.data.cost);
                const paidGenerators =
                    dialog.data.cards.generators.slice(0, dialog.data.cost);

                return {
                    paid: {
                        generators: paidGenerators,
                        hand: [],
                    },
                    resources: paidGenerators.map(() => RESOURCE_PHYSICAL),
                };
            };

            const resourceCost = await playCardEffect.getResourceCost(
                {card, match, player},
                {deferCostReduction: true}
            );
            const arrow = new Arrow({
                cost: new SpendEffect({
                    match,
                    resources: [RESOURCE_ANY],
                    selectedTarget: player,
                }),
                match,
            });
            const costGroup = new CostGroup({
                costs: [resourceCost, arrow],
                match,
            });
            const params = {card, match, player, playCardEffect};
            const effect = await costGroup.getEffect(params);

            effect.openDialog = async dialog => {
                calls.costChoices.push(dialog);

                return {
                    selected: dialog.data.options[payArrowFirst ? 1 : 0],
                };
            };

            const result = await costGroup.pay(params, params, effect);

            assert.equal(result.resolved, true);

            return calls;
        };

        const printedCostFirst = await runPayment(false);
        assert.deepEqual(printedCostFirst.printedCostAmounts, [1]);
        assert.deepEqual(printedCostFirst.spendRequirements, [[RESOURCE_ANY]]);
        assert.equal(printedCostFirst.costChoices.length, 1);

        const arrowCostFirst = await runPayment(true);
        assert.deepEqual(arrowCostFirst.printedCostAmounts, [2]);
        assert.deepEqual(arrowCostFirst.spendRequirements, []);
        assert.equal(arrowCostFirst.costChoices.length, 1);
    });

    test('does not prompt to pay a card whose calculated cost is zero', async () => {
        const {calls, effect, player} = createPlayCardEffect({
            calculatedCost: 0,
        });

        await effect.payCost({player});

        assert.equal(calls.dialogs.length, 0);
        assert.equal(calls.getCardsToPay, 0);
        assert.equal(effect.canceled, false);
    });

    test('still prompts for a resource requirement when calculated cost is zero', async () => {
        const {calls, effect, player} = createPlayCardEffect({
            calculatedCost: 0,
            requirement: [RESOURCE_MENTAL],
        });

        await effect.payCost({player});

        assert.equal(calls.dialogs.length, 1);
        assert.equal(calls.dialogs[0].data.cost, 0);
        assert.deepEqual(calls.dialogs[0].data.requirement, [RESOURCE_MENTAL]);
    });

    test('still prompts to pay a positive calculated cost', async () => {
        const {calls, effect, player} = createPlayCardEffect({
            calculatedCost: 2,
        });

        await effect.payCost({player});

        assert.equal(calls.dialogs.length, 1);
        assert.equal(calls.dialogs[0].data.cost, 2);
    });

    test('shows an explanatory dialog when required resource types are unavailable', async () => {
        const {calls, effect, player} = createPlayCardEffect({
            calculatedCost: 2,
            resourceType: RESOURCE_PHYSICAL,
        });
        player.getCardsToPay = async () => ({
            generators: [],
            hand: [{
                id: 'one-physical',
                resources: [RESOURCE_PHYSICAL],
                toObj: () => ({
                    id: 'one-physical',
                    resources: [RESOURCE_PHYSICAL],
                }),
            }],
        });

        await effect.payCost({player});

        assert.equal(calls.dialogs.length, 1);
        assert.equal(calls.dialogs[0].dialogType, DIALOG_LIST);
        assert.equal(calls.dialogs[0].title, 'Coste no pagado');
        assert.equal(
            calls.dialogs[0].subtitle,
            `No tienes suficientes recursos de tipo [${RESOURCE_PHYSICAL}] para pagar este coste.`
        );
    });

    test('checks the printed cost and resource requirements together', async () => {
        const {calls, effect, player} = createPlayCardEffect({
            calculatedCost: 1,
            requirement: [RESOURCE_MENTAL],
            resourceType: RESOURCE_PHYSICAL,
        });
        player.getCardsToPay = async () => ({
            generators: [],
            hand: [{
                id: 'one-wild',
                resources: [RESOURCE_WILD],
                toObj: () => ({id: 'one-wild'}),
            }],
        });

        await effect.payCost({player});

        assert.equal(calls.dialogs.length, 1);
        assert.equal(calls.dialogs[0].dialogType, DIALOG_LIST);
        assert.equal(
            calls.dialogs[0].subtitle,
            `No tienes suficientes recursos de tipo [${RESOURCE_PHYSICAL}] y [${RESOURCE_MENTAL}] para pagar este coste.`
        );
    });

    test('stages a shared resource generator controlled by another player', async () => {
        const {effect, player} = createPlayCardEffect({calculatedCost: 1});
        const milano = {
            abilities: [{isResource: true, resource: RESOURCE_WILD}],
            controller: {id: 'other-player'},
            id: 'milano--ship-command-1',
            name: 'Milano',
            toObj() {
                return {id: this.id, name: this.name};
            },
        };
        player.getCardsToPay = async () => ({
            generators: [milano],
            hand: [],
        });
        player.getCard = () => undefined;
        effect.openDialog = async ({data}) => {
            assert.deepEqual(
                data.cards.generators.map(({id}) => id),
                [milano.id]
            );

            return {
                paid: {
                    generators: [{id: milano.id}],
                    hand: [],
                },
                resources: [RESOURCE_WILD],
            };
        };

        const resourceCost = await effect.getResourceCost({player});
        const session = new CostPaymentSession();
        const payment = await effect.payCost(
            {player},
            session,
            resourceCost
        );
        const paymentEffect = {resourceCost};

        session.stagePayment(paymentEffect, payment, {card: effect.card});
        const stagedPayment = session.getPayment(paymentEffect);

        assert.deepEqual(
            stagedPayment.generators,
            [milano]
        );
        assert.deepEqual(
            stagedPayment.resources,
            [RESOURCE_WILD]
        );
    });

    test('restricts every adjusted card-cost resource to its configured type', async () => {
        const {calls, effect, player} = createPlayCardEffect({
            calculatedCost: 2,
            resourceType: RESOURCE_PHYSICAL,
        });
        effect.modifyCost = 1;

        const resourceCost = await effect.getResourceCost({player});
        assert.equal(resourceCost.amount, 3);
        assert.deepEqual(resourceCost.getRequiredResources(), [
            RESOURCE_PHYSICAL,
            RESOURCE_PHYSICAL,
            RESOURCE_PHYSICAL,
        ]);

        await effect.payCost({player});

        assert.equal(
            calls.getCardsToPayParams[1],
            RESOURCE_PHYSICAL
        );
        assert.equal(
            calls.dialogs[0].data.resourceType,
            RESOURCE_PHYSICAL
        );
        assert.deepEqual(calls.dialogs[0].data.requirement, []);
    });

    test('a restricted card whose cost is reduced to zero needs no resource', async () => {
        const {calls, effect, player} = createPlayCardEffect({
            calculatedCost: 1,
            resourceType: RESOURCE_PHYSICAL,
        });
        effect.modifyCost = -1;

        const resourceCost = await effect.getResourceCost({player});
        assert.equal(resourceCost.amount, 0);
        assert.equal(resourceCost.requiresPayment, false);

        await effect.payCost({player});

        assert.equal(calls.dialogs.length, 0);
        assert.equal(calls.getCardsToPay, 0);
    });

    test('passes conditional paid-resource preferences to the payment dialog', async () => {
        const paidResourceCondition = new DoIfHasPaidEffect({
            match: {},
            resources: [RESOURCE_PHYSICAL],
        });
        const ability = {
            effect: new ChainedEffect({
                effects: [
                    new Effect({
                        match: {},
                        thenEffect: paidResourceCondition,
                    }),
                ],
                match: {},
            }),
        };
        const {calls, effect, player} = createPlayCardEffect({
            ability,
            calculatedCost: 2,
        });

        await effect.payCost({player});

        assert.deepEqual(
            calls.dialogs[0].data.resourcePreferences,
            [RESOURCE_PHYSICAL]
        );
    });

    test('requires a qualifying resource when only the paid branch can run', async () => {
        const paidBranch = new Effect({match: {}});
        paidBranch.canRun = async () => true;
        const unpaidBranch = new Effect({match: {}});
        unpaidBranch.canRun = async () => false;
        const paidResourceCondition = new DoIfHasPaidEffect({
            effect: paidBranch,
            effectNot: unpaidBranch,
            match: {},
            resources: [RESOURCE_MENTAL],
        });
        const ability = {effect: paidResourceCondition};
        const {calls, effect, player} = createPlayCardEffect({
            ability,
            calculatedCost: 3,
        });
        const resourceCost = await effect.getResourceCost({player});

        assert.deepEqual(resourceCost.requirement, [RESOURCE_MENTAL]);

        effect.openDialog = async dialog => {
            calls.dialogs.push(dialog);
            return undefined;
        };
        await effect.payCost({player}, undefined, resourceCost);

        assert.deepEqual(calls.dialogs[0].data.requirement, [RESOURCE_MENTAL]);
        assert.equal(effect.paymentCancelled, true);
    });

    test('does not require a qualifying resource when the unpaid branch can run', async () => {
        const paidBranch = new Effect({match: {}});
        paidBranch.canRun = async () => true;
        const unpaidBranch = new Effect({match: {}});
        unpaidBranch.canRun = async () => true;
        const paidResourceCondition = new DoIfHasPaidEffect({
            effect: paidBranch,
            effectNot: unpaidBranch,
            match: {},
            resources: [RESOURCE_MENTAL],
        });
        const {effect, player} = createPlayCardEffect({
            ability: {effect: paidResourceCondition},
            calculatedCost: 3,
        });
        const resourceCost = await effect.getResourceCost({player});

        assert.deepEqual(resourceCost.requirement, []);
    });

    test('passes exclusive paid-resource preferences to the payment dialog', async () => {
        const paidResourceCondition = new DoIfHasPaidEffect({
            match: {},
            resources: [RESOURCE_PHYSICAL],
            exclusive: true,
        });
        const ability = {
            effect: new ChainedEffect({
                effects: [paidResourceCondition],
                match: {},
            }),
        };
        const {calls, effect, player} = createPlayCardEffect({
            ability,
            calculatedCost: 2,
        });

        await effect.payCost({player});

        assert.deepEqual(
            calls.dialogs[0].data.exclusiveResourcePreferences,
            [RESOURCE_PHYSICAL]
        );
    });

    test('passes enter-play paid-resource preferences when paying to play a card', async () => {
        const enterPlayAbility = new ResponseAbility({
            effect: new DoIfHasPaidEffect({
                match: {},
                resources: [RESOURCE_ENERGY],
            }),
            match: {},
            trigger: TRIGGER_CARD_ENTER_PLAY,
        });
        const {calls, effect, player} = createPlayCardEffect({
            cardAbilities: [enterPlayAbility],
            calculatedCost: 1,
        });

        await effect.payCost({player});

        assert.deepEqual(
            calls.dialogs[0].data.resourcePreferences,
            [RESOURCE_ENERGY]
        );
    });

    test('passes the play effect to card play validation', async () => {
        let validationParams;
        const card = {
            async canPlay(params) {
                validationParams = params;

                return true;
            },
        };
        const effect = new PlayCardEffect({
            card,
            match: {},
        });

        assert.equal(await effect.canRun({player: {}}), true);
        assert.equal(validationParams.playCardEffect, effect);
    });

    test('returns an event to hand when its arrow cost is cancelled', async () => {
        const card = {
            isEvent: true,
            isPlayerCard: false,
            isUpgrade: false,
            requirement: [],
        };
        const player = {
            hand: {
                cards: [card],
                async discardHand(discardedCard) {
                    this.cards.splice(this.cards.indexOf(discardedCard), 1);
                },
                addCard(returnedCard) {
                    this.cards.push(returnedCard);
                },
                async refresh() {},
            },
        };
        const match = {triggerCards: {}};
        const arrow = new Arrow({
            cost: new CancelledPaymentEffect({match}),
            match,
        });
        const ability = {
            costs: new CostGroup({
                costs: [arrow],
                match,
            }),
            paymentCancelled: false,
            async prepareToResolve() {
                return {canRun: true, preselectedTarget: false};
            },
        };
        const effect = new PlayCardEffect({
            ability,
            card,
            match,
        });

        effect.getCost = async () => 0;

        await effect.runEffect({player});

        assert.equal(effect.paymentCancelled, true);
        assert.equal(effect.played, false);
        assert.equal(effect.canceled, true);
        assert.deepEqual(player.hand.cards, [card]);
        assert.equal(card.isPlaying, false);
    });

    test('resource, basic-action, and arrow costs are staged together and all abort on cancellation', async () => {
        const eventCard = {
            abilities: [],
            currentSide: {abilities: []},
            cost: 1,
            exhausted: false,
            id: 'event-with-costs',
            isEvent: true,
            isPlayerCard: true,
            isUpgrade: false,
            name: 'Test Event',
            requirement: [],
            toObj() {
                return {id: this.id, name: this.name};
            },
            exhaust() {
                this.exhausted = true;
            },
            async refresh() {},
        };
        const resourceCard = {
            card: {
                getResources: () => [RESOURCE_MENTAL],
            },
            id: 'resource-card',
            toObj() {
                return {id: this.id, resources: [RESOURCE_MENTAL]};
            },
        };
        const hand = {
            cards: [eventCard, resourceCard],
            addCard(card) {
                this.cards.push(card);
            },
            async discardHand(card) {
                this.cards.splice(this.cards.indexOf(card), 1);
            },
            getCard(cardId) {
                return this.cards.find(card => card.id === cardId);
            },
            async refresh() {},
        };
        const player = {
            getCard(cardId) {
                return hand.getCard(cardId);
            },
            async getCardsToPay(_card, _resourceType, excludedCardIds) {
                return {
                    generators: [],
                    hand: excludedCardIds.has(resourceCard.id) ? [] : [resourceCard],
                };
            },
            hand,
            isPlayer: true,
        };
        eventCard.controller = player;
        eventCard.owner = player;
        const match = {
            openDialog: async ({dialogType, data}) => {
                if (dialogType === DIALOG_LIST) {
                    return {selected: data.options[0]};
                }
                if (dialogType === DIALOG_PAY_COST) {
                    return {
                        paid: {
                            generators: [],
                            hand: [{id: resourceCard.id}],
                        },
                        resources: [RESOURCE_MENTAL],
                    };
                }

                throw new Error(`Unexpected dialog: ${dialogType}`);
            },
            triggerCards: {},
        };
        const basicCost = new BasicActivationCost({
            match,
        });
        const arrow = new Arrow({
            cost: new CancelledPaymentEffect({match}),
            match,
        });
        const ability = {
            costs: new CostGroup({
                costs: [basicCost, arrow],
                match,
            }),
            async prepareToResolve() {
                return {canRun: true, preselectedTarget: false};
            },
            async resolveAbility() {
                assert.fail('The ability must not resolve after a cost is cancelled.');
            },
        };
        const effect = new PlayCardEffect({
            ability,
            card: eventCard,
            match,
        });
        effect.getCost = async () => 1;

        await effect.runEffect({match, player});

        assert.equal(effect.paymentCancelled, true);
        assert.equal(effect.played, false);
        assert.equal(eventCard.exhausted, false);
        assert.ok(hand.cards.includes(eventCard));
        assert.ok(hand.cards.includes(resourceCard));
        assert.deepEqual(effect.resourcesPaid, []);
    });

    test('cancelling an ally printed-cost payment returns the event and leaves the ally in the discard pile', async () => {
        const ally = {
            id: 'discarded-ally',
            name: 'Discarded Ally',
            type: CARD_TYPE_ALLY,
            cost: 2,
            toObj() {
                return {id: this.id, name: this.name, type: this.type};
            },
        };
        const eventCard = {
            id: 'make-the-call',
            name: 'Hacer la llamada',
            isEvent: true,
            isPlayerCard: false,
            isUpgrade: false,
            requirement: [],
        };
        const dialogs = [];
        let abilityResolved = false;
        const player = {
            isPlayer: true,
            deck: {
                cards: [],
                discardPile: [ally],
            },
            hand: {
                cards: [eventCard],
                async discardHand(card) {
                    this.cards.splice(this.cards.indexOf(card), 1);
                },
                addCard(card) {
                    this.cards.push(card);
                },
                async refresh() {},
            },
        };
        const match = {
            players: [player],
            triggerCards: {},
            async openDialog(options) {
                dialogs.push(options);

                if (options.dialogType === DIALOG_SELECT_CARD) {
                    assert.equal(options.showCancel, true);

                    return {selected: [{id: ally.id}]};
                }
                if (options.dialogType === DIALOG_PAY_COST) {
                    return undefined;
                }

                throw new Error(`Unexpected dialog: ${options.dialogType}`);
            },
        };
        player.spendResources = async (resources, card, _excludedCardIds, options) => {
            assert.deepEqual(resources, Array(ally.cost).fill(RESOURCE_ANY));
            assert.equal(card, ally);
            assert.equal(options.showCancel, true);

            return match.openDialog({
                dialogType: DIALOG_PAY_COST,
                showCancel: options.showCancel,
            });
        };

        const arrow = new Arrow({
            cost: new SimultaneousEffect({
                effects: [
                    new SearchCardsEffect({
                        filter: {type: CARD_TYPE_ALLY},
                        locations: [PLACE_DISCARD_PILE],
                        match,
                        players: TARGET_ALL_PLAYERS,
                        showCancel: true,
                    }),
                    new PayPrintedCostEffect({match}),
                ],
                match,
                outputParams: ['selectedCard'],
                selectedTarget: player,
                target: TARGET_YOU,
            }),
            match,
        });
        const ability = {
            arrow,
            costs: new CostGroup({
                costs: [arrow],
                match,
            }),
            isAction: true,
            paymentCancelled: false,
            async prepareToResolve() {
                return {canRun: true, preselectedTarget: false};
            },
            async resolveAbility() {
                abilityResolved = true;
            },
        };
        const effect = new PlayCardEffect({
            ability,
            card: eventCard,
            match,
        });
        effect.getCost = async () => 0;

        await effect.runEffect({match, player});

        assert.deepEqual(dialogs.map(({dialogType}) => dialogType), [
            DIALOG_SELECT_CARD,
            DIALOG_PAY_COST,
        ]);
        assert.equal(dialogs[1].showCancel, true);
        assert.equal(abilityResolved, false);
        assert.equal(effect.canceled, true);
        assert.deepEqual(player.hand.cards, [eventCard]);
        assert.equal(eventCard.isPlaying, false);
        assert.deepEqual(player.deck.discardPile, [ally]);
    });
});
