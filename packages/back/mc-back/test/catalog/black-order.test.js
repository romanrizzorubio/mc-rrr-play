import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_WHEN_REVEALED,
    CARD_TYPE_ALLY,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    DIALOG_DEFENSE,
    DIALOG_SELECT_CARD,
    DIALOG_USE_CARD,
    EFFECT_ACTIVATE,
    EFFECT_CANNOT_TARGET,
    EFFECT_CATEGORY_THREAT_REMOVAL,
    EFFECT_ENGAGE,
    EFFECT_FOR_EACH,
    EFFECT_MODIFY_ATTACK,
    EFFECT_SEARCH_CARDS,
    EFFECT_SHUFFLE_DECK,
    EFFECT_STUN,
    PLACE_ENCOUNTER_DECK_CARDS,
    PLACE_ENCOUNTER_DISCARD,
    TARGET_ALL_ENGAGED_MINIONS,
    TARGET_ALL_PLAYERS,
    TARGET_ATTACKED,
    TARGET_EFFECT,
    TARGET_ENCOUNTER_DECK,
    TARGET_MAIN_SCHEME,
    TARGET_SIDE_SCHEME,
    TARGET_YOU,
    TRAIT_BLACK_ORDER,
    TRAIT_ELITE,
    TRIGGER_THIS_ATTACK,
} from 'mc-shared';
import captainAmerica from '../../../mc-data/seed/catalog/heroes/captain-america.js';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import blackOrder from '../../../mc-data/seed/catalog/sets/black-order.js';
import rhino from '../../../mc-data/seed/catalog/scenarios/rhino.js';
import {MoveThreatEffect} from '../../src/effects/move-threat-effect.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';
import {RemoveThreatEffect} from '../../src/effects/remove-threat-effect.js';
import {EnemyAttackEffect} from '../../src/effects/enemy-attack-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

