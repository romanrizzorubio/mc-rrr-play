import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_ACTION,
    CARD_TYPE_ALLY,
    CARD_TYPE_RESOURCE,
    DIALOG_SELECT_CARD,
    DIALOG_DISCARD_ORDER,
    DIALOG_PAY_COST,
    DIALOG_SELECT_TARGET,
    DIALOG_USE_CARD,
    EFFECT_SEARCH_CARDS,
    RESOURCE_ENERGY,
    RESOURCE_PHYSICAL,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {Deck} from '../../src/model/match/deck.js';
import {Match} from '../../src/model/match/match.js';
import {PlayerZone} from '../../src/model/match/player-zone.js';
import {GetMaxAlliesEffect} from '../../src/effects/get-max-allies-effect.js';
import {PlayCardEffect} from '../../src/effects/play-card-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';
import leadershipEvents from '../../../mc-data/seed/catalog/aspects/leadership/events.js';
import leadershipSupports from '../../../mc-data/seed/catalog/aspects/leadership/supports.js';
import basicSupports from '../../../mc-data/seed/catalog/aspects/basic/supports.js';

describe('Hacer la llamada', () => {
    test('allows cancelling the ally selection', () => {
        const makeTheCall = leadershipEvents.find(({_id}) =>
            _id === 'leadership-hacer-la-llamada');
        assert.ok(makeTheCall);

        const [{params: ability}] = makeTheCall.card.params.abilities;
        const searchEffect = ability.arrow.params.effects.find(({type}) =>
            type === EFFECT_SEARCH_CARDS);

        assert.ok(searchEffect);
        assert.equal(searchEffect.params.requireMatch, true);
        assert.equal(searchEffect.params.showCancel, true);
    });

    test('is not playable when no player has an ally in their discard pile', async () => {
        const makeTheCall = leadershipEvents.find(({_id}) =>
            _id === 'leadership-hacer-la-llamada');
        assert.ok(makeTheCall);

        const match = {
            isUniqueCard: () => false,
            triggerCards: {},
        };
        const player = {
            isPlayer: true,
            deck: {cards: [], discardPile: []},
            match,
        };
        const otherPlayer = {
            isPlayer: true,
            deck: {cards: [], discardPile: []},
            match,
        };
        match.players = [player, otherPlayer];

        const cardsFactory = new CardsFactory({match});
        const eventCard = cardsFactory.createCard({
            ...makeTheCall.card,
            params: {...makeTheCall.card.params},
        });
        const gameCard = cardsFactory.createGameCard({
            card: eventCard,
            owner: player,
        });
        const playabilityParams = {
            abilityType: ABILITY_ACTION,
            checkOnly: true,
            player,
        };

        assert.equal(await gameCard.canPlay(playabilityParams), false);

        otherPlayer.deck.discardPile.push({
            id: 'discarded-ally',
            type: CARD_TYPE_ALLY,
        });

        assert.equal(await gameCard.canPlay(playabilityParams), true);
    });

    test('opens the in-play ally discard dialog when putting a fifth ally in play with Triskelion', async () => {
        const {heroes} = await loadCatalog();
        const match = new Match({
            mc: {mcSocket: {send() {}}},
            name: 'hacer-la-llamada-test',
        });
        const matchFactory = new MatchFactory(match);
        const player = match.createPlayer({
            name: 'Test player',
            superhero: matchFactory.createSuperhero(heroes[0].config),
            initial: true,
        });
        player.gameZone = new PlayerZone({owner: player});
        player.gameZone.refresh = async () => {};
        player.deck = new Deck({owner: player, isPlayerDeck: true});
        player.deck.cards.push({id: 'remaining-deck-card'});
        player.deck.refresh = async () => {};
        player.hand.refresh = async () => {};

        const cardsFactory = matchFactory.cardsFactory;
        const alliesInPlay = Array.from({length: 4}, (_, index) => {
            const ally = cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_ALLY,
                params: {
                    name: `Aliado en juego ${index + 1}`,
                    cost: 0,
                    attack: 1,
                    thwart: 1,
                    hitPoints: 2,
                },
            }, {index: index + 1, owner: player});
            ally.controller = player;
            player.gameZone.addToGameZone(ally);

            return ally;
        });
        const triskelionConfig = leadershipSupports.find(({_id}) =>
            _id === 'leadership-el-triskelion');
        assert.ok(triskelionConfig);
        const triskelion = cardsFactory.createGameCardFromConfig({
            ...triskelionConfig.card,
            params: {...triskelionConfig.card.params},
        }, {owner: player});
        triskelion.controller = player;
        player.gameZone.addToGameZone(triskelion);
        await triskelion.initTriggers({match, player});

        const getMaxAlliesEffect = new GetMaxAlliesEffect({match});
        await getMaxAlliesEffect.runEffect({match, player});
        assert.equal(getMaxAlliesEffect.maxAllies, 4);

        const allyFromDiscard = cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Aliado del descarte',
                cost: 0,
                attack: 1,
                thwart: 1,
                hitPoints: 2,
            },
        }, {index: 5, owner: player});
        player.deck.discardPile.push(allyFromDiscard);

        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            if (dialog.dialogType === DIALOG_SELECT_CARD) {
                return {selected: [{id: allyFromDiscard.id}]};
            }
            if (dialog.dialogType === DIALOG_SELECT_TARGET) {
                return {selected: {id: alliesInPlay[0].id}};
            }

            return {};
        };

        const makeTheCall = leadershipEvents.find(({_id}) =>
            _id === 'leadership-hacer-la-llamada');
        assert.ok(makeTheCall);
        const event = cardsFactory.createGameCardFromConfig({
            ...makeTheCall.card,
            params: {...makeTheCall.card.params},
        }, {owner: player});
        const playCardEffect = new PlayCardEffect({
            ability: event.abilities[0],
            abilityType: ABILITY_ACTION,
            card: event,
            match,
        });
        player.hand.cards.push(event);

        await playCardEffect.runEffect({card: event, match, player});

        const discardDialog = dialogs.find(({dialogType}) =>
            dialogType === DIALOG_SELECT_TARGET);
        assert.ok(discardDialog);
        assert.ok(dialogs.some(({dialogType}) =>
            dialogType === DIALOG_SELECT_CARD));
        assert.equal(discardDialog.data.cards.length, 5);
        assert.ok(discardDialog.data.cards.some(({id}) =>
            id === allyFromDiscard.id));
        assert.equal(player.allies.length, 4);
        assert.ok(!player.allies.includes(alliesInPlay[0]));
        assert.ok(player.deck.discardPile.includes(alliesInPlay[0]));
        assert.ok(player.allies.includes(allyFromDiscard));
    });

    test('allows overpaying for Hombre Hormiga and Avispa with Hacer la llamada', async () => {
        const {aspects, heroes} = await loadCatalog();
        const makeTheCall = leadershipEvents.find(({_id}) =>
            _id === 'leadership-hacer-la-llamada');
        assert.ok(makeTheCall);

        const cases = [
            {
                allyId: 'leadership-hombre-hormiga',
                heroId: 'ant-man',
                resources: [
                    RESOURCE_PHYSICAL,
                    RESOURCE_PHYSICAL,
                    RESOURCE_PHYSICAL,
                ],
                counters: 3,
            },
            {
                allyId: 'aggression-wasp',
                heroId: 'wasp',
                resources: [RESOURCE_ENERGY, RESOURCE_ENERGY],
                counters: 2,
            },
        ];

        for (const [index, testCase] of cases.entries()) {
            const hero = heroes.find(({_id}) => _id === testCase.heroId);
            const allyDefinition = aspects.find(({_id}) =>
                _id === testCase.allyId);
            assert.ok(hero);
            assert.ok(allyDefinition);

            const match = new Match({
                mc: {mcSocket: {send() {}}},
                name: `hacer-la-llamada-overpay-${index}`,
            });
            match.scenario = {
                gameZone: {
                    currentScheme: undefined,
                    cards: [],
                    inPlayCards: [],
                },
            };

            const matchFactory = new MatchFactory(match);
            const superhero = matchFactory.createSuperhero({
                ...hero.config,
                cards: [],
                precon: [],
                nemesis: [],
                obligation: undefined,
            });
            const player = match.createPlayer({
                name: hero.name,
                superhero,
                initial: true,
            });
            player.gameZone = new PlayerZone({owner: player});
            player.gameZone.refresh = async () => {};
            player.hand.refresh = async () => {};
            player.deck = new Deck({owner: player, isPlayerDeck: true});
            player.deck.cards.push({id: 'remaining-deck-card'});
            player.deck.refresh = async () => {};

            const cardsFactory = matchFactory.cardsFactory;
            const ally = cardsFactory.createGameCardFromConfig(
                allyDefinition.card,
                {index: 1, owner: player},
            );
            const resources = testCase.resources.map((resource, resourceIndex) =>
                cardsFactory.createGameCardFromConfig({
                    type: CARD_TYPE_RESOURCE,
                    params: {
                        name: `Recurso de prueba ${resourceIndex + 1}`,
                        resources: [resource],
                    },
                }, {
                    index: resourceIndex + 2,
                    owner: player,
                }));
            const event = cardsFactory.createGameCardFromConfig({
                ...makeTheCall.card,
                params: {...makeTheCall.card.params},
            }, {index: 10, owner: player});
            player.deck.discardPile.push(ally);
            player.hand.cards.push(event, ...resources);

            const dialogs = [];
            match.openDialog = async dialog => {
                dialogs.push(dialog);
                if (dialog.dialogType === DIALOG_SELECT_CARD) {
                    return {selected: [{id: ally.id}]};
                }
                if (dialog.dialogType === DIALOG_PAY_COST) {
                    return {
                        paid: {
                            generators: [],
                            hand: resources.map(({id}) => ({id})),
                        },
                        resources: testCase.resources,
                    };
                }
                if (dialog.dialogType === DIALOG_DISCARD_ORDER) {
                    return {
                        selected: resources.map(({id}) => ({id})),
                    };
                }
                if (dialog.dialogType === DIALOG_USE_CARD) {
                    return {selected: dialog.data.cards[0]};
                }

                throw new Error(`Unexpected dialog: ${dialog.dialogType}`);
            };

            const playCardEffect = new PlayCardEffect({
                ability: event.abilities[0],
                abilityType: ABILITY_ACTION,
                card: event,
                match,
            });
            await playCardEffect.runEffect({card: event, match, player});

            const paymentDialog = dialogs.find(({dialogType}) =>
                dialogType === DIALOG_PAY_COST);
            assert.ok(paymentDialog);
            assert.equal(paymentDialog.data.card.name, ally.name);
            assert.equal(paymentDialog.data.cost, 0);
            assert.equal(paymentDialog.data.resourceSelectionMode, true);
            assert.ok(player.allies.includes(ally));
            assert.equal(ally.counters, testCase.counters);
            assert.equal(await ally.getHitPoints({player}), testCase.counters);
            assert.equal(playCardEffect.resourcesOverpaid, 0);
            resources.forEach(resource =>
                assert.ok(player.deck.discardPile.includes(resource)));
        }
    });

    test('applies Helitransporte reduction to the ally paid for by the event', async () => {
        const {heroes} = await loadCatalog();
        const match = new Match({
            mc: {mcSocket: {send() {}}},
            name: 'hacer-la-llamada-helicarrier-test',
        });
        match.scenario = {gameZone: {cards: []}};

        const matchFactory = new MatchFactory(match);
        const player = match.createPlayer({
            name: 'Test player',
            superhero: matchFactory.createSuperhero(heroes[0].config),
            initial: true,
        });
        player.gameZone = new PlayerZone({owner: player});
        player.deck = new Deck({owner: player, isPlayerDeck: true});
        player.deck.cards.push({id: 'remaining-deck-card'});
        player.deck.refresh = async () => {};
        player.gameZone.refresh = async () => {};
        player.hand.refresh = async () => {};

        const cardsFactory = matchFactory.cardsFactory;
        const helicarrierConfig = basicSupports.find(({_id}) =>
            _id === 'basic-helicarrier');
        assert.ok(helicarrierConfig);
        const helicarrier = cardsFactory.createGameCardFromConfig(
            helicarrierConfig.card,
            {index: 1, owner: player},
        );
        helicarrier.controller = player;
        player.gameZone.addToGameZone(helicarrier);
        await helicarrier.initTriggers({match, player});

        const ally = cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Aliado de prueba',
                cost: 2,
                attack: 1,
                thwart: 1,
                hitPoints: 2,
            },
        }, {index: 2, owner: player});
        player.deck.discardPile.push(ally);

        const makeTheCall = leadershipEvents.find(({_id}) =>
            _id === 'leadership-hacer-la-llamada');
        assert.ok(makeTheCall);
        const event = cardsFactory.createGameCardFromConfig({
            ...makeTheCall.card,
            params: {...makeTheCall.card.params},
        }, {index: 3, owner: player});
        const resource = cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_RESOURCE,
            params: {
                name: 'Recurso físico',
                resources: [RESOURCE_PHYSICAL],
            },
        }, {index: 4, owner: player});
        player.hand.cards.push(event, resource);

        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            if (dialog.dialogType === DIALOG_SELECT_TARGET) {
                return {
                    selected: dialog.data.cards.find(({id}) =>
                        id === player.id),
                };
            }
            if (dialog.dialogType === DIALOG_SELECT_CARD) {
                return {selected: [{id: ally.id}]};
            }
            if (dialog.dialogType === DIALOG_PAY_COST) {
                return {
                    paid: {
                        generators: [],
                        hand: dialog.data.cards.hand.slice(0, dialog.data.cost),
                    },
                    resources: Array(dialog.data.cost).fill(RESOURCE_PHYSICAL),
                };
            }

            throw new Error(`Unexpected dialog: ${dialog.dialogType}`);
        };

        const [helicarrierAbility] = helicarrier.abilities;
        const activationParams = {
            card: helicarrier,
            match,
            player,
        };
        const prepared = await helicarrierAbility.prepareToResolve(
            activationParams
        );
        assert.equal(prepared.canRun, true);
        await helicarrierAbility.resolveAbility({
            ...activationParams,
            preselectedTarget: prepared.preselectedTarget,
        });

        const playCardEffect = new PlayCardEffect({
            abilityType: ABILITY_ACTION,
            card: event,
            match,
        });
        await playCardEffect.runEffect({card: event, match, player});

        const paymentDialog = dialogs.find(({dialogType}) =>
            dialogType === DIALOG_PAY_COST);
        assert.ok(paymentDialog);
        assert.equal(paymentDialog.data.cost, 1);
        assert.equal(paymentDialog.data.card.name, ally.name);
        assert.equal(playCardEffect.played, true);
        assert.ok(player.allies.includes(ally));
        assert.ok(!player.deck.discardPile.includes(ally));
        assert.ok(!player.hand.cards.includes(resource));
        assert.equal(match.lasting.length, 0);
    });
});
