import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_BOOST,
    ABILITY_WHEN_REVEALED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    ABILITY_OPTION,
    CARD_TYPE_SUPPORT,
    CARD_TYPE_TREACHERY,
    CHARACTER_VILLAIN,
    DIALOG_LIST,
    DIALOG_SELECT_TARGET,
    DIALOG_USE_CARD,
    EFFECT_CHAINED,
    EFFECT_CHOOSE_ABILITY,
    EFFECT_CONFUSE,
    EFFECT_DEFEAT,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF,
    EFFECT_ENEMY_ATTACK,
    EFFECT_ENEMY_SCHEME,
    EFFECT_EXHAUST,
    EFFECT_FOR_EACH,
    EFFECT_REMOVE_THREAT,
    EFFECT_STUN,
    EFFECT_TOUGH,
    MATCH_END_REASON_MAIN_SCHEME_COMPLETED,
    PRIORITY_FORCED_INTERRUPT,
    TARGET_MAIN_SCHEME,
    TARGET_SOURCE,
    TARGET_VILLAIN,
    TARGET_YOU,
    TARGET_YOUR_SUPERHERO,
    TRIGGER_VILLAIN_PHASE_START,
} from 'mc-shared';
import blackPanther from '../../../mc-data/seed/catalog/heroes/blackpanther.js';
import captainAmerica from '../../../mc-data/seed/catalog/heroes/captain-america.js';
import escapeTheMuseum from '../../../mc-data/seed/catalog/scenarios/escape-the-museum.js';
import galacticArtifacts from '../../../mc-data/seed/catalog/sets/galactic-artifacts.js';
import menagerieMedley from '../../../mc-data/seed/catalog/sets/menagerie-medley.js';
import shipCommand from '../../../mc-data/seed/catalog/sets/ship-command.js';
import standard from '../../../mc-data/seed/catalog/sets/standard.js';
import {DefeatEffect} from '../../src/effects/defeat-effect.js';
import {RemoveThreatEffect} from '../../src/effects/remove-threat-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';
import {PlayerZone} from '../../src/model/match/player-zone.js';

const SET = 'escape-the-museum';
const SHIP_COMMAND_SET = 'ship-command';

const createEscapeTheMuseumMatch = async ({includeSecondPlayer = false} = {}) => {
    const setConfigs = new Map([
        ['standard', standard],
        ['galactic-artifacts', galacticArtifacts],
        ['ship-command', shipCommand],
        ['menagerie-medley', menagerieMedley],
    ].map(([id, record]) => [id, structuredClone(record.config)]));
    const match = new Match({
        mc: {
            mcSocket: {send() {}},
            data: {
                async getSetConfig(id) {
                    return setConfigs.get(id);
                },
            },
        },
        name: 'escape-the-museum-test',
    });
    match.openDialog = async ({dialogType, data}) => {
        if (dialogType === DIALOG_USE_CARD) {
            return {selected: data.cards[0]};
        }
        if (dialogType === DIALOG_LIST) {
            return {selected: {id: 0}};
        }

        return {};
    };
    match.persist = async () => {};
    match.refresh = async () => {};

    const factory = new MatchFactory(match);
    const createPlayer = (heroConfig, name, initial) => {
        const superhero = factory.createSuperhero({
            ...structuredClone(heroConfig),
            cards: [],
            precon: [],
            nemesis: [],
            obligation: undefined,
        });
        superhero.selectedSide = 1;
        const player = match.createPlayer({name, superhero, initial});
        player.initPlayer();
        player.gameZone = new PlayerZone({owner: player});

        return player;
    };
    const players = [
        createPlayer(blackPanther.config, 'Jugador', true),
        ...(includeSecondPlayer ?
            [createPlayer(captainAmerica.config, 'Otro jugador', false)] :
            []),
    ];
    const [player] = players;
    match.currentPlayer = player;
    match.currentTurnPlayer = player;

    const scenario = await factory.createScenario(
        structuredClone(escapeTheMuseum.config)
    );
    match.addScenario(scenario);
    await scenario.initScenario(match.createObligations(), false);
    await match.resolveSetupDecks();

    return {match, player, players, scenario};
};

