import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    CALC_COUNT,
    DIALOG_DISCARD_HAND,
    DIALOG_LIST,
    DIALOG_SELECT_CARD,
    DIALOG_USE_CARD,
    PRIORITY_INTERRUPT,
    PRIORITY_RESPONSE,
    PLACE_DISCARD_PILE,
    RESOURCE_ENERGY,
    RESOURCE_ANY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_YOU,
    TRIGGER_ENCOUNTER_REVEAL,
    TRIGGER_THIS_ATTACK,
    TRIGGER_WOULD_PLACE_THREAT,
} from 'mc-shared';
import {Arrow} from '../../src/abilities/core/arrow.js';
import {Ability} from '../../src/abilities/core/ability.js';
import {InterruptAbility} from '../../src/abilities/interrupt/interrupt-ability.js';
import {ResponseAbility} from '../../src/abilities/response/response-ability.js';
import {ChainedEffect} from '../../src/effects/chained-effect.js';
import {Effect} from '../../src/effects/effect.js';
import {PayPrintedCostEffect} from '../../src/effects/pay-printed-cost-effect.js';
import {SearchCardsEffect} from '../../src/effects/search-cards-effect.js';
import {SelectDiscardCardEffect} from '../../src/effects/select-discard-card-effect.js';
import {SelectDiscardToFindCardEffect} from '../../src/effects/select-discard-to-find-card-effect.js';
import {SimultaneousEffect} from '../../src/effects/simultaneous-effect.js';
import {SpendEffect} from '../../src/effects/spend-effect.js';
import {CostPaymentSession} from '../../src/utils/cost-payment-session.js';
import {Engine} from '../../src/engine/engine.js';
import {Match} from '../../src/model/match/match.js';
import {
    restoreMatch,
    serializeMatch,
} from '../../src/utils/match-serialization.js';
import {Trigger} from '../../src/triggers/base/trigger.js';

class ResponseCostEffect extends Effect {
    constructor(params) {
        super(params);
        this.commits = params.commits;
    }
    getTriggersEnds() {
        return [TRIGGER_THIS_ATTACK];
    }
    async execute() {
        this.commits.push('other-cost');
    }
}

class InterruptibleCostEffect extends Effect {
    constructor(params) {
        super(params);
        this.blocked = false;
    }
    canRun() {
        return !this.blocked;
    }
    getTriggersWould() {
        return [TRIGGER_WOULD_PLACE_THREAT];
    }
    async execute() {
        throw new Error('A blocked cost must not execute.');
    }
}

const createResourceGenerator = (
    id,
    resources,
    onResolve = () => {},
    controller
) => ({
    abilities: [{
        isResource: true,
        resources,
    }],
    controller,
    id,
    async resolveResourceAbility() {
        onResolve();
    },
    toObj() {
        return {
            id: this.id,
            abilities: this.abilities,
        };
    },
});

