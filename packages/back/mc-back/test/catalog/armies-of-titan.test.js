import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_BOOST,
    ABILITY_WHEN_DEFEATED,
    ABILITY_WHEN_REVEALED,
    CARD_TYPE_EVENT,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    DIALOG_DISCARD_RANDOM_HAND,
    DIALOG_USE_CARD,
    EFFECT_CHAINED,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DISCARD_UNTIL,
    EFFECT_ENGAGE,
    EFFECT_TOUGH,
    KEYWORD_GUARD,
    TARGET_ENCOUNTER_DECK,
    TARGET_THIS,
    TARGET_VILLAIN,
    TARGET_YOU,
    TRAIT_BLACK_ORDER,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import armiesOfTitan from '../../../mc-data/seed/catalog/sets/armies-of-titan.js';
import captainAmerica from '../../../mc-data/seed/catalog/heroes/captain-america.js';
import rhino from '../../../mc-data/seed/catalog/scenarios/rhino.js';
import {DefeatEffect} from '../../src/effects/defeat-effect.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

describe('Ejércitos de Titán modular encounter set', () => {
    const getCardEntry = name => armiesOfTitan.config.cards.find(({card}) =>
        card.params.name === name);

    const createGame = async (playerCount = 1) => {
        const match = new Match({
            name: 'armies-of-titan-test',
            mc: {mcSocket: {send() {}}},
        });
        match.persist = async () => {};
        match.refresh = async () => {};
        match.openDialog = async ({dialogType, data}) => {
            if ([DIALOG_DISCARD_RANDOM_HAND, DIALOG_USE_CARD].includes(dialogType) &&
                data.cards?.length) {
                return {selected: data.cards[0]};
            }

            return {};
        };
        match.openPublicDialog = async () => ({});
        const factory = new MatchFactory(match);
        const players = Array.from({length: playerCount}, (_, index) => {
            const player = match.createPlayer({
                name: `Player ${index + 1}`,
                userId: `armies-of-titan-player-${index + 1}`,
                initial: index === 0,
                superhero: factory.createSuperhero({
                    ...captainAmerica.config,
                    cards: [],
                    precon: [],
                    nemesis: [],
                    obligation: undefined,
                }),
            });
            player.initPlayer();
            player.superhero.selectedSide = 1;

            return player;
        });
        match.currentPlayer = players[0];
        match.scenario = await factory.createScenario({
            ...rhino.config,
            sets: [],
            defaultSets: [],
            cards: [],
        });
        await match.scenario.initScenario([], false);
        match.phase = 'villain';
        match.playing = true;

        return {factory, match, players, scenario: match.scenario};
    };

    const addMinion = async ({factory, player, scenario, cardConfig}) => {
        const minion = factory.cardsFactory.createGameCardFromConfig(
            cardConfig,
            {owner: scenario},
        );
        minion.controller = scenario;
        scenario.gameZone.addToGameZone(minion);
        if (player) {
            player.engage(minion);
            minion.engaged = player;
        }
        await minion.initTriggers();

        return minion;
    };

    test('registers every supplied card with its printed data and runnable abilities', async () => {
        const {sets} = await loadCatalog();
        const set = sets.find(({_id}) => _id === 'armies-of-titan');

        assert.ok(set);
        assert.equal(set._id, 'armies-of-titan');
        assert.equal(set.config.name, 'Ejércitos de Titán');
        assert.equal(set.config.standard, false);
        assert.deepEqual(set.config.cards.map(({count, card}) => [
            card.params.name,
            count,
            card.type,
            card.params.image,
            card.params.set,
        ]), [
            [
                'Infantería de la Orden Negra',
                2,
                CARD_TYPE_MINION,
                'sets/armies-of-titan/21089.png',
                'armies-of-titan',
            ],
            [
                'Batidor',
                2,
                CARD_TYPE_MINION,
                'sets/armies-of-titan/21090.png',
                'armies-of-titan',
            ],
            [
                'Nave de desembarco',
                2,
                CARD_TYPE_SIDE_SCHEME_SCENARIO,
                'sets/armies-of-titan/21091.png',
                'armies-of-titan',
            ],
        ]);
        for (const entry of set.config.cards) {
            assert.deepEqual(Object.keys(entry).sort(), ['card', 'count']);
            assert.deepEqual(entry, getCardEntry(entry.card.params.name));
        }

        const infantry = getCardEntry('Infantería de la Orden Negra').card;
        assert.deepEqual(infantry.params.traits, [TRAIT_BLACK_ORDER]);
        assert.deepEqual({
            attack: infantry.params.attack,
            scheme: infantry.params.scheme,
            hitPoints: infantry.params.hitPoints,
            boost: infantry.params.boost,
            keywords: infantry.params.keywords,
        }, {
            attack: 2,
            scheme: 1,
            hitPoints: 4,
            boost: 0,
            keywords: {[KEYWORD_GUARD]: true},
        });
        assert.equal(
            infantry.params.abilities[0].type,
            ABILITY_WHEN_DEFEATED
        );
        assert.deepEqual(infantry.params.abilities[0].params.effect, {
            type: EFFECT_TOUGH,
            params: {target: TARGET_VILLAIN},
        });
        assert.deepEqual(infantry.params.boostAbility, {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_TOUGH,
                    params: {target: TARGET_VILLAIN},
                },
            },
        });
        assert.notStrictEqual(
            infantry.params.abilities[0].params.effect,
            infantry.params.boostAbility.params.effect
        );
        assert.notStrictEqual(
            infantry.params.abilities[0].params.effect.params,
            infantry.params.boostAbility.params.effect.params
        );

        const scout = getCardEntry('Batidor').card;
        assert.deepEqual(scout.params.traits, [TRAIT_BLACK_ORDER]);
        assert.deepEqual({
            attack: scout.params.attack,
            scheme: scout.params.scheme,
            hitPoints: scout.params.hitPoints,
            boost: scout.params.boost,
        }, {
            attack: 1,
            scheme: 1,
            hitPoints: 2,
            boost: 0,
        });
        assert.equal(
            scout.params.abilities[0].type,
            ABILITY_WHEN_REVEALED
        );
        assert.deepEqual(scout.params.abilities[0].params.effect, {
            type: EFFECT_DISCARD_RANDOM,
            params: {count: 1, target: TARGET_YOU},
        });
        assert.deepEqual(scout.params.boostAbility, {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_DISCARD_RANDOM,
                    params: {count: 1, target: TARGET_YOU},
                },
            },
        });
        assert.notStrictEqual(
            scout.params.abilities[0].params.effect,
            scout.params.boostAbility.params.effect
        );
        assert.notStrictEqual(
            scout.params.abilities[0].params.effect.params,
            scout.params.boostAbility.params.effect.params
        );

        const ship = getCardEntry('Nave de desembarco').card;
        assert.deepEqual({
            boost: ship.params.boost,
            startingThreat: ship.params.startingThreat,
            icons: ship.params.icons,
        }, {
            boost: 2,
            startingThreat: [2, true],
            icons: {acceleration: 1},
        });
        const shipAbility = ship.params.abilities[0];
        assert.equal(shipAbility.type, ABILITY_WHEN_DEFEATED);
        const [discardUntil, engage] =
            shipAbility.params.effect.params.effects;
        assert.equal(shipAbility.params.effect.type, EFFECT_CHAINED);
        assert.deepEqual(discardUntil, {
            type: EFFECT_DISCARD_UNTIL,
            params: {
                target: TARGET_ENCOUNTER_DECK,
                condition: {isMinion: true},
            },
        });
        assert.deepEqual(engage, {
            type: EFFECT_ENGAGE,
            params: {
                cardSource: 'selectedCard',
                target: TARGET_YOU,
            },
        });

        const compileFactory = new MatchFactory({players: [], triggerCards: {}});
        for (const {card} of set.config.cards) {
            const gameCard = compileFactory.cardsFactory.createGameCardFromConfig(
                card,
                {owner: {}},
            );
            for (const ability of [
                ...gameCard.abilities,
                gameCard.boostAbility,
            ].filter(Boolean)) {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            }
        }
    });

    test('Infantería gives the Villain Tough when defeated and as a boost ability', async () => {
        const {factory, match, players, scenario} = await createGame();
        const [player] = players;
        const infantryConfig = getCardEntry(
            'Infantería de la Orden Negra'
        ).card;
        const infantry = await addMinion({
            factory,
            player,
            scenario,
            cardConfig: infantryConfig,
        });
        const defeat = new DefeatEffect({
            match,
            selectedTarget: infantry,
            target: TARGET_THIS,
        });

        await defeat.runEffect({match, player});

        assert.equal(infantry.isInPlay, false);
        assert.equal(match.villain.isTough, true);

        const secondGame = await createGame();
        const boostInfantry = secondGame.factory.cardsFactory
            .createGameCardFromConfig(infantryConfig, {
                owner: secondGame.scenario,
            });
        await boostInfantry.boostAbility.resolveAbility({
            match: secondGame.match,
            player: secondGame.players[0],
        });

        assert.equal(secondGame.match.villain.isTough, true);
    });

    test('Batidor discards one card at random when revealed and as a boost ability', async () => {
        for (const abilityName of ['abilities', 'boostAbility']) {
            const {factory, match, players, scenario} = await createGame();
            const [player] = players;
            const scout = factory.cardsFactory.createGameCardFromConfig(
                getCardEntry('Batidor').card,
                {owner: scenario},
            );
            const handCard = factory.cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_EVENT,
                params: {
                    name: 'Carta de prueba',
                    cost: 0,
                },
            }, {owner: player});
            const deckCard = factory.cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_EVENT,
                params: {name: 'Carta del mazo', cost: 0},
            }, {owner: player});
            player.hand.addCard(handCard);
            player.deck.cards = [deckCard];

            const ability = abilityName === 'boostAbility' ?
                scout.boostAbility :
                scout.abilities[0];
            await ability.resolveAbility({match, player});

            assert.deepEqual(player.hand.cards, []);
            assert.ok(player.deck.discardPile.includes(handCard));
        }
    });

    test('Nave de desembarco puts the first discarded Minion into play engaged with the player who defeated it', async () => {
        const {factory, match, players, scenario} = await createGame(2);
        const player = players[1];
        const ship = factory.cardsFactory.createGameCardFromConfig(
            getCardEntry('Nave de desembarco').card,
            {owner: scenario},
        );
        await new PutPlayEffect({
            card: ship,
            controller: scenario,
            match,
        }).runEffect({match, player: players[0]});
        assert.equal(ship.threat, 4);
        assert.equal(match.accelerationIcons, 1);

        const nonMinion = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_TREACHERY,
            params: {name: 'Perfidia de prueba', boost: 0},
        }, {owner: scenario});
        const minion = factory.cardsFactory.createGameCardFromConfig(
            getCardEntry('Infantería de la Orden Negra').card,
            {owner: scenario},
        );
        const remainingCard = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_TREACHERY,
            params: {name: 'Carta restante', boost: 0},
        }, {owner: scenario});
        scenario.deck.cards = [nonMinion, minion, remainingCard];

        await new DefeatEffect({
            match,
            selectedTarget: ship,
            target: TARGET_THIS,
        }).runEffect({match, player});

        assert.equal(ship.isInPlay, false);
        assert.equal(scenario.deck.discardPile.includes(nonMinion), true);
        assert.equal(scenario.deck.discardPile.includes(minion), false);
        assert.equal(scenario.deck.cards.includes(minion), false);
        assert.deepEqual(scenario.deck.cards, [remainingCard]);
        assert.equal(minion.isInPlay, true);
        assert.equal(minion.controller, scenario);
        assert.equal(minion.engaged, player);
        assert.ok(player.minions.includes(minion));
        assert.equal(players[0].minions.includes(minion), false);
    });
});