const removeThreat = async (match, player, scheme, threat) => {
    const effect = new RemoveThreatEffect({
        match,
        selectedTarget: scheme.currentSide,
        target: TARGET_MAIN_SCHEME,
        threat,
    });

    await effect.runEffect({match, player});

    return effect;
};

describe('Escape the Museum scenario', () => {
    test('defines normal and expert Villains, scheme stages, and a two-sided environment', () => {
        assert.equal(escapeTheMuseum._id, SET);
        assert.equal(escapeTheMuseum.config.villains.length, 1);
        assert.equal(escapeTheMuseum.config.expertVillains.length, 1);
        assert.deepEqual(
            escapeTheMuseum.config.villains[0].params.sides
                .map(side => side.params.image),
            [
                `scenarios/${SET}/16080a.png`,
                `scenarios/${SET}/16080b.png`,
            ]
        );
        assert.deepEqual(
            escapeTheMuseum.config.villains[0].params.sides
                .map(side => side.params.hitPoints),
            [[8, true], Infinity]
        );
        assert.deepEqual(
            escapeTheMuseum.config.expertVillains[0].params.sides
                .map(side => side.params.image),
            [
                `scenarios/${SET}/16081a.png`,
                `scenarios/${SET}/16081b.png`,
            ]
        );
        assert.deepEqual(
            escapeTheMuseum.config.expertVillains[0].params.sides
                .map(side => side.params.hitPoints),
            [[10, true], Infinity]
        );
        assert.equal(
            escapeTheMuseum.config.villains[0].params.sides[1]
                .params.hitPoints,
            Infinity
        );
        assert.deepEqual(
            escapeTheMuseum.config.mainSchemes.map(([side]) =>
                side.params.stage),
            [1, 2, 3]
        );
        assert.deepEqual(
            escapeTheMuseum.config.mainSchemes.map(([, side]) => [
                side.params.startingThreat,
                side.params.acceleration,
                side.params.value,
            ]),
            [
                [[7, true], [1, true], [11, true]],
                [[11, true], [1, true], [15, true]],
                [[8, true], [1, true], [12, true]],
            ]
        );
        assert.ok(escapeTheMuseum.config.mainSchemes.every(([, side]) =>
            side.params.final));

        const environment = escapeTheMuseum.config.setAsideCards[0].card;
        assert.equal(environment.params.sameCard, true);
        assert.deepEqual(
            environment.params.sides.map(side => side.params.unique),
            [true, true]
        );
        assert.deepEqual(
            environment.params.sides.map(side => side.params.image),
            [
                `scenarios/${SET}/16085a.png`,
                `scenarios/${SET}/16085b.png`,
            ]
        );
        const options = environment.params.sides[1].params.abilities[0]
            .params.effect.params.options;
        assert.equal(
            environment.params.sides[1].params.abilities[0]
                .params.effect.type,
            EFFECT_CHOOSE_ABILITY
        );
        assert.deepEqual(
            options.map(option => option.type),
            [ABILITY_OPTION, ABILITY_OPTION]
        );
        assert.ok(options[0].params.arrow);
        assert.equal(options[1].params.arrow, undefined);
        assert.ok(options.every(option =>
            option.params.effect.type === EFFECT_FOR_EACH));

        const defeatAbility = escapeTheMuseum.config.villains[0]
            .params.sides[0].params.abilities.find(ability =>
                ability.params.effect?.params?.effects?.some(effect =>
                    effect.type === EFFECT_REMOVE_THREAT));
        assert.deepEqual(
            defeatAbility.params.effect.params.effects[1].params.threat,
            [3, true]
        );

        assert.deepEqual(escapeTheMuseum.config.setAsideSets, [SHIP_COMMAND_SET]);
        assert.ok(!escapeTheMuseum.config.sets.includes(SET));
    });

    test('adds three ordered copies of ¡Ya sois míos! with its printed effects and boost', async () => {
        const [entry] = escapeTheMuseum.config.cards;
        const {card, count} = entry;
        const [alterEgoAbility, heroAbility] = card.params.abilities;
        const imageCodes = escapeTheMuseum.config.cards.map(({card: config}) =>
            Number(config.params.image.match(/(\d+)\.png$/)[1])
        );

        assert.equal(count, 3);
        assert.equal(card.type, CARD_TYPE_TREACHERY);
        assert.equal(card.params.name, '¡Ya sois míos!');
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, `scenarios/${SET}/16086.png`);
        assert.equal(card.params.boost, 1);
        assert.deepEqual(imageCodes, [...imageCodes].sort((a, b) => a - b));

        assert.equal(alterEgoAbility.type, ABILITY_WHEN_REVEALED_ALTEREGO);
        assert.equal(alterEgoAbility.params.effect.type, EFFECT_CHAINED);
        assert.deepEqual(
            alterEgoAbility.params.effect.params.effects.map(({type}) => type),
            [EFFECT_EXHAUST, EFFECT_ENEMY_SCHEME]
        );
        assert.equal(
            alterEgoAbility.params.effect.params.effects[0].params.target,
            TARGET_YOUR_SUPERHERO
        );
        assert.equal(
            alterEgoAbility.params.effect.params.effects[1].params.enemyType,
            CHARACTER_VILLAIN
        );
        assert.equal(
            alterEgoAbility.params.effect.params.effects[1].params.target,
            TARGET_MAIN_SCHEME
        );

        assert.equal(heroAbility.type, ABILITY_WHEN_REVEALED_HERO);
        assert.equal(heroAbility.params.effect.type, EFFECT_CHAINED);
        assert.deepEqual(
            heroAbility.params.effect.params.effects.map(({type}) => type),
            [EFFECT_STUN, EFFECT_ENEMY_ATTACK]
        );
        assert.equal(
            heroAbility.params.effect.params.effects[0].params.target,
            TARGET_YOU
        );
        assert.equal(
            heroAbility.params.effect.params.effects[1].params.enemyType,
            CHARACTER_VILLAIN
        );
        assert.equal(
            heroAbility.params.effect.params.effects[1].params.target,
            TARGET_YOU
        );

        assert.equal(card.params.boostAbility.type, ABILITY_BOOST);
        assert.equal(
            card.params.boostAbility.params.effect.type,
            EFFECT_TOUGH
        );
        assert.equal(
            card.params.boostAbility.params.effect.params.target,
            TARGET_VILLAIN
        );

        const {scenario} = await createEscapeTheMuseumMatch();
        const copies = scenario.deck.cards.filter(gameCard =>
            gameCard.name === card.params.name
        );
        assert.equal(copies.length, count);
        assert.ok(copies.every(gameCard =>
            gameCard.isTreachery &&
            gameCard.set === SET &&
            gameCard.boost === 1 &&
            gameCard.card.image === card.params.image
        ));
    });

    test('adds Geometría imposible with Incite and its When Revealed effect', async () => {
        const entry = escapeTheMuseum.config.cards.find(({card}) =>
            card.params.image.endsWith('/16087.png')
        );
        const {card, count} = entry;
        const ability = card.params.abilities[0];
        const effect = ability.params.effect;
        const imageCodes = escapeTheMuseum.config.cards.map(({card: config}) =>
            Number(config.params.image.match(/(\d+)\.png$/)[1])
        );

        assert.equal(count, 3);
        assert.equal(card.params.name, 'Geometría imposible');
        assert.equal(card.type, CARD_TYPE_TREACHERY);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, `scenarios/${SET}/16087.png`);
        assert.equal(card.params.boost, 1);
        assert.deepEqual(card.params.keywords, {incite: 1});
        assert.deepEqual(imageCodes, [...imageCodes].sort((a, b) => a - b));

        assert.equal(ability.type, ABILITY_WHEN_REVEALED);
        assert.equal(effect.type, EFFECT_DO_IF);
        assert.deepEqual(effect.params.condition, {'player.isConfused': true});
        assert.equal(effect.params.effect.type, EFFECT_DISCARD_GAME);
        assert.equal(effect.params.effect.params.target, TARGET_SOURCE);
        assert.equal(
            effect.params.effect.params.source,
            'player.gameZone.cards'
        );
        assert.equal(effect.params.effect.params.selectCount, 1);
        assert.equal(effect.params.effectNot.type, EFFECT_CONFUSE);
        assert.equal(effect.params.effectNot.params.target, TARGET_YOU);

        const {scenario} = await createEscapeTheMuseumMatch();
        const copies = scenario.deck.cards.filter(gameCard =>
            gameCard.name === card.params.name
        );
        assert.equal(copies.length, count);
        assert.ok(copies.every(gameCard =>
            gameCard.isTreachery &&
            gameCard.set === SET &&
            gameCard.boost === 1 &&
            gameCard.incite === 1 &&
            gameCard.card.image === card.params.image
        ));
    });

    test('Geometría imposible confuses an unconfused player and Incites 1 threat', async () => {
        const {match, player, scenario} = await createEscapeTheMuseumMatch();
        const cardName = escapeTheMuseum.config.cards.find(({card}) =>
            card.params.image.endsWith('/16087.png')
        ).card.params.name;
        const card = scenario.deck.cards.find(gameCard =>
            gameCard.name === cardName
        );
        const scheme = scenario.gameZone.currentScheme.currentSide;
        scheme.threat = 0;

        await new RevealEncounterEffect({
            match,
            selectedTarget: card,
        }).runEffect({match, player});

        assert.equal(player.superhero.isConfused, true);
        assert.equal(scheme.threat, 1);
    });

    test('Geometría imposible discards one controlled card if the player was already confused', async () => {
        const {match, player, scenario} = await createEscapeTheMuseumMatch();
        const cardName = escapeTheMuseum.config.cards.find(({card}) =>
            card.params.image.endsWith('/16087.png')
        ).card.params.name;
        const card = scenario.deck.cards.find(gameCard =>
            gameCard.name === cardName
        );
        const factory = new MatchFactory(match);
        const controlledCards = [
            'Apoyo de prueba 1',
            'Apoyo de prueba 2',
        ].map(name => {
            const controlledCard =
                factory.cardsFactory.createGameCardFromConfig({
                    type: CARD_TYPE_SUPPORT,
                    params: {name, set: 'test'},
                }, {owner: player});
            controlledCard.controller = player;
            player.gameZone.addToGameZone(controlledCard);

            return controlledCard;
        });
        const scheme = scenario.gameZone.currentScheme.currentSide;
        scheme.threat = 0;
        player.superhero.selectedSide = 0;
        player.superhero.confused = 1;
        const openDialog = match.openDialog;
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_SELECT_TARGET) {
                assert.equal(dialog.data.count, 1);
                return {selected: [{id: controlledCards[0].id}]};
            }

            return openDialog(dialog);
        };

        await new RevealEncounterEffect({
            match,
            selectedTarget: card,
        }).runEffect({match, player});

        assert.equal(player.superhero.isConfused, true);
        assert.equal(scheme.threat, 1);
        assert.ok(
            player.deck.discardPile.includes(controlledCards[0]) ||
            player.deck.cards.includes(controlledCards[0])
        );
        assert.ok(!player.gameZone.cards.includes(controlledCards[0]));
        assert.ok(player.gameZone.cards.includes(controlledCards[1]));
    });

    test('resolves ¡Ya sois míos! for the revealed identity and gives The Collector Tough as a boost', async () => {
        const {match, player, scenario} = await createEscapeTheMuseumMatch();
        const name = escapeTheMuseum.config.cards[0].card.params.name;
        const copies = scenario.deck.cards.filter(card => card.name === name);
        const [alterEgoCard, heroCard, boostCard] = copies;
        const villain = match.villain;

        assert.equal(copies.length, 3);
        assert.equal(villain.isTough, false);
        await boostCard.boostAbility.resolveAbility({
            match,
            player,
            card: boostCard,
        });
        assert.equal(villain.isTough, true);

        player.superhero.selectedSide = 0;
        const scheme = scenario.gameZone.currentScheme.currentSide;
        scheme.threat = 0;
        const threatBefore = scheme.threat;
        await new RevealEncounterEffect({
            match,
            selectedTarget: alterEgoCard,
        }).runEffect({match, player});

        assert.equal(player.superhero.currentSide.isAlterEgo, true);
        assert.equal(player.superhero.exhausted, true);
        assert.ok(scheme.threat > threatBefore);

        player.superhero.selectedSide = 1;
        const damageBefore = player.superhero.damage;
        await new RevealEncounterEffect({
            match,
            selectedTarget: heroCard,
        }).runEffect({match, player});

        assert.equal(player.superhero.currentSide.isHero, true);
        assert.equal(player.superhero.isStunned, true);
        assert.ok(player.superhero.damage > damageBefore);
    });

    test('sets aside Milano until stage 2, returns the ship set at stage 3, and resolves its actions', async () => {
        const {match, player, players, scenario} =
            await createEscapeTheMuseumMatch({includeSecondPlayer: true});
        const shipCardCount = shipCommand.config.cards.reduce(
            (total, {count}) => total + count,
            0
        );
        const asideShipCards = scenario.apart.filter(card =>
            card.set === SHIP_COMMAND_SET);

        assert.equal(asideShipCards.length, shipCardCount);
        assert.equal(
            scenario.deck.cards.some(card =>
                card.set === SHIP_COMMAND_SET),
            false
        );
        assert.equal(
            scenario.inPlayCards.some(card => card.name === 'Milano'),
            false
        );
        const library = scenario.inPlayCards.find(card =>
            card.name === 'Biblioteca laberíntica');
        assert.ok(library);

        const libraryAction = library.currentSide.abilities.find(ability =>
            ability.isAction);
        assert.equal(libraryAction.requiresConfirmation, true);
        assert.equal(libraryAction.toObj().requiresConfirmation, true);
        const startingThreat =
            scenario.gameZone.currentScheme.currentSide.threat;
        assert.equal(startingThreat, 14);
        await libraryAction.resolveAbility({match, player});
        assert.equal(
            scenario.gameZone.currentScheme.currentSide.threat,
            startingThreat - 5
        );

        const villain = match.villain;
        assert.equal(await villain.getAttackValue({player}), 2);
        assert.equal(await villain.getSchemeValue({player}), 2);

        let currentScheme = scenario.gameZone.currentScheme;
        currentScheme.currentSide.threat = 1;
        await removeThreat(match, player, currentScheme, 1);

        assert.equal(scenario.gameZone.currentScheme.currentSide.stage, 2);
        assert.equal(scenario.gameZone.currentScheme.currentSide.threat, 22);
        const milano = player.gameZone.inPlayCards.find(card =>
            card.name === 'Milano');
        assert.ok(milano);
        assert.equal(milano.controller, player);
        assert.equal(await villain.getAttackValue({player}), 3);
        assert.equal(await villain.getSchemeValue({player}), 3);

        let shuffleCount = 0;
        const shuffle = scenario.deck.shuffle.bind(scenario.deck);
        scenario.deck.shuffle = async () => {
            shuffleCount++;
            return shuffle();
        };
        currentScheme = scenario.gameZone.currentScheme;
        currentScheme.currentSide.threat = 1;
        await removeThreat(match, player, currentScheme, 1);

        assert.equal(scenario.gameZone.currentScheme.currentSide.stage, 3);
        assert.equal(library.name, 'Nave museo');
        assert.equal(shuffleCount, 1);
        assert.equal(
            scenario.deck.cards.filter(card =>
                card.set === SHIP_COMMAND_SET).length,
            shipCardCount - 1
        );
        assert.equal(
            scenario.apart.some(card => card.set === SHIP_COMMAND_SET),
            false
        );

        const museumChoice = library.currentSide.abilities.find(ability =>
            ability.trigger === TRIGGER_VILLAIN_PHASE_START);
        assert.ok(museumChoice);
        await library.initTriggers();
        const triggerParams = {match, player, card: library};
        const choiceDialogs = [];
        const openDialog = match.openDialog;
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_LIST) {
                choiceDialogs.push(dialog);
                let selectedOption = dialog.data.options[0];
                while (selectedOption.triggers?.length) {
                    selectedOption = selectedOption.triggers[0];
                }

                return {selected: {id: selectedOption.id}};
            }

            return openDialog(dialog);
        };
        const getOptionCount = options => options.reduce(
            (count, option) => count + (option.triggers ?
                getOptionCount(option.triggers) :
                1),
            0
        );

        const damageBeforeChoice = players.map(currentPlayer =>
            currentPlayer.superhero.damage);
        await match.trigger(
            PRIORITY_FORCED_INTERRUPT,
            [TRIGGER_VILLAIN_PHASE_START],
            triggerParams
        );
        assert.equal(getOptionCount(choiceDialogs[0].data.options), 2);
        assert.equal(milano.exhausted, true);
        assert.deepEqual(
            players.map(currentPlayer => currentPlayer.superhero.damage),
            damageBeforeChoice.map(damage => damage + 2)
        );

        const damageBeforeFallback = players.map(currentPlayer =>
            currentPlayer.superhero.damage);
        await match.trigger(
            PRIORITY_FORCED_INTERRUPT,
            [TRIGGER_VILLAIN_PHASE_START],
            triggerParams
        );
        assert.equal(choiceDialogs.length, 1);
        assert.deepEqual(
            players.map(currentPlayer => currentPlayer.superhero.damage),
            damageBeforeFallback.map(damage => damage + 3)
        );

        milano.exhausted = false;
        const finalScheme = scenario.gameZone.currentScheme;
        const firstPlayerAction = finalScheme.currentSide.abilities.find(
            ability => ability.isAction
        );
        await firstPlayerAction.resolveAbility({match, player});
        assert.equal(milano.exhausted, true);
        assert.equal(finalScheme.currentSide.threat, 13);

        finalScheme.currentSide.threat = 1;
        await removeThreat(match, player, finalScheme, 1);
        assert.ok(match.gameOverReason);
    });

    test('replaces Villain defeat, resets its life after the round, and loses when a scheme is completed', async () => {
        const {match, player, scenario} =
            await createEscapeTheMuseumMatch({includeSecondPlayer: true});
        const villain = match.villain;
        const scheme = scenario.gameZone.currentScheme;
        scheme.currentSide.threat = 10;
        await villain.initTriggers();

        const defeat = new DefeatEffect({
            effectType: EFFECT_DEFEAT,
            match,
            selectedTarget: villain,
        });
        await defeat.runEffect({match, player});

        assert.equal(defeat.prevented, true);
        assert.equal(defeat.defeated, false);
        assert.equal(
            villain.currentSide.card.image,
            `scenarios/${SET}/16080b.png`
        );
        assert.equal(scheme.currentSide.threat, 4);
        assert.equal(villain.currentSide.hitPoints, Infinity);

        const woundedSide = villain.currentSide;
        const cannotDefeat = new DefeatEffect({
            effectType: EFFECT_DEFEAT,
            match,
            selectedTarget: villain,
        });
        await cannotDefeat.runEffect({match, player});
        assert.equal(cannotDefeat.prevented, true);
        assert.equal(villain.currentSide, woundedSide);

        villain.damage = 4;
        const resetLife = woundedSide.abilities.at(-1);
        await resetLife.resolveAbility({match, player});
        assert.notEqual(villain.currentSide, woundedSide);
        assert.equal(villain.damage, 0);

        scheme.currentSide.threat = scheme.currentSide.value;
        await scenario.completeMainScheme(scheme.currentSide, {
            match,
            player,
        });
        assert.equal(
            match.gameOverReason,
            MATCH_END_REASON_MAIN_SCHEME_COMPLETED
        );
    });
});