describe('Orden Negra modular encounter set', () => {
    const getCardEntry = name => blackOrder.config.cards.find(({card}) =>
        card.params.name === name);

    const createGame = async ({playerSides = [1]} = {}) => {
        const match = new Match({
            name: 'black-order-test',
            mc: {mcSocket: {send() {}}},
        });
        match.persist = async () => {};
        match.refresh = async () => {};
        match.openDialog = async () => ({});
        match.openPublicDialog = async () => ({});
        const factory = new MatchFactory(match);
        const players = playerSides.map((side, index) => {
            const player = match.createPlayer({
                name: `Player ${index + 1}`,
                userId: `black-order-player-${index + 1}`,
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
            player.superhero.selectedSide = side;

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

    const addSideScheme = async ({factory, scenario}) => {
        const scheme = factory.cardsFactory.createGameCardFromConfig(
            getCardEntry('La Orden Negra').card,
            {owner: scenario},
        );
        scheme.controller = scenario;
        scheme.threat = 2;
        scenario.gameZone.addToGameZone(scheme);
        await scheme.initTriggers();

        return scheme;
    };

    test('registers all supplied cards, printed data, and runnable abilities', async () => {
        const {sets} = await loadCatalog();
        const set = sets.find(({_id}) => _id === 'black-order');

        assert.ok(set);
        assert.equal(set.config.name, 'Orden Negra');
        assert.equal(set.config.standard, false);
        assert.deepEqual(set.config.cards.map(({card}) => card.params.name), [
            'Enano Negro',
            'Supergiganta',
            'La Orden Negra',
            'Tenemos sangre de sobra',
        ]);
        assert.deepEqual(set.config.cards, blackOrder.config.cards);

        const entries = new Map(set.config.cards.map(entry => [
            entry.card.params.name,
            entry,
        ]));
        for (const [name, image] of [
            ['Enano Negro', 'sets/black-order/21085.png'],
            ['Supergiganta', 'sets/black-order/21086.png'],
            ['La Orden Negra', 'sets/black-order/21087.png'],
            ['Tenemos sangre de sobra', 'sets/black-order/21088.png'],
        ]) {
            const entry = entries.get(name);
            assert.equal(entry.count, 1);
            assert.equal(entry.card.params.set, 'black-order');
            assert.equal(entry.card.params.image, image);
        }

        const blackDwarf = entries.get('Enano Negro').card;
        assert.equal(blackDwarf.type, CARD_TYPE_MINION);
        assert.equal(blackDwarf.params.unique, true);
        assert.deepEqual(blackDwarf.params.traits, [TRAIT_BLACK_ORDER, TRAIT_ELITE]);
        assert.deepEqual([
            blackDwarf.params.attack,
            blackDwarf.params.scheme,
            blackDwarf.params.hitPoints,
            blackDwarf.params.boost,
        ], [3, 1, 6, 3]);
        assert.equal(blackDwarf.params.abilities[0].type, ABILITY_CONSTANT);
        assert.equal(blackDwarf.params.abilities[0].params.trigger, TRIGGER_THIS_ATTACK);
        assert.equal(blackDwarf.params.abilities[0].params.effect.type, EFFECT_MODIFY_ATTACK);
        assert.equal(blackDwarf.params.abilities[0].params.effect.params.target, TARGET_EFFECT);
        assert.deepEqual(
            blackDwarf.params.abilities[0].params.effect.params.modify.keywords,
            {overkill: true},
        );

        const supergiant = entries.get('Supergiganta').card;
        assert.equal(supergiant.type, CARD_TYPE_MINION);
        assert.equal(supergiant.params.unique, true);
        assert.deepEqual(supergiant.params.traits, [TRAIT_BLACK_ORDER, TRAIT_ELITE]);
        assert.deepEqual([
            supergiant.params.attack,
            supergiant.params.scheme,
            supergiant.params.hitPoints,
            supergiant.params.boost,
        ], [2, 2, 5, 2]);
        assert.deepEqual(supergiant.params.keywords, {quickStrike: true});
        const supergiantResponse = supergiant.params.abilities[0];
        assert.equal(supergiantResponse.type, ABILITY_FORCED_RESPONSE);
        assert.equal(supergiantResponse.params.trigger, TRIGGER_THIS_ATTACK);
        assert.deepEqual(supergiantResponse.params.condition, {
            'effect.takenDamage': '>0',
        });
        assert.equal(supergiantResponse.params.effect.type, EFFECT_STUN);
        assert.equal(supergiantResponse.params.effect.params.target, TARGET_ATTACKED);

        const scheme = entries.get('La Orden Negra').card;
        assert.equal(scheme.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.deepEqual(scheme.params.startingThreat, [2, true]);
        assert.deepEqual(scheme.params.icons, {hazard: 1});
        assert.equal(scheme.params.boost, 2);
        const validation = scheme.params.abilities[0];
        assert.equal(validation.type, ABILITY_CONSTANT);
        assert.equal(validation.params.validation.type, EFFECT_CANNOT_TARGET);
        assert.deepEqual(
            validation.params.validation.params.effectCategories,
            [EFFECT_CATEGORY_THREAT_REMOVAL],
        );

        const treachery = entries.get('Tenemos sangre de sobra').card;
        assert.equal(treachery.type, CARD_TYPE_TREACHERY);
        assert.equal(treachery.params.boost, 1);
        assert.equal(treachery.params.abilities[0].type, ABILITY_WHEN_REVEALED);
        const [activatePlayers, searchPlayers, shuffleDeck] =
            treachery.params.abilities[0].params.effect.params.effects;
        assert.equal(activatePlayers.type, EFFECT_FOR_EACH);
        assert.equal(activatePlayers.params.target, TARGET_ALL_PLAYERS);
        assert.equal(activatePlayers.params.effect.type, EFFECT_FOR_EACH);
        assert.equal(
            activatePlayers.params.effect.params.target,
            TARGET_ALL_ENGAGED_MINIONS,
        );
        assert.equal(
            activatePlayers.params.effect.params.effect.type,
            EFFECT_ACTIVATE,
        );
        assert.equal(
            activatePlayers.params.effect.params.effect.params.target,
            TARGET_ALL_ENGAGED_MINIONS,
        );
        assert.equal(searchPlayers.type, EFFECT_FOR_EACH);
        assert.equal(searchPlayers.params.target, TARGET_ALL_PLAYERS);
        assert.deepEqual(searchPlayers.params.condition, {'minions.length': 0});
        const [search, engage] = searchPlayers.params.effect.params.effects;
        assert.equal(search.type, EFFECT_SEARCH_CARDS);
        assert.deepEqual(search.params.locations, [
            PLACE_ENCOUNTER_DECK_CARDS,
            PLACE_ENCOUNTER_DISCARD,
        ]);
        assert.deepEqual(search.params.filter, {
            type: CARD_TYPE_MINION,
            traits: TRAIT_BLACK_ORDER,
        });
        assert.equal(engage.type, EFFECT_ENGAGE);
        assert.equal(engage.params.target, TARGET_YOU);
        assert.equal(shuffleDeck.type, EFFECT_SHUFFLE_DECK);
        assert.equal(shuffleDeck.params.target, TARGET_ENCOUNTER_DECK);

        const factory = new MatchFactory({players: [], triggerCards: {}});
        for (const {card} of set.config.cards) {
            const gameCard = factory.cardsFactory.createGameCardFromConfig(
                card,
                {owner: {}},
            );
            for (const ability of gameCard.abilities) {
                if (ability.effect) {
                    assert.equal(Array.isArray(ability.effect), false);
                    assert.equal(typeof ability.effect.canRun, 'function');
                }
                if (ability.validation) {
                    assert.equal(typeof ability.validation.canRun, 'function');
                }
            }
        }
    });

    test('Enano Negro gains Overkill during an actual attack', async () => {
        const {factory, match, players, scenario} = await createGame();
        const [player] = players;
        const blackDwarf = await addMinion({
            factory,
            player,
            scenario,
            cardConfig: getCardEntry('Enano Negro').card,
        });
        const ally = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Aliado defensor',
                attack: 1,
                thwart: 1,
                hitPoints: 1,
            },
        }, {owner: player});
        await new PutPlayEffect({
            card: ally,
            match,
            selectedTarget: player,
        }).runEffect({player});

        const attack = new EnemyAttackEffect({
            match,
            enemy: blackDwarf,
            selectedTarget: player,
            giveBoost: false,
        });
        match.openDialog = async ({dialogType}) =>
            dialogType === DIALOG_DEFENSE ?
                {defender: {id: ally.id}} :
                {};
        await attack.runEffect({player});

        assert.equal(attack.overkill, true);
        assert.equal(ally.isInPlay, false);
        assert.equal(player.superhero.damage, 2);
    });

    test('Supergiganta stuns the character damaged by her actual attack', async () => {
        const {factory, match, players, scenario} = await createGame();
        const [player] = players;
        const supergiant = await addMinion({
            factory,
            player,
            scenario,
            cardConfig: getCardEntry('Supergiganta').card,
        });
        const attack = new EnemyAttackEffect({
            match,
            enemy: supergiant,
            selectedTarget: player,
            giveBoost: false,
        });
        match.openDialog = async ({dialogType, data}) =>
            dialogType === DIALOG_USE_CARD ?
                {selected: data.cards[0]} :
                {};

        await attack.runEffect({player});

        assert.equal(player.superhero.damage, 2);
        assert.equal(player.superhero.isStunned, true);
    });

    test('La Orden Negra only blocks removing its threat while a matching minion is in play', async () => {
        const {factory, match, players, scenario} = await createGame();
        const [player] = players;
        const scheme = await addSideScheme({factory, scenario});
        const otherMinion = await addMinion({
            factory,
            scenario,
            cardConfig: {
                type: CARD_TYPE_MINION,
                params: {
                    name: 'Otro esbirro',
                    attack: 1,
                    scheme: 1,
                    hitPoints: 3,
                    boost: 0,
                },
            },
        });
        const removeThreat = new RemoveThreatEffect({
            match,
            target: TARGET_SIDE_SCHEME,
            threat: 1,
        });

        assert.equal(otherMinion.isInPlay, true);
        assert.equal(await removeThreat.canRun({player}), true);
        await removeThreat.runEffect({player});
        assert.equal(scheme.threat, 1);

        const blackDwarf = await addMinion({
            factory,
            scenario,
            cardConfig: getCardEntry('Enano Negro').card,
        });
        scheme.threat = 2;
        const blockedRemoval = new RemoveThreatEffect({
            match,
            target: TARGET_SIDE_SCHEME,
            threat: 1,
        });
        assert.equal(blackDwarf.isInPlay, true);
        assert.equal(await blockedRemoval.canRun({player}), false);

        match.mainScheme.threat = 2;
        const moveThreatToScheme = new MoveThreatEffect({
            match,
            fromTarget: TARGET_MAIN_SCHEME,
            target: TARGET_SIDE_SCHEME,
            threat: 1,
        });
        assert.equal(await moveThreatToScheme.canRun({player}), true);
        await moveThreatToScheme.runEffect({player});
        assert.equal(scheme.threat, 3);
    });

    test('Tenemos sangre de sobra activates engaged minions and searches for unengaged players', async () => {
        const {factory, match, players, scenario} = await createGame({
            playerSides: [0, 1],
        });
        const [alterEgoPlayer, heroPlayer] = players;
        const genericMinion = await addMinion({
            factory,
            player: alterEgoPlayer,
            scenario,
            cardConfig: {
                type: CARD_TYPE_MINION,
                params: {
                    name: 'Esbirro de prueba',
                    attack: 1,
                    scheme: 1,
                    hitPoints: 3,
                    boost: 0,
                },
            },
        });
        const searchedMinion = factory.cardsFactory.createGameCardFromConfig(
            getCardEntry('Enano Negro').card,
            {owner: scenario},
        );
        const remainingEncounterCard = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_TREACHERY,
            params: {name: 'Carta restante', boost: 0},
        }, {owner: scenario});
        scenario.deck.cards = [searchedMinion, remainingEncounterCard];
        let shuffleCount = 0;
        const shuffle = scenario.deck.shuffle.bind(scenario.deck);
        scenario.deck.shuffle = async function() {
            shuffleCount++;
            return shuffle();
        };
        match.openDialog = async ({dialogType, data}) => {
            if (dialogType === DIALOG_SELECT_CARD) {
                return {selected: data.cards.slice(0, 1)};
            }

            return {};
        };

        const treachery = factory.cardsFactory.createGameCardFromConfig(
            getCardEntry('Tenemos sangre de sobra').card,
            {owner: scenario},
        );
        const [whenRevealed] = treachery.abilities;
        const threatBefore = match.mainScheme.threat;
        await whenRevealed.resolveAbility({player: alterEgoPlayer});

        const activationEffect = whenRevealed.effect.effects[0];
        assert.equal(activationEffect.results[0].results[0].resolved, true);
        assert.equal(match.mainScheme.threat, threatBefore + 1);
        assert.equal(alterEgoPlayer.minions.includes(genericMinion), true);
        assert.equal(heroPlayer.minions.includes(searchedMinion), true);
        assert.equal(searchedMinion.engaged, heroPlayer);
        assert.equal(scenario.deck.cards.includes(searchedMinion), false);
        assert.ok(shuffleCount > 0);
    });

    test('the treachery shuffles the encounter deck even when nobody searches', async () => {
        const {factory, match, scenario} = await createGame({
            playerSides: [0],
        });
        const player = match.players[0];
        await addMinion({
            factory,
            player,
            scenario,
            cardConfig: {
                type: CARD_TYPE_MINION,
                params: {
                    name: 'Esbirro ocupado',
                    attack: 1,
                    scheme: 1,
                    hitPoints: 3,
                    boost: 0,
                },
            },
        });
        scenario.deck.cards = [factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_TREACHERY,
            params: {name: 'Carta restante', boost: 0},
        }, {owner: scenario})];
        let shuffleCount = 0;
        const shuffle = scenario.deck.shuffle.bind(scenario.deck);
        scenario.deck.shuffle = async function() {
            shuffleCount++;
            return shuffle();
        };
        const treachery = factory.cardsFactory.createGameCardFromConfig(
            getCardEntry('Tenemos sangre de sobra').card,
            {owner: scenario},
        );

        await treachery.abilities[0].resolveAbility({player});

        assert.ok(shuffleCount > 0);
    });
});
