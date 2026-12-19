import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_ACTION,
    ABILITY_WHEN_REVEALED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    CARD_TYPE_ALLY,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_ENVIRONMENT,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    CARD_TYPE_UPGRADE,
    DIALOG_DISCARD_RANDOM_HAND,
    DIALOG_ENCOUNTERS_REVEAL,
    DIALOG_LIST,
    DIALOG_REVEAL_CARDS,
    DIALOG_SELECT_CARD,
    DIALOG_SELECT_TARGET,
    DIALOG_USE_CARD,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_CANNOT,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_GAME,
    EFFECT_DISCARD_UNTIL,
    EFFECT_DO_IF,
    EFFECT_EXHAUST,
    EFFECT_FOR_EACH,
    EFFECT_PLACE_THREAT,
    EFFECT_PREVENT_DAMAGE,
    EFFECT_PUT_PLAY,
    EFFECT_REMOVE_COUNTER,
    EFFECT_SPEND,
    EFFECT_SURGE,
    EFFECT_TAKE_DAMAGE,
    KEYWORD_SURGE,
    OPERATOR_MAX,
    PRIORITY_FORCED_INTERRUPT,
    RESOURCE_ENERGY,
    RESOURCE_PHYSICAL,
    TARGET_ATTACHED,
    TARGET_ALL_CARDS,
    TARGET_ALL_PLAYERS,
    TARGET_CARD,
    TARGET_ENCOUNTER_DECK,
    TARGET_EFFECT,
    TARGET_FRIENDLY_CHARACTER,
    TARGET_MAIN_SCHEME,
    TARGET_SOURCE,
    TARGET_THIS,
    TARGET_YOU,
    TARGET_VILLAIN,
    TARGET_YOUR_HERO,
    TRAIT_BLACK_ORDER,
    TRAIT_MYSTIC,
    TRAIT_SPELL,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_CHARACTER_ATTACKED,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
    TRIGGER_PLAYER_CAN_READY,
    TRIGGER_VILLAIN_ACTIVATES,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import captainAmerica from '../../../mc-data/seed/catalog/heroes/captain-america.js';
import {RemoveCountersEffect} from '../../src/effects/remove-counters-effect.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {RemoveThreatEffect} from '../../src/effects/remove-threat-effect.js';
import {ReadyEffect} from '../../src/effects/ready-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

const SET = 'ebony-maw';
const ABJURATION_NAME = 'Abjuración';
const RETENTION_NAME = 'Retención';
const SPELL_COUNTERS = {
    'Bola de fuego': 4,
    Manipulación: 2,
    Pacificación: 3,
    'Rociada de escombros': 3,
};
let nextTestCardIndex = 1;
const catalogPromise = loadCatalog().then(catalog => {
    const scenario = catalog.scenarios.find(({_id}) => _id === SET);

    assert.ok(scenario);

    return {
        catalog,
        scenario,
        scenarioConfig: structuredClone(scenario.config),
        setConfigs: new Map(catalog.sets.map(({_id, config}) => [
            _id,
            structuredClone(config),
        ])),
    };
});

const getCatalogData = async () => {
    const {catalog, scenario, scenarioConfig, setConfigs} = await catalogPromise;

    return {
        catalog,
        scenario: {
            ...scenario,
            config: structuredClone(scenarioConfig),
        },
        setConfigs,
    };
};

const getScenarioCard = (config, name) => {
    const entry = config.cards.find(({card}) => card.params.name === name);

    assert.ok(entry, `Missing scenario card "${name}".`);

    return entry.card;
};

const createGame = async ({expert = false, playerCount = 1} = {}) => {
    const {
        catalog,
        scenario: record,
        setConfigs,
    } = await getCatalogData();
    const match = new Match({
        mc: {
            data: {
                async getSetConfig(id) {
                    const config = setConfigs.get(id);
                    if (!config) {
                        throw new Error(`Missing test set "${id}".`);
                    }

                    return structuredClone(config);
                },
            },
            mcSocket: {send() {}},
        },
        name: 'ebony-maw-test',
    });
    match.openDialog = async ({dialogType, data}) => {
        if (dialogType === DIALOG_DISCARD_RANDOM_HAND) {
            return {selected: data.cards[0]};
        }
        if (dialogType === DIALOG_USE_CARD) {
            return {selected: {id: data.cards[0].id}};
        }

        return {};
    };
    match.openPublicDialog = async () => ({});
    match.persist = async () => {};
    match.refresh = async () => {};

    const factory = new MatchFactory(match);
    const players = Array.from({length: playerCount}, (_, index) => {
        const superhero = factory.createSuperhero({
            ...captainAmerica.config,
            cards: [],
            precon: [],
            nemesis: [],
            obligation: undefined,
        });
        const player = match.createPlayer({
            name: `Player ${index + 1}`,
            userId: `ebony-maw-player-${index + 1}`,
            initial: index === 0,
            superhero,
        });
        player.initPlayer();
        player.superhero.selectedSide = 1;

        return player;
    });
    match.currentPlayer = players[0];

    const scenario = await factory.createScenario(
        structuredClone(record.config)
    );
    match.scenario = scenario;
    await scenario.initScenario([], expert);

    return {catalog, factory, match, players, record, scenario};
};

const addEnvironment = async ({
    config,
    factory,
    player,
    scenario,
    counters = 1,
}) => {
    const environment = factory.cardsFactory.createGameCardFromConfig(
        structuredClone(config),
        {index: nextTestCardIndex++}
    );
    environment.owner = scenario;
    environment.controller = player;
    player.gameZone.addToGameZone(environment);
    await environment.initTriggers({player});
    environment.counters = counters;

    return environment;
};

const addAlly = async ({attack, factory, name, player}) => {
    const ally = factory.cardsFactory.createGameCardFromConfig({
        type: CARD_TYPE_ALLY,
        params: {
            name,
            image: `scenarios/${SET}/test-${name}.png`,
            cost: 0,
            attack,
            thwart: 1,
            hitPoints: 5,
        },
    }, {index: nextTestCardIndex++, owner: player});
    ally.owner = player;
    ally.controller = player;
    player.gameZone.addToGameZone(ally);
    await ally.initTriggers({player});

    return ally;
};

const putAbjurationInPlay = async ({match, player, scenario}) => {
    const abjuration = scenario.deck.cards.find(({name}) => name === ABJURATION_NAME);

    assert.ok(abjuration);
    await new PutPlayEffect({
        match,
        card: abjuration,
        controller: scenario,
        target: TARGET_VILLAIN,
        condition: {name: 'Fauces Negras'},
    }).runEffect({match, player});

    return abjuration;
};

const putRetentionInPlay = async ({match, player, scenario}) => {
    const retention = scenario.deck.cards.find(({name}) =>
        name === RETENTION_NAME);

    assert.ok(retention, `Missing scenario card "${RETENTION_NAME}".`);

    const reveal = new RevealEncounterEffect({
        card: retention,
        match,
    });
    await reveal.runEffect({match, player});

    return retention;
};