describe('Arrow cost payment', () => {
    test('does not serialize a printed-cost effect payment session', () => {
        const card = {cost: 2, name: 'Test ally'};
        const match = new Match({mc: {}, name: 'cost-session-snapshot'});
        const effect = new PayPrintedCostEffect({
            match,
            selectedTarget: card,
        });
        const costPaymentSession = new CostPaymentSession();

        assert.deepEqual(
            effect.getCostPaymentEffects({card, costPaymentSession}),
            [effect]
        );
        effect.resourceCost.amount = 1;
        match.pendingCostEffect = effect;

        const snapshot = serializeMatch(match);
        const effectNode = snapshot.nodes.find(({type}) =>
            type === 'PayPrintedCostEffect');

        assert.ok(effectNode);
        assert.equal(
            effectNode.properties.some(([name]) =>
                name === 'resourceCostSession'),
            false
        );

        const restoredMatch = restoreMatch(snapshot, {});
        const restoredEffect = restoredMatch.pendingCostEffect;
        const restoredCard = restoredEffect.selectedTarget;

        assert.equal(restoredEffect.resourceCostSession, undefined);
        assert.equal(restoredEffect.resourceCost.amount, 1);
        restoredEffect.getCostPaymentEffects({
            card: restoredCard,
            costPaymentSession: new CostPaymentSession(),
        });
        assert.equal(restoredEffect.resourceCost.amount, restoredCard.cost);
    });

    test('stages costs in the chosen order and resolves their responses after all costs', async () => {
        const commits = [];
        const paymentOrder = [];
        const reservedCardIds = [];
        const selectedIndexes = [2, 0];
        const costCard = {
            id: 'cost-card',
            image: 'heroes/test/00001.png',
            name: 'Carta con coste',
            toObj() {
                return {
                    id: this.id,
                    image: this.image,
                    name: this.name,
                };
            },
        };
        const match = {
            openDialog: async ({dialogType, title, data}) => {
                if (dialogType === DIALOG_LIST) {
                    assert.equal(title, '¿Qué coste quieres pagar ahora?');
                    assert.deepEqual(data.card, costCard.toObj());
                    const selectedIndex = selectedIndexes.shift();

                    return {selected: data.options[selectedIndex]};
                }
                if (dialogType === DIALOG_USE_CARD) {
                    return {selected: {id: responseCard.id}};
                }
            },
            triggerCards: {},
        };
        const player = {
            hand: {cards: []},
            isPlayer: true,
            async getCardsToPay(_cardToPlay, resources, excludedCardIds = new Set()) {
                const requiredResources = Array.isArray(resources) ?
                    resources :
                    [resources];
                const generators = requiredResources.map(resource =>
                    createResourceGenerator(
                        `generator-${resource}`,
                        [resource],
                        undefined,
                        this
                    )
                ).filter(({id}) => !excludedCardIds.has(id));

                return {generators, hand: []};
            },
            async spendResources(resources, _cardToPay, excludedCardIds) {
                const resource = resources[0];
                paymentOrder.push(resource);
                reservedCardIds.push([...excludedCardIds]);
                assert.deepEqual(commits.filter(value => value.startsWith('generator-')), []);

                return {
                    generators: [createResourceGenerator(
                        `generator-${resource}`,
                        [resource],
                        () => {
                            commits.push(`generator-${resource}`);
                        },
                        player
                    )],
                    hand: [],
                    resources,
                };
            },
        };
        const responseCard = {
            id: 'response-card',
            owner: player,
            triggers: {},
            toObj() {
                return {id: this.id};
            },
        };
        const responseEffect = {
            resolved: false,
            async canRun() {
                return true;
            },
            async runEffect() {
                assert.deepEqual(
                    commits.filter(value => value.startsWith('generator-')),
                    [
                        `generator-${RESOURCE_MENTAL}`,
                        `generator-${RESOURCE_ENERGY}`,
                        `generator-${RESOURCE_PHYSICAL}`,
                    ]
                );
                commits.push('response');
                this.resolved = true;
            },
        };
        const responseAbility = new ResponseAbility({
            effect: responseEffect,
            match,
            name: 'Response to cost',
            trigger: TRIGGER_THIS_ATTACK,
        });
        responseAbility.card = responseCard;
        responseCard.triggers[TRIGGER_THIS_ATTACK] = {
            [PRIORITY_RESPONSE]: [
                new Trigger({
                    ability: responseAbility,
                    card: responseCard,
                    trigger: TRIGGER_THIS_ATTACK,
                }),
            ],
        };
        match.triggerCards[responseCard.id] = responseCard;

        const cost = new ChainedEffect({
            effects: [
                new ResponseCostEffect({commits, match, target: TARGET_YOU}),
                new SpendEffect({
                    match,
                    resources: [RESOURCE_MENTAL],
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
                new SpendEffect({
                    match,
                    resources: [RESOURCE_ENERGY],
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
                new SpendEffect({
                    match,
                    resources: [RESOURCE_PHYSICAL],
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
            ],
            match,
            selectedTarget: player,
            target: TARGET_YOU,
        });
        const arrow = new Arrow({cost});
        const abilityEffect = {
            resolved: false,
            async canRun() {
                return true;
            },
            async runEffect() {
                commits.push('ability-effect');
                this.resolved = true;
            },
        };
        const ability = new Ability({
            arrow,
            effect: abilityEffect,
            match,
        });
        ability.card = costCard;

        await ability.resolveAbility({
            card: ability.card,
            match,
            player,
        });
        assert.equal(ability.resolved, true);
        assert.deepEqual(paymentOrder, [
            RESOURCE_PHYSICAL,
            RESOURCE_MENTAL,
            RESOURCE_ENERGY,
        ]);
        assert.deepEqual(reservedCardIds, [
            [],
            [`generator-${RESOURCE_PHYSICAL}`],
            [`generator-${RESOURCE_PHYSICAL}`, `generator-${RESOURCE_MENTAL}`],
        ]);
        assert.equal(commits.at(-2), 'response');
        assert.equal(commits.at(-1), 'ability-effect');
    });

    test('stages discard selections and reserves those cards for the remaining costs', async () => {
        const discarded = [];
        const selectedCard = {
            id: 'selected-to-discard',
            isEvent: false,
            toObj() {
                return {id: this.id};
            },
        };
        const resourceCard = {
            card: {
                getResources: () => [RESOURCE_MENTAL],
            },
            endTriggers() {},
            id: 'selected-as-resource',
            resources: [RESOURCE_MENTAL],
            isEvent: false,
            toObj() {
                return {id: this.id, resources: this.resources};
            },
        };
        const player = {
            isPlayer: true,
            hand: {
                cards: [selectedCard, resourceCard],
                async refresh() {},
                discardHand(card) {
                    this.cards.splice(this.cards.indexOf(card), 1);
                },
            },
            async getCardsToPay(_cardToPlay, resources, excludedCardIds = new Set()) {
                const requiredResources = Array.isArray(resources) ?
                    resources :
                    [resources];

                return {
                    generators: [],
                    hand: this.hand.cards.filter(card =>
                        !excludedCardIds.has(card.id) &&
                        card.resources?.some(resource =>
                            requiredResources.includes(resource))
                    ),
                };
            },
            deck: {
                async discard(card) {
                    discarded.push(card.id);
                },
                refresh() {},
            },
            async spendResources(resources, _cardToPay, excludedCardIds, options) {
                assert.equal(options.allowPartial, false);
                assert.ok(excludedCardIds.has(selectedCard.id));
                assert.ok(this.hand.cards.includes(selectedCard));

                return {
                    generators: [],
                    hand: [resourceCard],
                    resources,
                };
            },
        };
        const match = {
            triggerCards: {},
            async openDialog({dialogType, data}) {
                if (dialogType === DIALOG_LIST) {
                    return {selected: data.options[0]};
                }

                return {selected: [{id: selectedCard.id}]};
            },
        };
        const cost = new ChainedEffect({
            effects: [
                new SelectDiscardToFindCardEffect({
                    count: 1,
                    match,
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
                new SpendEffect({
                    match,
                    resources: [RESOURCE_MENTAL],
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
            ],
            match,
            selectedTarget: player,
            target: TARGET_YOU,
        });
        const arrow = new Arrow({cost});

        assert.equal(await arrow.pay({
            card: {id: 'ability-card'},
            match,
            player,
        }), true);
        assert.deepEqual(discarded, [
            selectedCard.id,
            resourceCard.id,
        ]);
        assert.deepEqual(player.hand.cards, []);
    });

    test('passes a calculated discard limit to the cost payment dialog', async () => {
        const discarded = [];
        const cards = ['discard-1', 'discard-2', 'keep'].map(id => ({
            id,
            isEvent: false,
            toObj() {
                return {id: this.id};
            },
        }));
        const player = {
            isPlayer: true,
            hand: {
                cards,
                async refresh() {},
                discardHand(card) {
                    this.cards.splice(this.cards.indexOf(card), 1);
                },
            },
            deck: {
                async discard(card) {
                    discarded.push(card.id);
                },
                refresh() {},
            },
        };
        const match = {
            enemies: [{id: 'villain'}, {id: 'minion'}],
            triggerCards: {},
            async openDialog({dialogType, data, showCancel}) {
                assert.equal(dialogType, DIALOG_DISCARD_HAND);
                assert.equal(data.count, 2);
                assert.equal(showCancel, true);

                return {
                    selected: [
                        {id: 'discard-1'},
                        {id: 'discard-2'},
                    ],
                };
            },
        };
        player.match = match;

        const cost = new SelectDiscardCardEffect({
            match,
            minCount: 0,
            paramsCalc: {
                target: 'player.match.enemies',
                formula: CALC_COUNT,
            },
            selectedTarget: player,
            target: TARGET_YOU,
            upTo: true,
        });
        const arrow = new Arrow({cost});

        assert.equal(await arrow.pay({match, player}), true);
        assert.deepEqual(discarded, ['discard-1', 'discard-2']);
        assert.deepEqual(player.hand.cards.map(card => card.id), ['keep']);
    });

    test('staged search choices are passed through Arrow outputParams', async () => {
        const selectedCard = {
            id: 'searched-card',
            toObj() {
                return {id: this.id};
            },
        };
        const player = {
            hand: {cards: []},
            deck: {discardPile: [selectedCard]},
            isPlayer: true,
            async getCardsToPay(_cardToPlay, resources, excludedCardIds = new Set()) {
                const requiredResources = Array.isArray(resources) ?
                    resources :
                    [resources];
                const generators = requiredResources.map(resource =>
                    createResourceGenerator(
                        `generator-${resource}`,
                        [resource],
                        undefined,
                        this
                    )
                ).filter(({id}) => !excludedCardIds.has(id));

                return {generators, hand: []};
            },
            async spendResources(resources) {
                return {
                    generators: [createResourceGenerator(
                        `generator-${resources[0]}`,
                        [RESOURCE_MENTAL],
                        () => {},
                        player
                    )],
                    hand: [],
                    resources,
                };
            },
        };
        const match = {
            players: [player],
            triggerCards: {},
            async openDialog({dialogType, data}) {
                if (dialogType === DIALOG_LIST) {
                    return {selected: data.options[0]};
                }
                if (dialogType === DIALOG_SELECT_CARD) {
                    return {selected: [{id: selectedCard.id}]};
                }
            },
        };
        const cost = new ChainedEffect({
            effects: [
                new SearchCardsEffect({
                    locations: [PLACE_DISCARD_PILE],
                    match,
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
                new SpendEffect({
                    match,
                    resources: [RESOURCE_MENTAL],
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
            ],
            match,
            outputParams: ['selectedCard'],
            selectedTarget: player,
            target: TARGET_YOU,
        });
        const params = {
            card: {id: 'ability-card'},
            player,
        };
        const arrow = new Arrow({cost});

        assert.equal(await arrow.pay(params), true);
        assert.equal(params.selectedCard, selectedCard);
    });

    test('shows a cancelable choice for the sole search result before staging its printed cost', async () => {
        const selectedCard = {
            id: 'maria-hill',
            name: 'Maria Hill',
            cost: 2,
            toObj() {
                return {id: this.id, name: this.name};
            },
        };
        const paymentOrder = [];
        const player = {
            deck: {discardPile: [selectedCard]},
            hand: {cards: []},
            isPlayer: true,
            async spendResources(resources, cardToPay) {
                paymentOrder.push('printed-cost');
                assert.equal(cardToPay, selectedCard);
                assert.deepEqual(resources, Array(selectedCard.cost).fill(RESOURCE_ANY));

                return {
                    generators: [createResourceGenerator(
                        'printed-cost-generator',
                        Array(selectedCard.cost).fill(RESOURCE_ENERGY),
                        () => {},
                        player
                    )],
                    hand: [],
                    resources: Array(selectedCard.cost).fill(RESOURCE_ENERGY),
                };
            },
        };
        const match = {
            players: [player],
            triggerCards: {},
            async openDialog({dialogType, data, showCancel}) {
                assert.equal(dialogType, DIALOG_SELECT_CARD);
                assert.equal(showCancel, true);
                paymentOrder.push('select-card');

                return {selected: [{id: data.cards[0].id}]};
            },
        };
        const cardToPlay = {id: 'ability-card', cost: 0};
        const cost = new SimultaneousEffect({
            effects: [
                new SearchCardsEffect({
                    locations: [PLACE_DISCARD_PILE],
                    match,
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
                new PayPrintedCostEffect({
                    match,
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
            ],
            match,
            outputParams: ['selectedCard'],
            selectedTarget: player,
            target: TARGET_YOU,
        });
        const params = {card: cardToPlay, player};

        assert.equal(await new Arrow({cost}).pay(params), true);
        assert.deepEqual(paymentOrder, ['select-card', 'printed-cost']);
        assert.equal(params.selectedCard, selectedCard);
        assert.equal(params.card, cardToPlay);
    });

    test('passes arrow output params to the resolving ability', async () => {
        const selectedCard = {
            id: 'searched-ally',
            name: 'Searched Ally',
            cost: 2,
            toObj() {
                return {id: this.id, name: this.name};
            },
        };
        let resolvedSelectedCard;
        const player = {
            deck: {discardPile: [selectedCard]},
            hand: {cards: []},
            isPlayer: true,
            async spendResources(resources, cardToPay) {
                assert.equal(cardToPay, selectedCard);
                assert.deepEqual(resources, Array(selectedCard.cost).fill(RESOURCE_ANY));

                return {
                    generators: [createResourceGenerator(
                        'printed-cost-generator',
                        Array(selectedCard.cost).fill(RESOURCE_ENERGY),
                        () => {},
                        player
                    )],
                    hand: [],
                    resources: Array(selectedCard.cost).fill(RESOURCE_ENERGY),
                };
            },
        };
        const match = {
            players: [player],
            triggerCards: {},
            async openDialog({dialogType, data}) {
                assert.equal(dialogType, DIALOG_SELECT_CARD);

                return {selected: [{id: data.cards[0].id}]};
            },
        };
        const cardToPlay = {id: 'ability-card', cost: 0};
        const cost = new ChainedEffect({
            effects: [
                new SearchCardsEffect({
                    locations: [PLACE_DISCARD_PILE],
                    match,
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
                new PayPrintedCostEffect({
                    match,
                    selectedTarget: player,
                    target: TARGET_YOU,
                }),
            ],
            match,
            outputParams: ['selectedCard'],
            selectedTarget: player,
            target: TARGET_YOU,
        });
        const effect = {
            resolved: false,
            async canRun() {
                return true;
            },
            async runEffect(params) {
                resolvedSelectedCard = params.selectedCard;
                this.resolved = true;
            },
        };
        const ability = new Ability({
            arrow: new Arrow({cost}),
            effect,
            match,
        });
        ability.card = cardToPlay;

        await ability.resolveAbility({
            card: cardToPlay,
            match,
            player,
        });

        assert.equal(resolvedSelectedCard, selectedCard);
    });

    test('does not re-offer an ability when a cost interrupt makes payment impossible', async () => {
        const calls = {
            blockedCostInterrupts: 0,
            abilityEffects: 0,
            offers: 0,
        };
        const match = {
            openDialog: async ({data}) => {
                return {selected: {id: data.cards[0].id}};
            },
            triggerCards: {},
        };
        const player = {
            hand: {cards: []},
            isPlayer: true,
            async spendResources() {
                assert.fail('A blocked cost must not open its payment dialog.');
            },
        };
        const interruptCard = {
            id: 'cost-blocker',
            owner: player,
            triggers: {},
            toObj() {
                return {id: this.id};
            },
        };
        const cost = new InterruptibleCostEffect({
            match,
            selectedTarget: player,
            target: TARGET_YOU,
        });
        const interruptEffect = {
            resolved: false,
            async canRun() {
                return true;
            },
            async runEffect({effect}) {
                calls.blockedCostInterrupts++;
                effect.blocked = true;
                this.resolved = true;
            },
        };
        const interruptAbility = new InterruptAbility({
            effect: interruptEffect,
            match,
            trigger: TRIGGER_WOULD_PLACE_THREAT,
        });
        interruptAbility.card = interruptCard;
        interruptCard.triggers[TRIGGER_WOULD_PLACE_THREAT] = {
            [PRIORITY_INTERRUPT]: [
                new Trigger({
                    ability: interruptAbility,
                    card: interruptCard,
                    trigger: TRIGGER_WOULD_PLACE_THREAT,
                }),
            ],
        };
        match.triggerCards[interruptCard.id] = interruptCard;

        const abilityCard = {
            id: 'blocked-cost-interrupt',
            owner: player,
            triggers: {},
            toObj() {
                return {id: this.id};
            },
        };
        const abilityEffect = {
            resolved: false,
            async canRun() {
                return true;
            },
            async runEffect() {
                calls.abilityEffects++;
                this.resolved = true;
            },
        };
        const ability = new InterruptAbility({
            arrow: new Arrow({cost}),
            effect: abilityEffect,
            match,
            trigger: TRIGGER_ENCOUNTER_REVEAL,
        });
        ability.card = abilityCard;
        const trigger = new Trigger({
            ability,
            card: abilityCard,
            trigger: TRIGGER_ENCOUNTER_REVEAL,
        });
        abilityCard.triggers[TRIGGER_ENCOUNTER_REVEAL] = {
            [PRIORITY_INTERRUPT]: [trigger],
        };
        match.triggerCards[abilityCard.id] = abilityCard;

        const engine = new Engine();
        engine.match = match;
        engine._openTriggersDialog = async (triggers, _priority, params) => {
            calls.offers++;
            await triggers[0].runTrigger(params);

            return triggers[0];
        };

        await engine.trigger(PRIORITY_INTERRUPT, [TRIGGER_ENCOUNTER_REVEAL], {
            effect: {},
            player,
        });

        assert.equal(calls.offers, 1);
        assert.equal(calls.blockedCostInterrupts, 1);
        assert.equal(calls.abilityEffects, 0);
        assert.equal(ability.arrow.paymentBlocked, true);
        assert.equal(ability.arrow.paymentCancelled, false);
    });
});