describe('Fauces Negras', () => {
    test('catalog defines both difficulty sequences, scheme pairs, optional sets, and sorted setup cards', async () => {
        const {catalog, scenario} = await getCatalogData();
        const {config} = scenario;

        assert.equal(scenario.name, 'Fauces Negras');
        assert.equal(scenario.folder, SET);
        assert.equal(config.name, SET);
        assert.deepEqual(config.sets, ['standard']);
        assert.deepEqual(config.defaultSets, ['armies-of-titan', 'black-order']);

        const registeredSets = new Set(catalog.sets.map(({_id}) => _id));
        for (const set of [...config.sets, ...config.defaultSets]) {
            assert.ok(registeredSets.has(set), `Unregistered encounter set "${set}".`);
        }

        assert.deepEqual(config.villains.map(({params}) => [
            params.name,
            params.stage,
            params.attack,
            params.scheme,
            params.hitPoints,
            params.traits,
        ]), [
            [
                'Fauces Negras',
                1,
                1,
                2,
                [14, true],
                [TRAIT_BLACK_ORDER, TRAIT_MYSTIC],
            ],
            [
                'Fauces Negras',
                2,
                2,
                2,
                [18, true],
                [TRAIT_BLACK_ORDER, TRAIT_MYSTIC],
            ],
        ]);
        assert.deepEqual(config.expertVillains.map(({params}) => [
            params.name,
            params.stage,
            params.attack,
            params.scheme,
            params.hitPoints,
        ]), [
            ['Fauces Negras', 2, 2, 2, [18, true]],
            ['Fauces Negras', 3, 2, 3, [23, true]],
        ]);
        assert.deepEqual(config.mainSchemes.map(([sideA, sideB]) => [
            sideA.params.name,
            sideA.params.stage,
            sideB.params.startingThreat,
            sideB.params.acceleration,
            sideB.params.value,
            sideB.params.final,
        ]), [
            ['Ataque a Sapiencial', 1, [1, true], [1, true], [6, true], undefined],
            ['La Gema del Poder', 2, [1, true], [1, true], [9, true], true],
        ]);
        assert.deepEqual(config.cards.map(({count, card}) => [
            card.params.name,
            count,
            card.params.image.split('/').at(-1),
            card.params.traits,
            card.params.keywords,
            card.params.boost,
            card.params.set,
        ]), [
            ['Bola de fuego', 2, '21076.png', [TRAIT_SPELL], {[KEYWORD_SURGE]: true}, 2, SET],
            ['Manipulación', 2, '21077.png', [TRAIT_SPELL], {[KEYWORD_SURGE]: true}, 2, SET],
            ['Pacificación', 2, '21078.png', [TRAIT_SPELL], {[KEYWORD_SURGE]: true}, 2, SET],
            ['Rociada de escombros', 2, '21079.png', [TRAIT_SPELL], {[KEYWORD_SURGE]: true}, 2, SET],
            ['Agente de Thanos', 2, '21080.png', undefined, undefined, 1, SET],
            ['Trance canalizador', 3, '21081.png', undefined, undefined, 1, SET],
            [ABJURATION_NAME, 1, '21082.png', undefined, undefined, 3, SET],
            [RETENTION_NAME, 1, '21083.png', undefined, undefined, 2, SET],
            ['Sobrecarga del reactor', 2, '21084.png', undefined, undefined, 3, SET],
        ]);
        const abjuration = getScenarioCard(config, ABJURATION_NAME);
        assert.equal(abjuration.type, CARD_TYPE_ATTACHMENT);
        assert.deepEqual(abjuration.params.attach, {
            target: TARGET_VILLAIN,
            condition: {name: 'Fauces Negras'},
        });
        const [preventDamage, discardAfterAttack] = abjuration.params.abilities;
        assert.equal(preventDamage.type, ABILITY_CONSTANT);
        assert.equal(
            preventDamage.params.trigger,
            TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE
        );
        assert.deepEqual(preventDamage.params.triggerParams, {
            target: TARGET_ATTACHED,
        });
        assert.deepEqual(preventDamage.params.effect, {
            type: EFFECT_PREVENT_DAMAGE,
            params: {target: TARGET_EFFECT, preventAll: true},
        });
        assert.equal(discardAfterAttack.type, ABILITY_FORCED_RESPONSE);
        assert.equal(
            discardAfterAttack.params.trigger,
            TRIGGER_CHARACTER_ATTACKED
        );
        assert.deepEqual(discardAfterAttack.params.triggerParams, {
            target: TARGET_ATTACHED,
        });
        assert.deepEqual(discardAfterAttack.params.condition, {
            'effect.isAttack': true,
            'triggerAbility.card.abilities.0.effect.preventedDamage': '>1',
            'triggerAbility.card.abilities.0.effect.preventedDamageTriggerEffect': {
                path: 'effect',
                operator: 'eq',
            },
        });
        assert.deepEqual(discardAfterAttack.params.effect, {
            type: EFFECT_DISCARD_GAME,
            params: {target: TARGET_THIS},
        });
        const retention = getScenarioCard(config, RETENTION_NAME);
        assert.equal(retention.type, CARD_TYPE_ATTACHMENT);
        assert.deepEqual(retention.params.attach, {
            target: TARGET_FRIENDLY_CHARACTER,
            condition: {attack: {operator: OPERATOR_MAX}},
        });
        assert.equal(retention.params.boost, 2);
        const [exhaustAttachedCharacter, cannotReadyAttachedCharacter, heroAction] =
            retention.params.abilities;
        assert.equal(exhaustAttachedCharacter.type, ABILITY_CONSTANT);
        assert.equal(
            exhaustAttachedCharacter.params.trigger,
            TRIGGER_CARD_ENTER_PLAY
        );
        assert.deepEqual(exhaustAttachedCharacter.params.effect, {
            type: EFFECT_EXHAUST,
            params: {target: TARGET_ATTACHED},
        });
        assert.equal(cannotReadyAttachedCharacter.type, ABILITY_CONSTANT);
        assert.equal(
            cannotReadyAttachedCharacter.params.trigger,
            TRIGGER_PLAYER_CAN_READY
        );
        assert.equal(cannotReadyAttachedCharacter.params.hideDialog, true);
        assert.deepEqual(cannotReadyAttachedCharacter.params.effect, {
            type: EFFECT_CANNOT,
            params: {
                restriction: 'ready',
                sourceIn: 'triggeredCard.attached',
                targetCondition: {isCharacter: true},
            },
        });
        assert.equal(heroAction.type, ABILITY_HERO_ACTION);
        assert.deepEqual(heroAction.params.arrow, {
            type: EFFECT_SPEND,
            params: {resources: [RESOURCE_ENERGY, RESOURCE_PHYSICAL]},
        });
        assert.deepEqual(heroAction.params.effect, {
            type: EFFECT_DISCARD_GAME,
            params: {target: TARGET_THIS},
        });
        const reactorOverload = getScenarioCard(config, 'Sobrecarga del reactor');
        assert.equal(reactorOverload.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.equal(reactorOverload.params.startingThreat, 3);
        assert.deepEqual(reactorOverload.params.icons, {crisis: true});
        assert.deepEqual(reactorOverload.params.abilities[0], {
            type: ABILITY_WHEN_REVEALED,
            params: {
                effect: {
                    type: EFFECT_FOR_EACH,
                    params: {
                        target: TARGET_ALL_PLAYERS,
                        effect: {
                            type: EFFECT_CHOOSE,
                            params: {
                                options: [
                                    {
                                        type: EFFECT_TAKE_DAMAGE,
                                        params: {
                                            damage: 2,
                                            target: TARGET_YOU,
                                        },
                                    },
                                    {
                                        type: EFFECT_PLACE_THREAT,
                                        params: {
                                            title: 'Colocar 2 de Amenaza sobre esta carta',
                                            threat: 2,
                                            target: TARGET_THIS,
                                        },
                                    },
                                ],
                            },
                        },
                    },
                },
            },
        });
        const imageCodes = config.cards.map(({card}) =>
            Number(card.params.image.split('/').at(-1).split('.')[0]));
        assert.deepEqual(
            imageCodes,
            [...imageCodes].sort((left, right) => left - right)
        );
        const agentOfThanos = getScenarioCard(config, 'Agente de Thanos');
        assert.equal(agentOfThanos.type, CARD_TYPE_TREACHERY);
        assert.deepEqual(agentOfThanos.params.abilities.map(({type}) => type), [
            ABILITY_WHEN_REVEALED_ALTEREGO,
            ABILITY_WHEN_REVEALED_HERO,
        ]);
        const [alterEgoAbility, heroAbility] = agentOfThanos.params.abilities;
        const [[alterEgoEach, alterEgoFallback], [heroEach, heroFallback]] = [
            alterEgoAbility.params.effect.params.effects,
            heroAbility.params.effect.params.effects,
        ];
        assert.equal(alterEgoAbility.params.effect.type, EFFECT_CHAINED);
        assert.equal(alterEgoEach.type, EFFECT_FOR_EACH);
        assert.equal(alterEgoFallback.type, EFFECT_DO_IF);
        assert.deepEqual(alterEgoEach.params.condition, {
            isEnvironment: true,
            traits: TRAIT_SPELL,
        });
        assert.equal(alterEgoEach.params.target, TARGET_SOURCE);
        assert.equal(alterEgoEach.params.source, 'player.gameZone.cards');
        assert.equal(alterEgoEach.params.effect.type, EFFECT_PLACE_THREAT);
        assert.equal(
            alterEgoEach.params.effect.params.target,
            TARGET_MAIN_SCHEME
        );
        assert.deepEqual(alterEgoFallback.params.condition, {
            'effects.0.results': {
                some: {
                    threat: '>0',
                    'placedTargets.length': '>0',
                },
            },
        });
        assert.equal(alterEgoFallback.params.effectNot.type, EFFECT_SURGE);
        assert.equal(heroAbility.params.effect.type, EFFECT_CHAINED);
        assert.equal(heroEach.type, EFFECT_FOR_EACH);
        assert.equal(heroFallback.type, EFFECT_DO_IF);
        assert.equal(heroEach.params.effect.type, EFFECT_DEAL_DAMAGE);
        assert.equal(heroEach.params.effect.params.target, TARGET_YOUR_HERO);
        assert.equal(heroEach.params.effect.params.damage, 1);
        assert.deepEqual(heroFallback.params.condition, {
            'effects.0.results': {
                some: {dealtDamage: '>0'},
            },
        });
        assert.equal(heroFallback.params.effectNot.type, EFFECT_SURGE);
        const channelingTrance = getScenarioCard(config, 'Trance canalizador');
        assert.equal(channelingTrance.type, CARD_TYPE_TREACHERY);
        assert.deepEqual(channelingTrance.params.abilities.map(({type}) => type), [
            ABILITY_WHEN_REVEALED,
        ]);
        const [removeSpellCounters, searchSpellIfNone] =
            channelingTrance.params.abilities[0].params.effect.params.effects;
        assert.equal(removeSpellCounters.type, EFFECT_FOR_EACH);
        assert.deepEqual(removeSpellCounters.params.condition, {
            isEnvironment: true,
            traits: TRAIT_SPELL,
        });
        assert.equal(removeSpellCounters.params.target, TARGET_SOURCE);
        assert.equal(removeSpellCounters.params.source, 'player.gameZone.cards');
        assert.equal(removeSpellCounters.params.effect.type, EFFECT_REMOVE_COUNTER);
        assert.deepEqual(removeSpellCounters.params.effect.params, {
            target: TARGET_SOURCE,
            source: 'card',
            count: 1,
            allowZero: true,
        });
        assert.equal(searchSpellIfNone.type, EFFECT_DO_IF);
        assert.deepEqual(searchSpellIfNone.params.condition, {
            'effects.0.results.length': 0,
        });
        assert.equal(searchSpellIfNone.params.effect.type, EFFECT_CHAINED);
        const [discardUntilSpell, putSpellInPlay] =
            searchSpellIfNone.params.effect.params.effects;
        assert.equal(discardUntilSpell.type, EFFECT_DISCARD_UNTIL);
        assert.equal(discardUntilSpell.params.target, TARGET_ENCOUNTER_DECK);
        assert.deepEqual(discardUntilSpell.params.condition, {
            isEnvironment: true,
            traits: TRAIT_SPELL,
        });
        assert.equal(discardUntilSpell.params.showDiscardedCards, true);
        assert.equal(putSpellInPlay.type, EFFECT_PUT_PLAY);
        assert.deepEqual(putSpellInPlay.params, {
            cardSource: 'selectedCard',
            controller: 'player',
            target: TARGET_YOU,
        });
        for (const {card} of config.cards.filter(({card}) =>
            card.type === CARD_TYPE_ENVIRONMENT)) {
            assert.equal(card.params.abilities[0].type, ABILITY_CONSTANT);
            assert.equal(
                card.params.abilities[0].params.trigger,
                TRIGGER_CARD_ENTER_PLAY
            );
        }
        assert.ok(config.cards.every(entry =>
            Object.keys(entry).sort().join(',') === 'card,count'));
    });

    test('scenario creation includes its own cards once and selects both optional sets', async () => {
        const {scenario} = await createGame();

        assert.deepEqual(scenario.sets.map(({id}) => id), [
            'standard',
            'armies-of-titan',
            'black-order',
        ]);
        assert.equal(scenario.deck.cards.filter(card => card.set === SET).length, 17);
        assert.equal(
            scenario.deck.cards.filter(card => card.name === ABJURATION_NAME).length,
            1
        );
        assert.equal(
            scenario.deck.cards.filter(card => card.name === RETENTION_NAME).length,
            1
        );
        assert.equal(
            scenario.deck.cards.filter(card =>
                card.name === 'Sobrecarga del reactor').length,
            2
        );
        assert.equal(
            scenario.deck.cards.filter(card => card.name === 'Trance canalizador').length,
            3
        );
        assert.equal(scenario.gameZone.currentVillain.stage, 1);
        assert.equal(scenario.gameZone.currentScheme.stage, 1);

        const {scenario: expertScenario} = await createGame({expert: true});
        assert.equal(expertScenario.gameZone.currentVillain.stage, 2);
        assert.equal(expertScenario.gameZone.currentScheme.stage, 1);
    });

    test('Sobrecarga del reactor lets each player choose and its Crisis icon blocks main-scheme thwart', async () => {
        const {match, players, scenario} = await createGame({playerCount: 2});
        const [firstPlayer, secondPlayer] = players;
        const reactorOverload = scenario.deck.cards.find(card =>
            card.name === 'Sobrecarga del reactor');
        const damageBefore = players.map(({superhero}) =>
            superhero.currentSide.damage);
        const mainSchemeThreatBefore = match.mainScheme.threat;
        const choiceDialogs = [];

        assert.ok(reactorOverload);
        match.openDialog = async dialog => {
            if (dialog.dialogType !== DIALOG_LIST ||
                dialog.title !== 'Elige una opción') {
                return {};
            }

            choiceDialogs.push(dialog);
            assert.ok([
                firstPlayer.name,
                secondPlayer.name,
            ].includes(dialog.targetPlayerName));

            return {
                selected: {
                    id: dialog.targetPlayerName === firstPlayer.name ? 0 : 1,
                },
            };
        };

        const reveal = new RevealEncounterEffect({
            card: reactorOverload,
            fromEncounterDeck: true,
            match,
            player: firstPlayer,
        });
        await reveal.runEffect({match, player: firstPlayer});

        assert.deepEqual(
            choiceDialogs.map(({targetPlayerName}) => targetPlayerName),
            [firstPlayer.name, secondPlayer.name]
        );
        assert.deepEqual(
            choiceDialogs.map(({data}) =>
                data.options.map(({text}) => text)),
            [
                [
                    'Sufres 2 de Daño.',
                    'Colocar 2 de Amenaza sobre esta carta',
                ],
                [
                    'Sufres 2 de Daño.',
                    'Colocar 2 de Amenaza sobre esta carta',
                ],
            ]
        );
        assert.deepEqual(
            players.map(({superhero}) => superhero.currentSide.damage),
            [damageBefore[0] + 2, damageBefore[1]]
        );
        assert.equal(reactorOverload.threat, 5);
        assert.equal(reactorOverload.hasCrisis, true);
        assert.equal(match.hasCrisis, true);

        const removeMainSchemeThreat = new RemoveThreatEffect({
            match,
            target: TARGET_MAIN_SCHEME,
            threat: 1,
        });
        await removeMainSchemeThreat.runEffect({match, player: firstPlayer});

        assert.equal(match.mainScheme.threat, mainSchemeThreatBefore);
    });

    test('Retención attaches to the friendly character with highest effective ATK, exhausts it, and prevents it from readying', async () => {
        const {factory, match, players, scenario} = await createGame({
            playerCount: 2,
        });
        const [firstPlayer, secondPlayer] = players;
        const lowerAttackAlly = await addAlly({
            attack: 3,
            factory,
            name: 'Aliado con menos ATQ',
            player: firstPlayer,
        });
        const modifiedHighestAttackAlly = await addAlly({
            attack: 2,
            factory,
            name: 'Aliado con ATQ modificado',
            player: secondPlayer,
        });
        modifiedHighestAttackAlly.modifyAttack = 2;

        const retention = await putRetentionInPlay({
            match,
            player: firstPlayer,
            scenario,
        });

        assert.equal(retention.attachedTo, modifiedHighestAttackAlly);
        assert.equal(modifiedHighestAttackAlly.exhausted, true);
        assert.equal(lowerAttackAlly.exhausted, false);
        assert.equal(
            await secondPlayer.canReady({card: modifiedHighestAttackAlly}),
            false
        );
        assert.equal(await firstPlayer.canReady({card: lowerAttackAlly}), true);

        const blockedReadyEffect = new ReadyEffect({
            match,
            target: TARGET_CARD,
        });
        await blockedReadyEffect.runEffect({
            match,
            player: secondPlayer,
            card: modifiedHighestAttackAlly,
        });
        assert.equal(modifiedHighestAttackAlly.exhausted, true);

        lowerAttackAlly.exhausted = true;
        const allowedReadyEffect = new ReadyEffect({
            match,
            target: TARGET_CARD,
        });
        await allowedReadyEffect.runEffect({
            match,
            player: firstPlayer,
            card: lowerAttackAlly,
        });
        assert.equal(lowerAttackAlly.exhausted, false);

        const discardAttachment = match.effectsFactory.createEffect({
            type: EFFECT_DISCARD_GAME,
            params: {target: TARGET_CARD},
        });
        await discardAttachment.runEffect({
            match,
            player: firstPlayer,
            card: retention,
        });
        assert.equal(retention.isInPlay, false);
        assert.equal(retention.attachedTo, undefined);
        assert.equal(
            await secondPlayer.canReady({card: modifiedHighestAttackAlly}),
            true
        );

        const readyAfterDiscard = new ReadyEffect({
            match,
            target: TARGET_CARD,
        });
        await readyAfterDiscard.runEffect({
            match,
            player: secondPlayer,
            card: modifiedHighestAttackAlly,
        });
        assert.equal(modifiedHighestAttackAlly.exhausted, false);
    });

    test('Abjuración prevents all damage to Fauces Negras and does not discard for non-attack damage', async () => {
        const {match, players, scenario} = await createGame();
        const [player] = players;
        const villain = scenario.gameZone.currentVillain;
        const abjuration = await putAbjurationInPlay({
            match,
            player,
            scenario,
        });
        const damage = match.effectsFactory.createEffect({
            type: EFFECT_DEAL_DAMAGE,
            params: {
                selectedTarget: villain,
                damage: 3,
                isAttack: false,
            },
        });

        await damage.runEffect({match, player});

        assert.equal(villain.damage, 0);
        assert.equal(abjuration.attachedTo, villain);
        assert.equal(abjuration.isInPlay, true);
        assert.ok(!scenario.deck.discardPile.includes(abjuration));

        const zeroDamageAttack = match.effectsFactory.createEffect({
            type: EFFECT_DEAL_DAMAGE,
            params: {
                selectedTarget: villain,
                damage: 0,
                character: player.superhero,
                isAttack: true,
            },
        });

        await zeroDamageAttack.runEffect({match, player});

        assert.equal(villain.damage, 0);
        assert.equal(abjuration.isInPlay, true);
        assert.ok(!scenario.deck.discardPile.includes(abjuration));
    });

    test('Abjuración discards only after it prevents at least two damage to Fauces Negras in one attack', async () => {
        const {factory, match, players, scenario} = await createGame();
        const [player] = players;
        const villain = scenario.gameZone.currentVillain;
        const abjuration = await putAbjurationInPlay({
            match,
            player,
            scenario,
        });
        const minion = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_MINION,
            params: {
                name: 'Minion protegido de prueba',
                attack: 1,
                scheme: 1,
                hitPoints: 10,
                abilities: [
                    {
                        type: ABILITY_CONSTANT,
                        params: {
                            trigger: TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
                            triggerParams: {target: TARGET_THIS},
                            effect: {
                                type: EFFECT_PREVENT_DAMAGE,
                                params: {
                                    target: TARGET_EFFECT,
                                    preventAll: true,
                                },
                            },
                        },
                    },
                ],
            },
        }, {index: nextTestCardIndex++, owner: scenario});
        player.gameZone.addToGameZone(minion);
        minion.engaged = player;
        await minion.initTriggers({player});

        const attack = damage => match.effectsFactory.createEffect({
            type: EFFECT_DEAL_DAMAGE,
            params: {
                selectedTarget: [villain, minion],
                damage,
                character: player.superhero,
                isAttack: true,
            },
        });

        await attack([1, 3]).runEffect({match, player});

        assert.equal(villain.damage, 0);
        assert.equal(minion.damage, 0);
        assert.equal(abjuration.abilities[0].effect.preventedDamage, 1);
        assert.equal(abjuration.isInPlay, true);

        const secondAttack = attack([2, 3]);
        await secondAttack.runEffect({match, player});

        assert.equal(villain.damage, 0);
        assert.equal(minion.damage, 0);
        assert.equal(abjuration.abilities[0].effect.preventedDamage, 2);
        assert.equal(
            abjuration.abilities[0].effect.preventedDamageTriggerEffect,
            secondAttack
        );
        assert.equal(abjuration.isInPlay, false);
        assert.equal(abjuration.attachedTo, undefined);
        assert.ok(scenario.deck.discardPile.includes(abjuration));

        await attack([3, 3]).runEffect({match, player});

        assert.equal(villain.damage, 3);
        assert.equal(minion.damage, 0);
    });

    test('Trance canalizador removes one counter from each effective Spell Environment in the revealing player area', async () => {
        const {factory, match, players, record, scenario} = await createGame({
            playerCount: 2,
        });
        const [player, otherPlayer] = players;
        const spellConfig = record.config.cards[0].card;
        const nonSpellConfig = structuredClone(spellConfig);
        nonSpellConfig.params.traits = [];
        const spell = await addEnvironment({
            config: spellConfig,
            factory,
            player,
            scenario,
            counters: 2,
        });
        const emptySpell = await addEnvironment({
            config: spellConfig,
            factory,
            player,
            scenario,
            counters: 0,
        });
        const modifiedSpell = await addEnvironment({
            config: nonSpellConfig,
            factory,
            player,
            scenario,
            counters: 2,
        });
        modifiedSpell.getEffectiveTraits = async () => [TRAIT_SPELL];
        const nonSpell = await addEnvironment({
            config: nonSpellConfig,
            factory,
            player,
            scenario,
            counters: 2,
        });
        const otherSpell = await addEnvironment({
            config: spellConfig,
            factory,
            player: otherPlayer,
            scenario,
            counters: 2,
        });
        const encounterCardsBefore = scenario.deck.cards.slice();
        const encounterDiscardBefore = scenario.deck.discardPile.slice();
        const trance = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(getScenarioCard(record.config, 'Trance canalizador')),
            {owner: scenario}
        );
        const reveal = new RevealEncounterEffect({
            match,
            selectedTarget: trance,
        });

        await trance.abilities[0].resolveAbility({
            card: trance,
            match,
            player,
            reveal,
        });

        assert.equal(spell.counters, 1);
        assert.equal(emptySpell.counters, 0);
        assert.equal(modifiedSpell.counters, 1);
        assert.equal(nonSpell.counters, 2);
        assert.equal(otherSpell.counters, 2);
        assert.deepEqual(scenario.deck.cards, encounterCardsBefore);
        assert.deepEqual(scenario.deck.discardPile, encounterDiscardBefore);
    });

    test('Trance canalizador does not search when a Spell Environment has no Invocation counters', async () => {
        const {factory, match, players, record, scenario} = await createGame();
        const [player] = players;
        const emptySpell = await addEnvironment({
            config: record.config.cards[0].card,
            factory,
            player,
            scenario,
            counters: 0,
        });
        const encounterCardsBefore = scenario.deck.cards.slice();
        const encounterDiscardBefore = scenario.deck.discardPile.slice();
        const trance = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(getScenarioCard(record.config, 'Trance canalizador')),
            {owner: scenario}
        );
        const reveal = new RevealEncounterEffect({
            match,
            selectedTarget: trance,
        });

        await trance.abilities[0].resolveAbility({
            card: trance,
            match,
            player,
            reveal,
        });

        assert.equal(emptySpell.counters, 0);
        assert.ok(player.gameZone.cards.includes(emptySpell));
        assert.deepEqual(scenario.deck.cards, encounterCardsBefore);
        assert.deepEqual(scenario.deck.discardPile, encounterDiscardBefore);
    });

    test('Trance canalizador discards until a Spell Environment and puts it into the revealing player area when none are there', async () => {
        const {factory, match, players, record, scenario} = await createGame({
            playerCount: 2,
        });
        const [player, otherPlayer] = players;
        const spellConfig = record.config.cards[0].card;
        const otherPlayerSpell = await addEnvironment({
            config: spellConfig,
            factory,
            player: otherPlayer,
            scenario,
            counters: 2,
        });
        const spell = scenario.deck.cards.find(card =>
            card.isEnvironment && card.traits.includes(TRAIT_SPELL));
        const discardedCard = scenario.deck.cards.find(card =>
            card !== spell &&
            !(card.isEnvironment && card.traits.includes(TRAIT_SPELL)));
        const remainingCard = scenario.deck.cards.find(card =>
            card !== spell && card !== discardedCard);
        assert.ok(spell);
        assert.ok(discardedCard);
        assert.ok(remainingCard);
        scenario.deck.cards = [discardedCard, spell, remainingCard];
        scenario.deck.knownCards = [discardedCard, spell, remainingCard];
        scenario.deck.discardPile = [];
        const discardedCardDialogs = [];
        match.openDialog = async ({dialogType, data}) => {
            if (dialogType === DIALOG_REVEAL_CARDS) {
                discardedCardDialogs.push(data.cards);
            }

            return {};
        };
        const trance = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(getScenarioCard(record.config, 'Trance canalizador')),
            {owner: scenario}
        );
        const reveal = new RevealEncounterEffect({
            match,
            selectedTarget: trance,
        });

        await trance.abilities[0].resolveAbility({
            card: trance,
            match,
            player,
            reveal,
        });

        assert.ok(player.gameZone.cards.includes(spell));
        assert.equal(spell.controller, player);
        assert.equal(spell.counters, SPELL_COUNTERS[spell.name]);
        assert.ok(!scenario.deck.cards.includes(discardedCard));
        assert.ok(!scenario.deck.cards.includes(spell));
        assert.deepEqual(scenario.deck.discardPile, [discardedCard]);
        assert.deepEqual(
            discardedCardDialogs.map(cards => cards.map(({id}) => id)),
            [[discardedCard.id, spell.id]]
        );
        assert.ok(otherPlayer.gameZone.cards.includes(otherPlayerSpell));
        assert.equal(otherPlayerSpell.counters, 2);
    });

    test('Agente de Thanos counts only effective Spell Environments in the revealing player area', async () => {
        const {factory, match, players, record, scenario} = await createGame({
            playerCount: 2,
        });
        const [player, otherPlayer] = players;
        const spellConfig = record.config.cards[0].card;
        const nonSpellConfig = structuredClone(spellConfig);
        nonSpellConfig.params.traits = [];
        await addEnvironment({
            config: spellConfig,
            factory,
            player,
            scenario,
        });
        const effectiveSpell = await addEnvironment({
            config: nonSpellConfig,
            factory,
            player,
            scenario,
        });
        effectiveSpell.getEffectiveTraits = async () => [TRAIT_SPELL];
        await addEnvironment({
            config: nonSpellConfig,
            factory,
            player,
            scenario,
        });
        await addEnvironment({
            config: spellConfig,
            factory,
            player: otherPlayer,
            scenario,
        });

        player.superhero.selectedSide = 0;
        const initialThreat = match.mainScheme.threat;
        const alterEgoTreachery = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(getScenarioCard(record.config, 'Agente de Thanos')),
            {owner: scenario}
        );
        const alterEgoReveal = new RevealEncounterEffect({
            match,
            selectedTarget: alterEgoTreachery,
        });
        await alterEgoTreachery.abilities[0].resolveAbility({
            card: alterEgoTreachery,
            match,
            player,
            reveal: alterEgoReveal,
        });

        assert.equal(match.mainScheme.threat, initialThreat + 2);
        assert.equal(alterEgoReveal.surge, false);

        const heroGame = await createGame({playerCount: 2});
        const [heroPlayer, heroOtherPlayer] = heroGame.players;
        const heroSide = heroPlayer.superhero.currentSide;
        await addEnvironment({
            config: heroGame.record.config.cards[0].card,
            factory: heroGame.factory,
            player: heroPlayer,
            scenario: heroGame.scenario,
        });
        await addEnvironment({
            config: heroGame.record.config.cards[0].card,
            factory: heroGame.factory,
            player: heroOtherPlayer,
            scenario: heroGame.scenario,
        });
        const initialDamage = heroSide.damage;
        const heroTreachery = heroGame.factory.cardsFactory.createGameCardFromConfig(
            structuredClone(getScenarioCard(heroGame.record.config, 'Agente de Thanos')),
            {owner: heroGame.scenario}
        );
        const heroReveal = new RevealEncounterEffect({
            match: heroGame.match,
            selectedTarget: heroTreachery,
        });
        await heroTreachery.abilities[1].resolveAbility({
            card: heroTreachery,
            match: heroGame.match,
            player: heroPlayer,
            reveal: heroReveal,
        });

        assert.equal(heroSide.damage, initialDamage + 1);
        assert.equal(heroReveal.surge, false);
    });

    test('Agente de Thanos gains Surge when it places no threat or deals no damage', async () => {
        const alterEgoGame = await createGame();
        const [alterEgoPlayer] = alterEgoGame.players;
        alterEgoPlayer.superhero.selectedSide = 0;
        const initialThreat = alterEgoGame.match.mainScheme.threat;
        const alterEgoTreachery =
            alterEgoGame.factory.cardsFactory.createGameCardFromConfig(
                structuredClone(getScenarioCard(
                    alterEgoGame.record.config,
                    'Agente de Thanos'
                )),
                {owner: alterEgoGame.scenario}
            );
        const alterEgoReveal = new RevealEncounterEffect({
            match: alterEgoGame.match,
            selectedTarget: alterEgoTreachery,
        });
        await alterEgoTreachery.abilities[0].resolveAbility({
            card: alterEgoTreachery,
            match: alterEgoGame.match,
            player: alterEgoPlayer,
            reveal: alterEgoReveal,
        });

        assert.equal(alterEgoGame.match.mainScheme.threat, initialThreat);
        assert.equal(alterEgoReveal.surge, true);

        const heroGame = await createGame();
        const [heroPlayer] = heroGame.players;
        const heroSide = heroPlayer.superhero.currentSide;
        const initialDamage = heroSide.damage;
        const heroTreachery = heroGame.factory.cardsFactory.createGameCardFromConfig(
            structuredClone(getScenarioCard(heroGame.record.config, 'Agente de Thanos')),
            {owner: heroGame.scenario}
        );
        const heroReveal = new RevealEncounterEffect({
            match: heroGame.match,
            selectedTarget: heroTreachery,
        });
        await heroTreachery.abilities[1].resolveAbility({
            card: heroTreachery,
            match: heroGame.match,
            player: heroPlayer,
            reveal: heroReveal,
        });

        assert.equal(heroSide.damage, initialDamage);
        assert.equal(heroReveal.surge, true);
    });

    test('all configured abilities compile to a single runnable effect', async () => {
        const {factory, record} = await createGame();
        const cardConfigs = [
            ...record.config.cards.map(({card}) => card),
            ...record.config.villains,
            ...record.config.expertVillains,
            ...record.config.mainSchemes.flat(),
        ];

        for (const config of cardConfigs) {
            const card = factory.cardsFactory.createGameCardFromConfig(
                structuredClone(config)
            );
            const sides = card.sides.length ? card.sides : [card];

            for (const side of sides) {
                const abilities = [...side.abilities, side.boostAbility].filter(Boolean);
                for (const ability of abilities) {
                    if (ability.effect) {
                        assert.equal(Array.isArray(ability.effect), false);
                        assert.equal(typeof ability.effect.canRun, 'function');
                    }
                }
            }
        }
    });

    test('stage 1B searches for a Spell Environment for each player, places it, and shuffles the discard pile', async () => {
        const {match, players, scenario} = await createGame({playerCount: 2});
        const mainScheme = scenario.gameZone.currentScheme;
        const whenRevealed = mainScheme.currentSide.abilities[0];
        const discardedCardDialogs = [];
        const environmentEntryDialogs = [];
        match.openDialog = async ({dialogType, title, data}) => {
            if (dialogType === DIALOG_REVEAL_CARDS) {
                discardedCardDialogs.push({title, cards: data.cards});
            }
            if (dialogType === DIALOG_ENCOUNTERS_REVEAL) {
                environmentEntryDialogs.push({
                    title,
                    card: data.card,
                    isInPlay: players.some(player =>
                        player.gameZone.cards.some(({id}) => id === data.card.id)),
                });
            }

            return {};
        };

        await whenRevealed.resolveAbility({
            card: mainScheme.currentSide,
            match,
            player: players[0],
        });

        for (const player of players) {
            const environments = player.gameZone.cards.filter(card =>
                card.isEnvironment && card.traits.includes(TRAIT_SPELL));
            assert.equal(environments.length, 1);
            assert.equal(environments[0].controller, player);
            assert.equal(environments[0].counters, SPELL_COUNTERS[environments[0].name]);
        }
        assert.ok(!scenario.gameZone.cards.some(card =>
            card.isEnvironment && card.traits.includes(TRAIT_SPELL)));
        assert.equal(scenario.deck.discardPile.length, 0);
        const searchDialogs = discardedCardDialogs.filter(({title}) =>
            title === 'Cartas descartadas');
        assert.equal(searchDialogs.length, players.length);
        assert.ok(searchDialogs.every(({cards}) => cards.length > 0));
        assert.equal(environmentEntryDialogs.length, players.length);
        assert.ok(environmentEntryDialogs.every(({title}) =>
            title === 'Hechizo que entra en juego'));
        assert.ok(environmentEntryDialogs.every(({isInPlay}) => isInPlay));
        const shownCardIds = new Set(searchDialogs.flatMap(({cards}) =>
            cards.map(({id}) => id)));
        const entryCardIds = new Set(environmentEntryDialogs.map(({card}) => card.id));
        for (const player of players) {
            const spell = player.gameZone.cards.find(card =>
                card.isEnvironment && card.traits.includes(TRAIT_SPELL));
            assert.ok(shownCardIds.has(spell.id));
            assert.ok(entryCardIds.has(spell.id));
        }
    });

    test('stage 2A shuffles before its search and Villain II puts a Spell into each player area', async () => {
        const stage2Game = await createGame();
        const {
            factory: stage2Factory,
            match: stage2Match,
            players: [stage2Player],
            record: stage2Record,
            scenario: stage2Scenario,
        } = stage2Game;
        const stage2ASide = stage2Factory.cardsFactory.createGameCardFromConfig(
            structuredClone(stage2Record.config.mainSchemes[1][0])
        );
        const discardedSpell = stage2Scenario.deck.cards.find(card =>
            card.isEnvironment && card.traits.includes(TRAIT_SPELL));
        stage2Scenario.deck.cards = [];
        stage2Scenario.deck.knownCards = [];
        stage2Scenario.deck.discardPile = [discardedSpell];
        const stage2DiscardDialogs = [];
        const stage2EnvironmentEntryDialogs = [];
        stage2Match.openDialog = async ({dialogType, title, data}) => {
            if (dialogType === DIALOG_REVEAL_CARDS) {
                stage2DiscardDialogs.push({title, cards: data.cards});
            }
            if (dialogType === DIALOG_ENCOUNTERS_REVEAL) {
                stage2EnvironmentEntryDialogs.push({
                    title,
                    card: data.card,
                    isInPlay: stage2Player.gameZone.cards.some(({id}) =>
                        id === data.card.id),
                });
            }

            return {};
        };

        await stage2ASide.abilities[0].resolveAbility({
            card: stage2ASide,
            match: stage2Match,
            player: stage2Player,
        });

        assert.ok(stage2Player.gameZone.cards.includes(discardedSpell));
        assert.equal(discardedSpell.controller, stage2Player);
        assert.equal(discardedSpell.counters, SPELL_COUNTERS[discardedSpell.name]);
        assert.equal(stage2Scenario.deck.discardPile.length, 0);
        const stage2SearchDialogs = stage2DiscardDialogs.filter(({title}) =>
            title === 'Cartas descartadas');
        assert.equal(stage2SearchDialogs.length, 1);
        assert.ok(stage2SearchDialogs[0].cards.length > 0);
        assert.ok(stage2SearchDialogs[0].cards.some(({id}) =>
            id === discardedSpell.id));
        assert.equal(stage2EnvironmentEntryDialogs.length, 1);
        assert.equal(stage2EnvironmentEntryDialogs[0].title, 'Hechizo que entra en juego');
        assert.equal(stage2EnvironmentEntryDialogs[0].card.id, discardedSpell.id);
        assert.equal(stage2EnvironmentEntryDialogs[0].isInPlay, true);

        const revealGame = await createGame({playerCount: 2});
        const {
            factory,
            match,
            players,
            record,
            scenario,
        } = revealGame;
        const villainII = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(record.config.villains[1])
        );
        const spells = scenario.deck.cards.filter(card =>
            card.isEnvironment && card.traits.includes(TRAIT_SPELL)).slice(0, 2);
        scenario.deck.cards = spells.slice();
        scenario.deck.knownCards = spells.slice();
        const discardedCardDialogs = [];
        const environmentEntryDialogs = [];
        match.openDialog = async ({dialogType, title, data}) => {
            if (dialogType === DIALOG_REVEAL_CARDS) {
                discardedCardDialogs.push({title, cards: data.cards});
            }
            if (dialogType === DIALOG_ENCOUNTERS_REVEAL) {
                environmentEntryDialogs.push({
                    title,
                    card: data.card,
                    isInPlay: players.some(player =>
                        player.gameZone.cards.some(({id}) => id === data.card.id)),
                });
            }

            return {};
        };

        await villainII.abilities[1].resolveAbility({
            card: villainII,
            match,
            player: players[0],
        });

        const placedSpells = [];
        for (const player of players) {
            const environments = player.gameZone.cards.filter(card =>
                card.isEnvironment && card.traits.includes(TRAIT_SPELL));
            assert.equal(environments.length, 1);
            assert.equal(environments[0].counters, SPELL_COUNTERS[environments[0].name]);
            placedSpells.push(environments[0]);
        }
        assert.ok(placedSpells.every(card => spells.includes(card)));
        assert.ok(spells.every(card => placedSpells.includes(card)));
        assert.equal(discardedCardDialogs.length, players.length);
        assert.ok(discardedCardDialogs.every(({title, cards}) =>
            title === 'Cartas descartadas' && cards.length > 0));
        const shownCardIds = new Set(discardedCardDialogs.flatMap(({cards}) =>
            cards.map(({id}) => id)));
        const entryCardIds = new Set(environmentEntryDialogs.map(({card}) => card.id));
        assert.equal(environmentEntryDialogs.length, players.length);
        assert.ok(environmentEntryDialogs.every(({title}) =>
            title === 'Hechizo que entra en juego'));
        assert.ok(environmentEntryDialogs.every(({isInPlay}) => isInPlay));
        assert.ok(placedSpells.every(card => shownCardIds.has(card.id)));
        assert.ok(placedSpells.every(card => entryCardIds.has(card.id)));
    });

    test('a Spell revealed from the encounter deck moves from the shared scenario zone to the revealing player', async () => {
        const {factory, players, record, scenario} = await createGame();
        const [player] = players;
        const config = structuredClone(record.config.cards[0].card);
        delete config.params.keywords[KEYWORD_SURGE];
        const spell = factory.cardsFactory.createGameCardFromConfig(
            config,
            {index: nextTestCardIndex++}
        );
        spell.owner = scenario;
        scenario.deck.cards = [spell];
        scenario.deck.knownCards = [spell];

        await player.revealEncounterCard(spell);

        assert.equal(spell.controller, player);
        assert.equal(spell.counters, SPELL_COUNTERS[spell.name]);
        assert.equal(player.gameZone.cards.includes(spell), true);
        assert.equal(scenario.gameZone.cards.includes(spell), false);
        assert.equal(scenario.deck.cards.includes(spell), false);
    });

    test('Villain activations offer only Spell Environments with counters in the affected player area', async () => {
        const {factory, match, players, record, scenario} = await createGame({
            playerCount: 2,
        });
        const [player, otherPlayer] = players;
        const villain = scenario.gameZone.currentVillain;
        const counterRemovalAbility = villain.abilities.find(({effect}) =>
            effect instanceof RemoveCountersEffect);
        assert.ok(counterRemovalAbility);
        assert.equal(counterRemovalAbility.effect.target, TARGET_ALL_CARDS);
        assert.equal(
            counterRemovalAbility.effect.cardsSource,
            'player.gameZone.cards'
        );
        assert.equal(counterRemovalAbility.effect.chooseOrder, true);
        assert.deepEqual(counterRemovalAbility.effect.condition, {
            isEnvironment: true,
            traits: TRAIT_SPELL,
            counters: '>0',
        });
        const spellConfig = record.config.cards[0].card;
        const spell = await addEnvironment({
            config: spellConfig,
            factory,
            player,
            scenario,
            counters: 2,
        });
        const otherSpell = await addEnvironment({
            config: spellConfig,
            factory,
            player: otherPlayer,
            scenario,
            counters: 2,
        });
        const emptySpell = await addEnvironment({
            config: spellConfig,
            factory,
            player,
            scenario,
            counters: 0,
        });
        const nonSpellConfig = structuredClone(spellConfig);
        nonSpellConfig.params.traits = [];
        const modifiedSpell = await addEnvironment({
            config: nonSpellConfig,
            factory,
            player,
            scenario,
            counters: 2,
        });
        modifiedSpell.getEffectiveTraits = async () => [TRAIT_SPELL];
        const nonSpell = await addEnvironment({
            config: nonSpellConfig,
            factory,
            player,
            scenario,
            counters: 2,
        });
        const spellUpgrade = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_UPGRADE,
            params: {
                name: 'Mejora de prueba',
                set: SET,
                image: `scenarios/${SET}/test-spell-upgrade.png`,
                cost: 0,
                traits: [TRAIT_SPELL],
            },
        }, {index: nextTestCardIndex++});
        spellUpgrade.owner = player;
        spellUpgrade.controller = player;
        player.gameZone.addToGameZone(spellUpgrade);
        await spellUpgrade.initTriggers({player});
        const selectionOffers = [];
        match.openDialog = async ({dialogType, data}) => {
            if (dialogType === DIALOG_SELECT_CARD) {
                selectionOffers.push(data.cards.map(({id}) => id));

                return {selected: [data.cards[0]]};
            }
            if (dialogType === DIALOG_USE_CARD) {
                return {selected: {id: data.cards[0].id}};
            }

            return {};
        };

        for (const isAttack of [true, false]) {
            await match.trigger(
                PRIORITY_FORCED_INTERRUPT,
                [TRIGGER_VILLAIN_ACTIVATES],
                {
                    card: villain,
                    effect: {
                        character: villain,
                        isAttack,
                    },
                    match,
                    player,
                }
            );
        }

        assert.deepEqual(selectionOffers, [
            [spell.id, modifiedSpell.id],
            [spell.id, modifiedSpell.id],
        ]);
        assert.equal(player.gameZone.cards.includes(spell), false);
        assert.equal(player.gameZone.cards.includes(modifiedSpell), false);
        assert.equal(scenario.deck.discardPile.includes(spell), true);
        assert.equal(scenario.deck.discardPile.includes(modifiedSpell), true);
        assert.equal(nonSpell.counters, 2);
        assert.equal(otherSpell.counters, 2);
        assert.equal(player.gameZone.cards.includes(emptySpell), true);
        assert.equal(emptySpell.counters, 0);
        assert.equal(player.gameZone.cards.includes(spellUpgrade), true);
    });

    test('an any-target counter removal selects only one eligible Spell Environment', async () => {
        const {factory, match, players, record, scenario} = await createGame();
        const [player] = players;
        const firstSpell = await addEnvironment({
            config: record.config.cards[0].card,
            factory,
            player,
            scenario,
            counters: 2,
        });
        const secondSpell = await addEnvironment({
            config: record.config.cards[1].card,
            factory,
            player,
            scenario,
            counters: 2,
        });
        const targetSelections = [];
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_SELECT_TARGET) {
                targetSelections.push(dialog);

                return {selected: {id: secondSpell.id}};
            }

            return {};
        };
        const effect = new RemoveCountersEffect({
            count: 1,
            condition: {
                isEnvironment: true,
                traits: TRAIT_SPELL,
                counters: '>0',
            },
            match,
            source: 'player.gameZone.cards',
            target: TARGET_SOURCE,
        });

        await effect.runEffect({match, player});

        assert.equal(targetSelections.length, 1);
        assert.deepEqual(
            [firstSpell.counters, secondSpell.counters],
            [2, 1]
        );
    });

    test('chooses a Spell, shows its forced response, then resolves the last Spell without a choice dialog', async () => {
        const {factory, match, players, record, scenario} = await createGame();
        const [player] = players;
        const firstSpell = await addEnvironment({
            config: record.config.cards[0].card,
            factory,
            player,
            scenario,
            counters: 1,
        });
        const secondSpell = await addEnvironment({
            config: record.config.cards[1].card,
            factory,
            player,
            scenario,
            counters: 1,
        });
        const removalOrder = [];
        for (const spell of [firstSpell, secondSpell]) {
            const removeCounters = spell.removeCounters.bind(spell);
            spell.removeCounters = count => {
                removalOrder.push(spell);
                removeCounters(count);
            };
        }
        const dialogs = [];
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_SELECT_CARD) {
                dialogs.push(dialog);

                return {selected: [{id: secondSpell.id}]};
            }

            dialogs.push(dialog);

            if (dialog.dialogType === DIALOG_USE_CARD) {
                return {selected: {id: dialog.data.cards[0].id}};
            }

            return {};
        };
        const villain = scenario.gameZone.currentVillain;

        await match.trigger(
            PRIORITY_FORCED_INTERRUPT,
            [TRIGGER_VILLAIN_ACTIVATES],
            {
                card: villain,
                effect: {
                    character: villain,
                    isAttack: true,
                },
                match,
                player,
            }
        );

        const selectionDialogs = dialogs.filter(({dialogType}) =>
            dialogType === DIALOG_SELECT_CARD);
        const resolutionDialogs = dialogs.filter(({dialogType}) =>
            dialogType === DIALOG_USE_CARD);
        assert.equal(selectionDialogs.length, 1);
        assert.equal(
            selectionDialogs[0].title,
            'Elige el próximo Hechizo al que quitar un contador'
        );
        assert.equal(selectionDialogs[0].data.showCounters, true);
        assert.deepEqual(
            selectionDialogs[0].data.cards.map(({id}) => id),
            [firstSpell.id, secondSpell.id]
        );
        assert.deepEqual(
            selectionDialogs[0].data.cards.map(({counters}) => counters),
            [1, 1]
        );
        assert.deepEqual(
            resolutionDialogs.map(({data}) => data.cards[0].id),
            [secondSpell.id, firstSpell.id]
        );
        assert.deepEqual(
            resolutionDialogs.map(({data}) => data.cards[0].name),
            [secondSpell.name, firstSpell.name]
        );
        assert.deepEqual(removalOrder, [secondSpell, firstSpell]);
        assert.equal(firstSpell.isInPlay, false);
        assert.equal(secondSpell.isInPlay, false);
        assert.equal(scenario.deck.discardPile.includes(firstSpell), true);
        assert.equal(scenario.deck.discardPile.includes(secondSpell), true);
    });

    test('each Spell Environment discards itself and resolves its last-counter effect', async () => {
        const {factory, match, players, record, scenario} = await createGame();
        const [player] = players;
        const testUpgrade = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_UPGRADE,
            params: {
                name: 'Mejora de prueba',
                set: SET,
                image: `scenarios/${SET}/test-upgrade.png`,
                cost: 0,
            },
        });
        testUpgrade.owner = player;
        testUpgrade.controller = player;
        player.gameZone.addToGameZone(testUpgrade);

        const testAlly = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Aliado de prueba',
                set: SET,
                image: `scenarios/${SET}/test-ally.png`,
                cost: 0,
                attack: 1,
                thwart: 1,
                hitPoints: 5,
            },
        });
        testAlly.owner = player;
        testAlly.controller = player;
        player.gameZone.addToGameZone(testAlly);

        const handCard = {
            id: 'random-hand-card',
            toObj() {
                return {id: this.id};
            },
        };
        const discardedHandCards = [];
        const cardsAddedToDiscardPile = [];
        player.hand.cards.push(handCard);
        player.hand.discardRandom = async () => handCard;
        player.hand.discardHand = async card => {
            player.hand.cards = player.hand.cards.filter(
                handCardInHand => handCardInHand !== card
            );
            discardedHandCards.push(card);
        };
        player.hand.refresh = async () => {};
        player.deck.discard = async card => cardsAddedToDiscardPile.push(card);
        player.deck.refresh = async () => {};

        for (const {card: config} of record.config.cards.filter(({card}) =>
            card.type === CARD_TYPE_ENVIRONMENT)) {
            const environment = await addEnvironment({
                config,
                factory,
                player,
                scenario,
                counters: 1,
            });
            const removeCounter = new RemoveCountersEffect({
                count: 1,
                match,
                refreshTarget: false,
                selectedTarget: environment,
                target: TARGET_CARD,
            });
            await removeCounter.runEffect({
                card: environment,
                match,
                player,
            });

            assert.equal(environment.isInPlay, false, environment.name);
            assert.equal(player.gameZone.cards.includes(environment), false);
            assert.equal(scenario.deck.discardPile.includes(environment), true);
        }

        assert.equal(player.superhero.damage, 6);
        assert.equal(player.superhero.isConfused, true);
        assert.equal(player.superhero.isStunned, true);
        assert.equal(testUpgrade.exhausted, true);
        assert.equal(testAlly.damage, 2);
        assert.deepEqual(discardedHandCards, [handCard]);
        assert.deepEqual(cardsAddedToDiscardPile, [handCard]);
    });
});
