import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_ACTION,
    ABILITY_WHEN_DEFEATED,
    ABILITY_WHEN_REVEALED,
    CALC_ATTACK,
    CALC_SCHEME,
    CARD_TYPE_ALLY,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_EVENT,
    CARD_TYPE_RESOURCE,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    DIALOG_ACTIVATE,
    DIALOG_ACCELERATE,
    DIALOG_DISCARD_ORDER,
    DIALOG_PAY_COST,
    DIALOG_SELECT_TARGET,
    EFFECT_ACTIVATE,
    EFFECT_ADD_KEYWORD,
    EFFECT_CHAINED,
    EFFECT_DEFEAT,
    EFFECT_DELAYED,
    EFFECT_DISCARD_GAME,
    EFFECT_DRAW_CARD,
    EFFECT_DO_IF,
    EFFECT_FOR_EACH,
    EFFECT_HEAL,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MODIFY_ACTIVATION,
    EFFECT_PLACE_DAMAGE,
    EFFECT_SIMULTANEOUS,
    EFFECT_SPEND,
    EFFECT_TAKE_DAMAGE,
    EFFECT_TOUGH,
    KEYWORD_HINDER,
    KEYWORD_OVERKILL,
    KEYWORD_PIERCING,
    KEYWORD_RANGED,
    KEYWORD_RETALIATE,
    MATCH_END_REASON_SCENARIO_FAILED,
    MATCH_END_REASON_VILLAIN_DEFEATED,
    PHASE_PLAYERS,
    PLACE_SCENARIO_ZONE,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_ATTACHED,
    TARGET_ACTIVATION,
    TARGET_ALL_ENEMIES,
    TARGET_BY_TITLE,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_MAIN_SCHEME,
    TARGET_SCHEME,
    TARGET_SIDE_SCHEME,
    TARGET_THIS,
    TARGET_VILLAIN,
    TARGET_YOU,
    TRAIT_DAMAGED,
    TRAIT_TACTIC,
    TRAIT_WEAPON,
    TRIGGER_ATTACHED_ACTIVATES,
    TRIGGER_ATTACHED_WOULD_ATTACK,
    TRIGGER_CHARACTER_DEFEATED,
    TRIGGER_CHARACTER_GET_RETALIATE,
    TRIGGER_VILLAIN_ATTACKS,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import blackPanther from '../../../mc-data/seed/catalog/heroes/blackpanther.js';
import towerDefense from '../../../mc-data/seed/catalog/scenarios/tower-defense.js';
import armiesOfTitan from '../../../mc-data/seed/catalog/sets/armies-of-titan.js';
import standard from '../../../mc-data/seed/catalog/sets/standard.js';
import {Ability} from '../../src/abilities/core/ability.js';
import {EnemyAttackEffect} from '../../src/effects/enemy-attack-effect.js';
import {EnemySchemeEffect} from '../../src/effects/enemy-scheme-effect.js';
import {PlaceDamageEffect} from '../../src/effects/place-damage-effect.js';
import {PlayPlayersPhaseEffect} from '../../src/effects/play-players-phase-effect.js';
import {PlayVillainPhaseEffect} from '../../src/effects/play-villain-phase-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {RemoveThreatEffect} from '../../src/effects/remove-threat-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

describe('Defender la torre scenario', () => {
    const TOWER_NAME = 'Torre de los Vengadores';
    const TENACIOUS_DEFENSE_NAME = 'Defensa tenaz';
    const MIDNIGHT_LANCE_NAME = 'Lanza de Medianoche';
    const CORVUS_GLAIVE_NAME = 'Guja de Corvus';
    const DIRECT_ASSAULT_NAME = 'Asalto directo';
    const MIDNIGHT_POWER_NAME = 'El poder de Medianoche';
    const CORVUS_CUNNING_NAME = 'La astucia de Corvus';
    const BLOOD_TIES_NAME = 'Lazos de sangre';
    const FIRE_RAIN_NAME = 'Lluvia de fuego';
    const CITY_ATTACKS_NAME = 'Atacan la ciudad';
    const SIEGE_TROOP_NAME = 'Tropa de asedio de la Orden Negra';
    const PROXIMA_NAME = 'Medianoche Próxima';
    const CORVUS_NAME = 'Corvus Glaive';
    const LANDING_SHIP_NAME = 'Nave de desembarco';
    const UNDER_SIEGE_NAME = 'Bajo asedio';
    const THANOS_ARMIES_NAME = 'Los ejércitos de Thanos';

    async function createMatch({
        players = 1,
        expert = false,
        choiceIndex = 0,
    } = {}) {
        const setConfigs = new Map([
            ['standard', standard.config],
            ['armies-of-titan', armiesOfTitan.config],
        ]);
        const match = new Match({
            name: 'tower-defense-test',
            mc: {
                mcSocket: {send() {}},
                data: {
                    async getSetConfig(id) {
                        return setConfigs.get(id);
                    },
                },
            },
        });
        const dialogs = [];
        match.persist = async () => {};
        match.refresh = async () => {};
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            const options = dialog.data?.options || [];
            const selectedOption = options.find(option =>
                option.id === choiceIndex);

            return {
                selected: selectedOption ??
                    options[0] ??
                    dialog.data?.cards?.[0],
            };
        };
        const factory = new MatchFactory(match);
        for (let index = 0; index < players; index++) {
            const player = match.createPlayer({
                name: `Jugador ${index + 1}`,
                initial: index === 0,
                superhero: factory.createSuperhero({
                    ...blackPanther.config,
                    obligation: undefined,
                }),
            });
            player.initPlayer();
            player.superhero.selectedSide = 1;
        }
        match.currentPlayer = match.initialPlayer;

        const scenario = await factory.createScenario(towerDefense.config);
        match.addScenario(scenario);
        await scenario.initScenario([], expert);
        match.initNemesis();
        match.playing = true;

        return {factory, match, dialogs};
    }

    function findInZones(match, name) {
        return match.scenario.zones
            .flatMap(zone => zone.cards)
            .find(card => card.name === name);
    }

    function createDefeatEffect(match, villain) {
        return match.effectsFactory.createEffect({
            type: EFFECT_DEFEAT,
            params: {
                target: TARGET_ENEMY,
                selectedTarget: villain,
            },
        });
    }

    function moveToEncounterDeckTop(match, card) {
        const index = match.scenario.deck.cards.indexOf(card);
        assert.notEqual(index, -1);
        match.scenario.deck.cards.splice(index, 1);
        match.scenario.deck.cards.unshift(card);
    }

    async function resolveVillainActivation(match, player, villain) {
        const effect = player.isHero ?
            new EnemyAttackEffect({
                target: TARGET_YOU,
                player,
                match,
                enemy: villain,
            }) :
            new EnemySchemeEffect({
                target: TARGET_MAIN_SCHEME,
                player,
                match,
                enemy: villain,
            });
        const ability = new Ability({
            effect,
            card: villain,
            match,
        });
        const params = {
            match,
            player,
            ...(!player.isHero ? {
                preselectedTarget: Boolean(effect.selectedTarget),
                selectedTarget: effect.selectedTarget,
            } : {}),
        };

        await ability.resolveAbility(params);

        return ability.effect;
    }

    test('normalizes the scenario and references registered encounter sets', async () => {
        const catalog = await loadCatalog();
        const scenario = catalog.scenarios.find(({_id}) =>
            _id === 'tower-defense');
        const registeredSets = new Set(catalog.sets.map(({_id}) => _id));

        assert.ok(scenario);
        assert.deepEqual(scenario.config.sets, ['standard']);
        assert.deepEqual(scenario.config.defaultSets, ['armies-of-titan']);
        assert.equal(scenario.config.defeatVillainsTogether, true);
        assert.equal(
            scenario.config.sharedScenarioTracksCenterCardName,
            TOWER_NAME
        );
        assert.equal(
            scenario.config.sharedScenarioTracksSideSchemesUnderCenterCard,
            true
        );
        assert.equal(scenario.config.sets.includes(scenario._id), false);
        for (const setId of [
            ...scenario.config.sets,
            ...scenario.config.defaultSets,
        ]) {
            assert.ok(registeredSets.has(setId), `unregistered set: ${setId}`);
        }
        assert.deepEqual(
            scenario.config.cards.map(({count, card}) => ({
                count,
                name: card.params.name,
                image: card.params.image,
            })),
            [
                {
                    count: 4,
                    name: SIEGE_TROOP_NAME,
                    image: 'scenarios/tower-defense/21102.png',
                },
                {
                    count: 1,
                    name: MIDNIGHT_LANCE_NAME,
                    image: 'scenarios/tower-defense/21103.png',
                },
                {
                    count: 1,
                    name: CORVUS_GLAIVE_NAME,
                    image: 'scenarios/tower-defense/21104.png',
                },
                {
                    count: 2,
                    name: DIRECT_ASSAULT_NAME,
                    image: 'scenarios/tower-defense/21105.png',
                },
                {
                    count: 2,
                    name: MIDNIGHT_POWER_NAME,
                    image: 'scenarios/tower-defense/21106.png',
                },
                {
                    count: 2,
                    name: CORVUS_CUNNING_NAME,
                    image: 'scenarios/tower-defense/21107.png',
                },
                {
                    count: 1,
                    name: BLOOD_TIES_NAME,
                    image: 'scenarios/tower-defense/21108.png',
                },
                {
                    count: 2,
                    name: FIRE_RAIN_NAME,
                    image: 'scenarios/tower-defense/21109.png',
                },
                {
                    count: 2,
                    name: CITY_ATTACKS_NAME,
                    image: 'scenarios/tower-defense/21110.png',
                },
            ]
        );
        const imageCodes = scenario.config.cards.map(({card}) =>
            Number(card.params.image.match(/\/(\d+)\./)?.[1]));
        assert.deepEqual(
            imageCodes,
            [21102, 21103, 21104, 21105, 21106, 21107, 21108, 21109, 21110]
        );
        const midnightLance = scenario.config.cards[1];
        assert.equal(midnightLance.card.type, CARD_TYPE_ATTACHMENT);
        assert.equal(midnightLance.card.params.set, scenario._id);
        assert.equal(midnightLance.card.params.unique, true);
        assert.deepEqual(midnightLance.card.params.traits, [TRAIT_WEAPON]);
        assert.equal(midnightLance.card.params.attack, 1);
        assert.deepEqual(midnightLance.card.params.attach, {
            target: TARGET_BY_TITLE,
            title: PROXIMA_NAME,
            locations: [PLACE_SCENARIO_ZONE],
        });
        assert.equal(midnightLance.card.params.boost, 3);
        const [keywordAbility, actionAbility] =
            midnightLance.card.params.abilities;
        assert.equal(keywordAbility.type, ABILITY_CONSTANT);
        assert.equal(keywordAbility.params.trigger, TRIGGER_VILLAIN_ATTACKS);
        assert.deepEqual(keywordAbility.params.condition, {
            'effect.character.name': PROXIMA_NAME,
        });
        assert.deepEqual(keywordAbility.params.effect, {
            type: EFFECT_MODIFY_ATTACK,
            params: {
                target: TARGET_EFFECT,
                modify: {
                    keywords: {
                        [KEYWORD_OVERKILL]: true,
                        [KEYWORD_PIERCING]: true,
                    },
                },
            },
        });
        assert.equal(actionAbility.type, ABILITY_HERO_ACTION);
        assert.deepEqual(actionAbility.params.arrow, {
            type: EFFECT_SIMULTANEOUS,
            params: {
                effects: [
                    {
                        type: EFFECT_TAKE_DAMAGE,
                        params: {target: TARGET_YOU, damage: 1},
                    },
                    {
                        type: EFFECT_SPEND,
                        params: {
                            resources: [RESOURCE_ENERGY, RESOURCE_MENTAL],
                        },
                    },
                ],
            },
        });
        assert.deepEqual(actionAbility.params.effect, {
            type: EFFECT_DISCARD_GAME,
            params: {target: TARGET_THIS},
        });
        const corvusGlaive = scenario.config.cards[2].card;
        assert.equal(corvusGlaive.type, CARD_TYPE_ATTACHMENT);
        assert.equal(corvusGlaive.params.set, scenario._id);
        assert.equal(corvusGlaive.params.unique, true);
        assert.deepEqual(corvusGlaive.params.traits, [TRAIT_WEAPON]);
        assert.equal(corvusGlaive.params.attack, 1);
        assert.deepEqual(corvusGlaive.params.attach, {
            target: TARGET_BY_TITLE,
            title: CORVUS_NAME,
            locations: [PLACE_SCENARIO_ZONE],
        });
        assert.equal(corvusGlaive.params.boost, 3);
        const [retaliateAbility, discardAbility] =
            corvusGlaive.params.abilities;
        assert.equal(retaliateAbility.type, ABILITY_CONSTANT);
        assert.equal(
            retaliateAbility.params.trigger,
            TRIGGER_CHARACTER_GET_RETALIATE
        );
        assert.deepEqual(retaliateAbility.params.triggerParams, {
            target: TARGET_ATTACHED,
        });
        assert.deepEqual(retaliateAbility.params.effect, {
            type: EFFECT_ADD_KEYWORD,
            params: {
                target: TARGET_ATTACHED,
                keyword: {[KEYWORD_RETALIATE]: 1},
            },
        });
        assert.equal(discardAbility.type, ABILITY_HERO_ACTION);
        assert.equal(
            discardAbility.params.name,
            'Sufre 1 de Daño y gasta recursos [e][p] para descartar esta carta'
        );
        assert.deepEqual(discardAbility.params.arrow, {
            type: EFFECT_SIMULTANEOUS,
            params: {
                effects: [
                    {
                        type: EFFECT_TAKE_DAMAGE,
                        params: {target: TARGET_YOU, damage: 1},
                    },
                    {
                        type: EFFECT_SPEND,
                        params: {
                            resources: [RESOURCE_ENERGY, RESOURCE_PHYSICAL],
                        },
                    },
                ],
            },
        });
        assert.deepEqual(discardAbility.params.effect, {
            type: EFFECT_DISCARD_GAME,
            params: {target: TARGET_THIS},
        });
        const directAssaultEntry = scenario.config.cards[3];
        const directAssault = directAssaultEntry.card;
        assert.equal(directAssaultEntry.count, 2);
        assert.equal(directAssault.type, CARD_TYPE_ATTACHMENT);
        assert.equal(directAssault.params.set, scenario._id);
        assert.equal(directAssault.params.unique, undefined);
        assert.deepEqual(directAssault.params.traits, [TRAIT_TACTIC]);
        assert.equal(directAssault.params.attack, 2);
        assert.deepEqual(directAssault.params.attach, {
            target: TARGET_ENEMY,
            condition: {
                isVillain: true,
                not: {
                    id: {
                        operator: 'eq',
                        path: 'match.scenario.villain.id',
                    },
                },
            },
        });
        assert.equal(directAssault.params.boost, 2);
        const [
            rangedInterrupt,
            allyDefeatResponse,
            endOfAttackResponse,
        ] = directAssault.params.abilities;
        assert.equal(rangedInterrupt.type, ABILITY_FORCED_INTERRUPT);
        assert.equal(
            rangedInterrupt.params.trigger,
            TRIGGER_ATTACHED_WOULD_ATTACK
        );
        assert.deepEqual(rangedInterrupt.params.effect, {
            type: EFFECT_MODIFY_ATTACK,
            params: {
                target: TARGET_EFFECT,
                modify: {
                    keywords: {[KEYWORD_RANGED]: true},
                },
            },
        });
        assert.equal(allyDefeatResponse.type, ABILITY_FORCED_RESPONSE);
        assert.equal(
            allyDefeatResponse.params.trigger,
            TRIGGER_CHARACTER_DEFEATED
        );
        assert.deepEqual(allyDefeatResponse.params.triggerParams, {
            characterType: CARD_TYPE_ALLY,
        });
        assert.deepEqual(allyDefeatResponse.params.condition, {
            'effect.activation.effect.isEnemyAttack': true,
            'effect.activation.effect.character.id': {
                operator: 'eq',
                path: 'triggerAbility.card.attachedTo.id',
            },
        });
        assert.deepEqual(allyDefeatResponse.params.effect, {
            type: EFFECT_PLACE_DAMAGE,
            params: {
                target: TARGET_BY_TITLE,
                title: TOWER_NAME,
                locations: [PLACE_SCENARIO_ZONE],
                damage: 3,
            },
        });
        assert.equal(endOfAttackResponse.type, ABILITY_FORCED_RESPONSE);
        assert.equal(
            endOfAttackResponse.params.trigger,
            TRIGGER_ATTACHED_ACTIVATES
        );
        assert.deepEqual(endOfAttackResponse.params.condition, {
            'effect.isAttack': true,
        });
        assert.deepEqual(endOfAttackResponse.params.effect, {
            type: EFFECT_DISCARD_GAME,
            params: {target: TARGET_THIS},
        });
        const midnightPowerEntry = scenario.config.cards[4];
        const midnightPower = midnightPowerEntry.card;
        assert.equal(midnightPowerEntry.count, 2);
        assert.equal(midnightPower.type, CARD_TYPE_TREACHERY);
        assert.equal(midnightPower.params.name, MIDNIGHT_POWER_NAME);
        assert.equal(midnightPower.params.image, 'scenarios/tower-defense/21106.png');
        assert.equal(midnightPower.params.set, scenario._id);
        assert.equal(midnightPower.params.boost, 0);
        assert.equal(midnightPower.params.unique, undefined);
        assert.equal(midnightPower.params.traits, undefined);
        const [whenRevealed] = midnightPower.params.abilities;
        assert.equal(whenRevealed.type, ABILITY_WHEN_REVEALED);
        assert.deepEqual(whenRevealed.params.effect, {
            type: EFFECT_ACTIVATE,
            params: {
                target: TARGET_BY_TITLE,
                title: PROXIMA_NAME,
                locations: [PLACE_SCENARIO_ZONE],
            },
        });
        const boostAbility = midnightPower.params.boostAbility;
        assert.equal(boostAbility.type, ABILITY_BOOST);
        const villainBoost = boostAbility.params.effect;
        assert.equal(villainBoost.type, EFFECT_DO_IF);
        assert.deepEqual(villainBoost.params.condition, {
            'enemyActivation.enemy.isVillain': true,
        });
        const otherVillain = villainBoost.params.effect;
        assert.equal(otherVillain.type, EFFECT_FOR_EACH);
        assert.equal(otherVillain.params.target, TARGET_ALL_ENEMIES);
        assert.deepEqual(otherVillain.params.condition, {
            isVillain: true,
            exclude: 'enemyActivation.enemy',
        });
        const activationModifier = otherVillain.params.effect;
        assert.equal(activationModifier.type, EFFECT_DO_IF);
        assert.deepEqual(activationModifier.params.condition, {
            'enemyActivation.isAttack': true,
        });
        assert.deepEqual(activationModifier.params.effect, {
            type: EFFECT_MODIFY_ACTIVATION,
            params: {
                target: TARGET_ACTIVATION,
                attack: true,
                paramsCalc: {
                    formula: CALC_ATTACK,
                    target: 'forEachTarget',
                },
            },
        });
        assert.deepEqual(activationModifier.params.effectNot, {
            type: EFFECT_MODIFY_ACTIVATION,
            params: {
                target: TARGET_ACTIVATION,
                scheme: true,
                paramsCalc: {
                    formula: CALC_SCHEME,
                    target: 'forEachTarget',
                },
            },
        });
        const [
            corvusCunningEntry,
            bloodTiesEntry,
            fireRainEntry,
            cityAttacksEntry,
        ] = scenario.config.cards.slice(5);
        const corvusCunning = corvusCunningEntry.card;
        assert.equal(corvusCunningEntry.count, 2);
        assert.equal(corvusCunning.type, CARD_TYPE_TREACHERY);
        assert.equal(corvusCunning.params.name, CORVUS_CUNNING_NAME);
        assert.equal(corvusCunning.params.image, 'scenarios/tower-defense/21107.png');
        assert.equal(corvusCunning.params.set, scenario._id);
        assert.equal(corvusCunning.params.boost, 0);
        assert.deepEqual(corvusCunning.params.abilities[0].params.effect, {
            type: EFFECT_ACTIVATE,
            params: {
                target: TARGET_BY_TITLE,
                title: CORVUS_NAME,
                locations: [PLACE_SCENARIO_ZONE],
            },
        });
        assert.deepEqual(
            corvusCunning.params.boostAbility.params.effect,
            midnightPower.params.boostAbility.params.effect
        );

        const bloodTies = bloodTiesEntry.card;
        assert.equal(bloodTiesEntry.count, 1);
        assert.equal(bloodTies.type, CARD_TYPE_TREACHERY);
        assert.equal(bloodTies.params.name, BLOOD_TIES_NAME);
        assert.equal(bloodTies.params.image, 'scenarios/tower-defense/21108.png');
        assert.equal(bloodTies.params.set, scenario._id);
        assert.equal(bloodTies.params.boost, 0);
        const revealedBloodTies = bloodTies.params.abilities[0].params.effect;
        assert.equal(revealedBloodTies.type, EFFECT_CHAINED);
        assert.deepEqual(
            revealedBloodTies.params.effects.map(({type}) => type),
            [EFFECT_HEAL, EFFECT_TOUGH]
        );
        assert.equal(
            revealedBloodTies.params.effects[0].params.damage,
            2
        );
        assert.deepEqual(
            revealedBloodTies.params.effects[0].params.condition,
            {isVillain: true}
        );
        assert.equal(
            revealedBloodTies.params.effects[1].params.target,
            TARGET_ALL_ENEMIES
        );
        assert.deepEqual(
            revealedBloodTies.params.effects[1].params.condition,
            {isVillain: true}
        );
        const bloodTiesBoost =
            bloodTies.params.boostAbility.params.effect;
        assert.equal(bloodTiesBoost.type, EFFECT_SIMULTANEOUS);
        assert.equal(bloodTiesBoost.params.target, TARGET_VILLAIN);
        assert.deepEqual(
            bloodTiesBoost.params.effects.map(({type, params}) =>
                [type, params.target]),
            [
                [EFFECT_HEAL, TARGET_VILLAIN],
                [EFFECT_TOUGH, TARGET_VILLAIN],
            ]
        );

        const fireRain = fireRainEntry.card;
        assert.equal(fireRainEntry.count, 2);
        assert.equal(fireRain.type, CARD_TYPE_TREACHERY);
        assert.equal(fireRain.params.name, FIRE_RAIN_NAME);
        assert.equal(fireRain.params.image, 'scenarios/tower-defense/21109.png');
        assert.equal(fireRain.params.set, scenario._id);
        assert.equal(fireRain.params.boost, 1);
        assert.deepEqual(fireRain.params.abilities[0].params.effect, {
            type: EFFECT_PLACE_DAMAGE,
            params: {
                target: TARGET_BY_TITLE,
                title: TOWER_NAME,
                locations: [PLACE_SCENARIO_ZONE],
                damage: 3,
            },
        });
        const fireRainBoost = fireRain.params.boostAbility.params.effect;
        assert.equal(fireRainBoost.type, EFFECT_DELAYED);
        assert.equal(fireRainBoost.params.target, TARGET_ACTIVATION);
        assert.deepEqual(
            fireRainBoost.params.effect.params.condition,
            {
                'effect.isAttack': true,
                'effect.attacked.isAlly': true,
                'effect.attacked.isInPlay': false,
            }
        );

        const cityAttacks = cityAttacksEntry.card;
        assert.equal(cityAttacksEntry.count, 2);
        assert.equal(cityAttacks.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.equal(cityAttacks.params.name, CITY_ATTACKS_NAME);
        assert.equal(cityAttacks.params.image, 'scenarios/tower-defense/21110.png');
        assert.equal(cityAttacks.params.set, scenario._id);
        assert.equal(cityAttacks.params.boost, 2);
        assert.equal(cityAttacks.params.startingThreat, 2);
        assert.deepEqual(cityAttacks.params.keywords, {
            [KEYWORD_HINDER]: [1, true],
        });
        assert.deepEqual(cityAttacks.params.icons, {crisis: true});
        assert.deepEqual(cityAttacks.params.abilities[0], {
            type: ABILITY_WHEN_DEFEATED,
            params: {
                effect: {
                    type: EFFECT_DRAW_CARD,
                    params: {
                        target: TARGET_YOU,
                        count: 1,
                    },
                },
            },
        });
        assert.deepEqual(
            scenario.config.villains.map(({params}) =>
                [params.name, params.stage]),
            [
                [PROXIMA_NAME, 1],
                [PROXIMA_NAME, 2],
                [CORVUS_NAME, 1],
                [CORVUS_NAME, 2],
            ]
        );
        assert.deepEqual(
            scenario.config.expertVillains.map(({params}) =>
                [params.name, params.stage]),
            [
                [PROXIMA_NAME, 2],
                [PROXIMA_NAME, 3],
                [CORVUS_NAME, 2],
                [CORVUS_NAME, 3],
            ]
        );
    });

    test('includes exactly one Lanza de Medianoche copy in the encounter deck', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const copies = [
            ...match.scenario.deck.cards,
            ...match.scenario.deck.discardPile,
            ...match.scenario.apart,
            ...match.scenario.zones.flatMap(({cards}) => cards),
        ].filter(card => card.name === MIDNIGHT_LANCE_NAME);

        assert.equal(copies.length, 1);
        assert.ok(match.scenario.deck.cards.includes(copies[0]));
    });

    test('includes exactly one Guja de Corvus copy in the encounter deck', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const copies = [
            ...match.scenario.deck.cards,
            ...match.scenario.deck.discardPile,
            ...match.scenario.apart,
            ...match.scenario.zones.flatMap(({cards}) => cards),
        ].filter(card => card.name === CORVUS_GLAIVE_NAME);

        assert.equal(copies.length, 1);
        assert.ok(match.scenario.deck.cards.includes(copies[0]));
    });

    test('includes exactly two Asalto directo copies in the encounter deck', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const copies = [
            ...match.scenario.deck.cards,
            ...match.scenario.deck.discardPile,
            ...match.scenario.apart,
            ...match.scenario.zones.flatMap(({cards}) => cards),
        ].filter(card => card.name === DIRECT_ASSAULT_NAME);

        assert.equal(copies.length, 2);
        assert.ok(copies.every(card =>
            match.scenario.deck.cards.includes(card)));
    });

    test('includes exactly two El poder de Medianoche copies in the encounter deck', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const copies = [
            ...match.scenario.deck.cards,
            ...match.scenario.deck.discardPile,
            ...match.scenario.apart,
            ...match.scenario.zones.flatMap(({cards}) => cards),
        ].filter(card => card.name === MIDNIGHT_POWER_NAME);

        assert.equal(copies.length, 2);
        assert.ok(copies.every(card =>
            match.scenario.deck.cards.includes(card)));
    });

    test('includes the new cards in their configured counts and scenario creation total', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const allCards = [
            ...match.scenario.deck.cards,
            ...match.scenario.deck.discardPile,
            ...match.scenario.apart,
            ...match.scenario.zones.flatMap(({cards}) => cards),
        ];
        const expectedCopies = [
            [CORVUS_CUNNING_NAME, 2],
            [BLOOD_TIES_NAME, 1],
            [FIRE_RAIN_NAME, 2],
            [CITY_ATTACKS_NAME, 2],
        ];

        for (const [name, count] of expectedCopies) {
            const copies = allCards.filter(card => card.name === name);

            assert.equal(copies.length, count, `${name} copy count`);
            assert.ok(copies.every(card =>
                match.scenario.deck.cards.includes(card)));
        }

        const countCopies = entries => entries.reduce(
            (total, {count}) => total + count,
            0
        );
        assert.equal(
            match.scenario.scenarioCards.length,
            countCopies(towerDefense.config.cards) +
                countCopies(standard.config.cards) +
                countCopies(armiesOfTitan.config.cards)
        );
    });

    test('La astucia de Corvus activates Corvus against the player', async () => {
        const {match, dialogs} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const player = match.initialPlayer;
        const card = match.scenario.deck.cards.find(encounterCard =>
            encounterCard.name === CORVUS_CUNNING_NAME);
        match.drawEncounterCards = async () => [];

        assert.ok(card);
        assert.ok(card.abilities.every(ability =>
            typeof ability.effect?.canRun === 'function'));
        await new RevealEncounterEffect({
            card,
            fromEncounterDeck: true,
            match,
        }).runEffect({match, player});

        const activation = dialogs.findLast(({dialogType, data}) =>
            dialogType === DIALOG_ACTIVATE &&
            data?.character?.name === CORVUS_NAME);

        assert.ok(activation);
        assert.equal(
            activation.data.target.name,
            player.superhero.currentSide.name
        );
    });

    test('La astucia de Corvus adds the other Villain ATK to Corvus during activation', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const player = match.initialPlayer;
        const [proximaZone, corvusZone] = match.scenario.zones;
        const proxima = proximaZone.currentVillain;
        const corvus = corvusZone.currentVillain;
        const otherVillainAttack = await proxima.getAttackValue({player});
        const card = match.scenario.deck.cards.find(encounterCard =>
            encounterCard.name === CORVUS_CUNNING_NAME);

        moveToEncounterDeckTop(match, card);

        const activation = await resolveVillainActivation(
            match,
            player,
            corvus
        );

        assert.equal(activation.modifyAttack, otherVillainAttack);
        assert.ok(match.scenario.deck.discardPile.includes(card));
    });

    test('Lazos de sangre heals and gives Tough to every Villain when revealed', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const player = match.initialPlayer;
        const [proximaZone, corvusZone] = match.scenario.zones;
        const proxima = proximaZone.currentVillain;
        const corvus = corvusZone.currentVillain;
        const card = match.scenario.deck.cards.find(encounterCard =>
            encounterCard.name === BLOOD_TIES_NAME);
        proxima.damage = 2;
        corvus.damage = 2;

        await new RevealEncounterEffect({
            card,
            fromEncounterDeck: true,
            match,
        }).runEffect({match, player});

        assert.equal(proxima.damage, 0);
        assert.equal(corvus.damage, 0);
        assert.equal(proxima.tough, 1);
        assert.equal(corvus.tough, 1);
    });

    test('Lazos de sangre Boost only heals and gives Tough to the active Villain', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const player = match.initialPlayer;
        const [proximaZone, corvusZone] = match.scenario.zones;
        const proxima = proximaZone.currentVillain;
        const corvus = corvusZone.currentVillain;
        const card = match.scenario.deck.cards.find(encounterCard =>
            encounterCard.name === BLOOD_TIES_NAME);
        assert.equal(corvus.tough, 0);
        proxima.damage = 2;
        corvus.damage = 2;
        player.superhero.selectedSide = 0;
        moveToEncounterDeckTop(match, card);

        const activation = await resolveVillainActivation(
            match,
            player,
            corvus
        );

        assert.ok(activation.boostCards.includes(card));
        assert.equal(corvus.damage, 0);
        assert.equal(corvus.tough, 1);
        assert.equal(proxima.damage, 2);
        assert.equal(proxima.tough, 0);
    });

    test('Lluvia de fuego damages the Tower when revealed and only when its attack defeats an Ally', async () => {
        const resolveBoostAttack = async ({hitPoints, revealCard}) => {
            const {factory, match} = await createMatch({
                players: 2,
                choiceIndex: 1,
            });
            const player = match.initialPlayer;
            const tower = findInZones(match, TOWER_NAME);

            if (revealCard) {
                const revealedCard = match.scenario.deck.cards.find(card =>
                    card.name === FIRE_RAIN_NAME);
                const towerDamageBeforeReveal = tower.damage;
                await new RevealEncounterEffect({
                    card: revealedCard,
                    fromEncounterDeck: true,
                    match,
                }).runEffect({match, player});
                assert.equal(tower.damage, towerDamageBeforeReveal + 3);
            }

            const boostCard = match.scenario.deck.cards.find(card =>
                card.name === FIRE_RAIN_NAME);
            const corvus = match.scenario.zones.find(zone =>
                zone.currentVillain.name === CORVUS_NAME).currentVillain;
            const ally = factory.cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_ALLY,
                params: {
                    name: 'Aliado de prueba',
                    hitPoints,
                    attack: 0,
                    thwart: 0,
                },
            }, {owner: player});
            ally.controller = player;
            ally.refresh = async () => {};
            player.gameZone.addToGameZone(ally);
            moveToEncounterDeckTop(match, boostCard);
            const towerDamageBeforeAttack = tower.damage;
            const attack = new EnemyAttackEffect({
                enemy: corvus,
                match,
                selectedTarget: player,
            });
            attack.defense = async () => {
                attack.defender = ally;
            };
            attack.getCharacterDialogData = async () => ({});

            await attack.runEffect({match, player});

            return {ally, tower, towerDamageBeforeAttack};
        };

        const defeatedAlly = await resolveBoostAttack({
            hitPoints: 1,
            revealCard: true,
        });
        assert.equal(defeatedAlly.ally.isInPlay, false);
        assert.equal(
            defeatedAlly.tower.damage,
            defeatedAlly.towerDamageBeforeAttack + 3
        );

        const survivingAlly = await resolveBoostAttack({
            hitPoints: 10,
            revealCard: false,
        });
        assert.equal(survivingAlly.ally.isInPlay, true);
        assert.equal(
            survivingAlly.tower.damage,
            survivingAlly.towerDamageBeforeAttack
        );
    });

    test('Atacan la ciudad adds Hinder threat, blocks main-scheme removal, and rewards its defeater', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const [otherPlayer, player] = match.players;
        const card = match.scenario.deck.cards.find(encounterCard =>
            encounterCard.name === CITY_ATTACKS_NAME);

        await new RevealEncounterEffect({
            card,
            fromEncounterDeck: true,
            match,
        }).runEffect({match, player});

        const cityAttacks = findInZones(match, CITY_ATTACKS_NAME);
        const cityZone = match.scenario.zones.find(zone =>
            zone.cards.includes(cityAttacks));
        const otherZone = match.scenario.zones.find(zone =>
            zone !== cityZone);
        const mainScheme = cityZone.currentScheme.currentSide;
        const otherMainScheme = otherZone.currentScheme.currentSide;
        const mainSchemeThreatBefore = mainScheme.threat;
        const otherMainSchemeThreatBefore = otherMainScheme.threat;
        assert.equal(cityAttacks.threat, 4);
        assert.equal(cityAttacks.hasCrisis, true);
        assert.equal(cityZone.hasCrisis, true);

        const blockedRemoval = new RemoveThreatEffect({
            target: TARGET_MAIN_SCHEME,
            selectedTarget: mainScheme,
            threat: 1,
            match,
        });
        assert.equal(await blockedRemoval.canRun({match, player}), false);
        assert.equal(mainScheme.threat, mainSchemeThreatBefore);

        const blockedOtherRemoval = new RemoveThreatEffect({
            target: TARGET_SCHEME,
            selectedTarget: otherMainScheme,
            threat: 1,
            match,
        });
        assert.equal(otherMainScheme.canRemoveThreat({player}), false);
        assert.equal(
            await blockedOtherRemoval.canRun({match, player}),
            false
        );
        assert.equal(
            otherMainScheme.threat,
            otherMainSchemeThreatBefore
        );

        const playerHandBefore = player.hand.cards.length;
        const otherPlayerHandBefore = otherPlayer.hand.cards.length;
        await new RemoveThreatEffect({
            target: TARGET_SIDE_SCHEME,
            selectedTarget: cityAttacks,
            threat: cityAttacks.threat,
            match,
        }).runEffect({match, player});

        assert.equal(cityAttacks.isInPlay, false);
        assert.equal(otherMainScheme.canRemoveThreat({player}), true);
        assert.equal(player.hand.cards.length, playerHandBefore + 1);
        assert.equal(otherPlayer.hand.cards.length, otherPlayerHandBefore);
    });

    test('El poder de Medianoche makes Proxima activate against the player in either identity', async () => {
        const {match, dialogs} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const player = match.initialPlayer;
        const proximaZone = match.scenario.zones.find(zone =>
            zone.currentVillain.name === PROXIMA_NAME);
        const plan = proximaZone.currentScheme.currentSide;
        const firstCard = match.scenario.deck.cards.find(card =>
            card.name === MIDNIGHT_POWER_NAME);
        match.drawEncounterCards = async () => [];

        await new RevealEncounterEffect({
            card: firstCard,
            fromEncounterDeck: true,
            match,
        }).runEffect({match, player});

        const attackActivation = dialogs.findLast(({dialogType, data}) =>
            dialogType === DIALOG_ACTIVATE &&
            data?.character?.name === PROXIMA_NAME);
        assert.ok(attackActivation);
        assert.equal(player.isHero, true);
        assert.equal(
            attackActivation.data.target.name,
            player.superhero.currentSide.name
        );

        player.superhero.selectedSide = 0;
        const initialThreat = plan.threat;
        const secondCard = match.scenario.deck.cards.find(card =>
            card.name === MIDNIGHT_POWER_NAME);

        await new RevealEncounterEffect({
            card: secondCard,
            fromEncounterDeck: true,
            match,
        }).runEffect({match, player});

        const schemeActivation = dialogs.findLast(({dialogType, data}) =>
            dialogType === DIALOG_ACTIVATE &&
            data?.character?.name === PROXIMA_NAME);
        assert.ok(schemeActivation);
        assert.equal(player.isAlterEgo, true);
        assert.equal(
            schemeActivation.data.target.name,
            player.superhero.currentSide.name
        );
        assert.equal(
            plan.threat,
            initialThreat + await proximaZone.currentVillain.getSchemeValue({player})
        );
    });

    test('El poder de Medianoche adds the other Villain stat to the current attack or scheme activation', async () => {
        const attackMatchResult = await createMatch({
            players: 2,
            choiceIndex: 0,
        });
        const attackMatch = attackMatchResult.match;
        const attackPlayer = attackMatch.initialPlayer;
        const [proximaZone, corvusZone] = attackMatch.scenario.zones;
        const proxima = proximaZone.currentVillain;
        const corvus = corvusZone.currentVillain;
        const boostCard = attackMatch.scenario.deck.cards.find(card =>
            card.name === MIDNIGHT_POWER_NAME);
        const proximaAttack = await proxima.getAttackValue({player: attackPlayer});
        const corvusAttack = await corvus.getAttackValue({player: attackPlayer});
        const heroDamage = attackPlayer.superhero.currentSide.damage;
        moveToEncounterDeckTop(attackMatch, boostCard);

        const attack = await resolveVillainActivation(
            attackMatch,
            attackPlayer,
            proxima
        );

        assert.equal(attack.modifyAttack, corvusAttack);
        assert.equal(
            await attack.getAttackValue({match: attackMatch, player: attackPlayer}),
            proximaAttack + corvusAttack
        );
        assert.equal(
            attackPlayer.superhero.currentSide.damage,
            heroDamage + proximaAttack + corvusAttack
        );
        assert.ok(attackMatch.scenario.deck.discardPile.includes(boostCard));

        const schemeMatchResult = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const schemeMatch = schemeMatchResult.match;
        const schemePlayer = schemeMatch.initialPlayer;
        schemePlayer.superhero.selectedSide = 0;
        const [proximaSchemeZone, corvusSchemeZone] =
            schemeMatch.scenario.zones;
        const proximaForScheme = proximaSchemeZone.currentVillain;
        const corvusForScheme = corvusSchemeZone.currentVillain;
        const otherScheme = await proximaForScheme.getSchemeValue({
            player: schemePlayer,
        });
        const corvusScheme = await corvusForScheme.getSchemeValue({
            player: schemePlayer,
        });
        const corvusPlan = corvusSchemeZone.currentScheme.currentSide;
        const threatBefore = corvusPlan.threat;
        const schemeBoostCard = schemeMatch.scenario.deck.cards.find(card =>
            card.name === MIDNIGHT_POWER_NAME);
        moveToEncounterDeckTop(schemeMatch, schemeBoostCard);

        const scheme = await resolveVillainActivation(
            schemeMatch,
            schemePlayer,
            corvusForScheme
        );

        assert.equal(scheme.modifyScheme, otherScheme);
        assert.equal(
            corvusPlan.threat,
            threatBefore + corvusScheme + otherScheme
        );
        assert.ok(schemeMatch.scenario.deck.discardPile.includes(schemeBoostCard));
    });

    test('Guja de Corvus attaches to Corvus, grants Retaliate, and is discarded for its Hero Action', async () => {
        const {factory, match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const player = match.initialPlayer;
        const [proximaZone, corvusZone] = match.scenario.zones;
        const proxima = proximaZone.currentVillain;
        const corvus = corvusZone.currentVillain;
        const corvusGlaive = match.scenario.deck.cards.find(card =>
            card.name === CORVUS_GLAIVE_NAME);
        const baseAttack = (await corvus.getEffectiveStats({player})).attack;

        assert.ok(corvusGlaive);
        assert.ok(corvusGlaive.abilities.every(ability =>
            typeof ability.effect?.canRun === 'function'));
        assert.equal(await corvus.getRetaliateValue({player}), 0);

        const reveal = new RevealEncounterEffect({
            card: corvusGlaive,
            fromEncounterDeck: true,
            match,
        });
        await reveal.runEffect({match, player});

        assert.strictEqual(corvusGlaive.attachedTo, corvus);
        assert.ok(corvus.attached.includes(corvusGlaive));
        assert.equal(await corvus.getRetaliateValue({player}), 1);
        assert.equal(await proxima.getRetaliateValue({player}), 0);
        assert.equal(match.scenario.deck.cards.includes(corvusGlaive), false);
        assert.equal(
            (await corvus.getEffectiveStats({player})).attack,
            baseAttack + 1
        );

        const resources = [
            factory.cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_RESOURCE,
                params: {
                    name: 'Energía de prueba',
                    resources: [RESOURCE_ENERGY],
                },
            }, {owner: player}),
            factory.cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_RESOURCE,
                params: {
                    name: 'Física de prueba',
                    resources: [RESOURCE_PHYSICAL],
                },
            }, {owner: player}),
        ];
        player.hand.cards = resources;
        const damageBefore = player.superhero.damage;
        const openDialog = match.openDialog;
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_DISCARD_ORDER) {
                return {selected: dialog.data.cards};
            }

            if (dialog.dialogType === DIALOG_PAY_COST) {
                assert.strictEqual(dialog.targetPlayer, player);
                assert.deepEqual(dialog.data.requirement, [
                    RESOURCE_ENERGY,
                    RESOURCE_PHYSICAL,
                ]);

                return {
                    paid: {
                        hand: resources.map(({id}) => ({id})),
                        generators: [],
                    },
                    resources: [RESOURCE_ENERGY, RESOURCE_PHYSICAL],
                    fullyPaid: true,
                };
            }

            return openDialog(dialog);
        };
        await player.resolveAbility(corvusGlaive.id, 1);

        assert.equal(player.superhero.damage, damageBefore + 1);
        assert.ok(resources.every(card =>
            player.deck.discardPile.includes(card)));
        assert.ok(match.scenario.deck.discardPile.includes(corvusGlaive));
        assert.equal(corvus.attached.includes(corvusGlaive), false);
        assert.equal(corvusGlaive.attachedTo, undefined);
        assert.equal(await corvus.getRetaliateValue({player}), 0);
        assert.equal(
            (await corvus.getEffectiveStats({player})).attack,
            baseAttack
        );
    });

    test('Asalto directo attaches to the non-active Villain, gains Ranged, damages the Tower when it defeats an Ally, and is discarded after the attack', async () => {
        const {factory, match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const player = match.initialPlayer;
        const [proximaZone, corvusZone] = match.scenario.zones;
        const proxima = proximaZone.currentVillain;
        const corvus = corvusZone.currentVillain;
        const directAssault = match.scenario.deck.cards.find(card =>
            card.name === DIRECT_ASSAULT_NAME);

        assert.strictEqual(match.scenario.villain, corvus);
        assert.ok(directAssault);
        assert.ok(directAssault.abilities.every(ability =>
            typeof ability.effect?.canRun === 'function'));

        const baseAttack = (await proxima.getEffectiveStats({player})).attack;
        const reveal = new RevealEncounterEffect({
            card: directAssault,
            fromEncounterDeck: true,
            match,
        });
        await reveal.runEffect({match, player});

        assert.strictEqual(directAssault.attachedTo, proxima);
        assert.ok(proxima.attached.includes(directAssault));
        assert.equal(match.scenario.deck.cards.includes(directAssault), false);
        assert.equal(
            (await proxima.getEffectiveStats({player})).attack,
            baseAttack + 2
        );

        const resolveAttack = async (enemy, defender, preventDamage = false) => {
            const attack = new EnemyAttackEffect({
                enemy,
                giveBoost: false,
                match,
                selectedTarget: player,
            });
            let rangedDuringAttack;
            attack.defense = async () => {
                rangedDuringAttack = attack.ranged;
                attack.defender = defender;
                if (preventDamage) {
                    attack.preventDamage = Number.MAX_SAFE_INTEGER;
                }
            };
            attack.getCharacterDialogData = async () => ({});
            await attack.runEffect({match, player});

            return {attack, rangedDuringAttack};
        };

        const corvusAttack = await resolveAttack(
            corvus,
            player.superhero.currentSide,
            true
        );
        assert.equal(corvusAttack.rangedDuringAttack, false);
        assert.ok(proxima.attached.includes(directAssault));
        assert.equal(match.scenario.deck.discardPile.includes(directAssault), false);

        match.phase = PHASE_PLAYERS;
        const playersPhase = new PlayPlayersPhaseEffect({match});
        await playersPhase.triggerEnds({match, player});
        assert.strictEqual(match.scenario.villain, proxima);

        const ally = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Aliado de prueba',
                hitPoints: 1,
                attack: 0,
                thwart: 0,
            },
        }, {owner: player});
        ally.controller = player;
        ally.refresh = async () => {};
        player.gameZone.addToGameZone(ally);
        const tower = findInZones(match, TOWER_NAME);
        const towerDamageBefore = tower.damage;
        const proximaAttack = await resolveAttack(proxima, ally);

        assert.equal(proximaAttack.rangedDuringAttack, true);
        assert.equal(ally.isInPlay, false);
        assert.equal(tower.damage, towerDamageBefore + 3);
        assert.ok(match.scenario.deck.discardPile.includes(directAssault));
        assert.equal(proxima.attached.includes(directAssault), false);
        assert.equal(directAssault.attachedTo, undefined);
    });

    test('Lanza de Medianoche attaches to Proxima across tracks and modifies only her attacks', async () => {
        const {factory, match, dialogs} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const player = match.initialPlayer;
        const [proximaZone, corvusZone] = match.scenario.zones;
        const proxima = proximaZone.currentVillain;
        const corvus = corvusZone.currentVillain;
        const midnightLance = match.scenario.deck.cards.find(card =>
            card.name === MIDNIGHT_LANCE_NAME);

        assert.strictEqual(match.scenario.villain, corvus);
        assert.ok(midnightLance);
        assert.ok(midnightLance.abilities.every(ability =>
            typeof ability.effect?.canRun === 'function'));

        const reveal = new RevealEncounterEffect({
            card: midnightLance,
            fromEncounterDeck: true,
            match,
        });
        await reveal.runEffect({match, player});

        assert.strictEqual(midnightLance.attachedTo, proxima);
        assert.ok(proxima.attached.includes(midnightLance));
        assert.equal(match.scenario.deck.cards.includes(midnightLance), false);
        const baseAttack = (await proxima.getEffectiveStats({player})).attack;
        assert.equal(baseAttack, 3);

        const resolveAttack = async enemy => {
            const attack = new EnemyAttackEffect({
                enemy,
                giveBoost: false,
                match,
                selectedTarget: player,
            });
            attack.defense = async () => {
                attack.defender = player.superhero.currentSide;
                attack.preventDamage = Number.MAX_SAFE_INTEGER;
            };
            attack.getCharacterDialogData = async () => ({});
            await attack.runEffect({match, player});

            return attack;
        };

        const corvusAttack = await resolveAttack(corvus);
        assert.equal(corvusAttack.overkill, false);
        assert.equal(corvusAttack.piercing, false);

        match.phase = PHASE_PLAYERS;
        const playersPhase = new PlayPlayersPhaseEffect({match});
        await playersPhase.triggerEnds({match, player});
        assert.strictEqual(match.scenario.villain, proxima);

        const proximaAttack = await resolveAttack(proxima);
        assert.equal(proximaAttack.overkill, true);
        assert.equal(proximaAttack.piercing, true);

        const resources = [
            factory.cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_RESOURCE,
                params: {
                    name: 'Energía de prueba',
                    resources: [RESOURCE_ENERGY],
                },
            }, {owner: player}),
            factory.cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_RESOURCE,
                params: {
                    name: 'Mente de prueba',
                    resources: [RESOURCE_MENTAL],
                },
            }, {owner: player}),
        ];
        player.hand.cards = resources;
        const damageBefore = player.superhero.damage;
        const openDialog = match.openDialog;
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_DISCARD_ORDER) {
                return {selected: dialog.data.cards};
            }

            if (dialog.dialogType === DIALOG_PAY_COST) {
                dialogs.push(dialog);
                assert.strictEqual(dialog.targetPlayer, player);
                assert.deepEqual(dialog.data.requirement, [
                    RESOURCE_ENERGY,
                    RESOURCE_MENTAL,
                ]);

                return {
                    paid: {
                        hand: resources.map(({id}) => ({id})),
                        generators: [],
                    },
                    resources: [RESOURCE_ENERGY, RESOURCE_MENTAL],
                    fullyPaid: true,
                };
            }

            return openDialog(dialog);
        };
        await player.resolveAbility(midnightLance.id, 1);

        assert.equal(
            player.superhero.damage,
            damageBefore + 1
        );
        assert.ok(resources.every(card =>
            player.deck.discardPile.includes(card)));
        assert.ok(match.scenario.deck.discardPile.includes(midnightLance));
        assert.equal(proxima.attached.includes(midnightLance), false);
        assert.equal(midnightLance.attachedTo, undefined);
        assert.equal(
            (await proxima.getEffectiveStats({player})).attack,
            baseAttack - 1
        );

        const proximaAttackAfterDiscard = await resolveAttack(proxima);
        assert.equal(proximaAttackAfterDiscard.overkill, false);
        assert.equal(proximaAttackAfterDiscard.piercing, false);
    });

    test('sets up both tracks and engages one Siege Troop with each player', async () => {
        const {factory, match, dialogs} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const [proximaZone, corvusZone] = match.scenario.zones;
        const tower = findInZones(match, TOWER_NAME);
        const defense = corvusZone.currentScheme.getAttachedCards().find(card =>
            card.name === TENACIOUS_DEFENSE_NAME);

        assert.equal(match.scenario.zones.length, 2);
        assert.equal(proximaZone.currentVillain.name, PROXIMA_NAME);
        assert.equal(proximaZone.currentVillain.stage, 1);
        assert.equal(corvusZone.currentVillain.name, CORVUS_NAME);
        assert.equal(corvusZone.currentVillain.stage, 1);
        assert.equal(proximaZone.currentScheme.currentSide.name, UNDER_SIEGE_NAME);
        assert.equal(proximaZone.currentScheme.currentSide.stage, 1);
        assert.equal(proximaZone.currentScheme.currentSide.threat, 2);
        assert.equal(corvusZone.currentScheme.currentSide.name, THANOS_ARMIES_NAME);
        assert.equal(corvusZone.currentScheme.currentSide.stage, 2);
        assert.equal(corvusZone.currentScheme.currentSide.threat, 2);
        assert.strictEqual(defense.attachedTo.parent, corvusZone.currentScheme);
        assert.equal(match.scenario.villain, corvusZone.currentVillain);
        assert.equal(match.scenario.mainScheme.name, THANOS_ARMIES_NAME);
        assert.equal(
            match.scenario.toObj().sharedScenarioTracksCenterCardName,
            TOWER_NAME
        );
        assert.equal(
            match.scenario.toObj()
                .sharedScenarioTracksSideSchemesUnderCenterCard,
            true
        );
        assert.equal(match.scenario.toObj().defeatVillainsTogether, true);
        assert.equal(tower.currentSide.name, TOWER_NAME);
        assert.equal(tower.damage, 1);
        assert.equal(tower.unique, true);
        assert.equal(tower.uniqueRuleExempt, true);

        const duplicateTower = factory.cardsFactory.createGameCardFromConfig(
            towerDefense.config.setAsideCards[0].card
        );
        corvusZone.addToGameZone(duplicateTower);
        assert.equal(match.isUniqueCard(duplicateTower), false);

        for (const player of match.players) {
            const troops = match.getMinionsFor(player).filter(card =>
                card.name === SIEGE_TROOP_NAME && card.engaged === player);

            assert.equal(troops.length, 1);
            assert.equal(player.superhero.damage, 2);
        }
        const troopChoiceDialogs = dialogs.filter(dialog =>
            dialog.title === 'Elige una opción');
        assert.equal(troopChoiceDialogs.length, 2);
        assert.ok(troopChoiceDialogs.every(dialog =>
            dialog.data.options[0].text ===
                'Inflige 1 de Daño a la Torre de los Vengadores.'
        ));
    });

    test('expert setup selects the expert Villain stages with their printed health', async () => {
        const {match} = await createMatch({
            choiceIndex: 1,
            expert: true,
        });
        const [proximaZone, corvusZone] = match.scenario.zones;
        const tower = findInZones(match, TOWER_NAME);

        assert.equal(proximaZone.currentVillain.stage, 2);
        assert.equal(proximaZone.currentVillain.hitPoints, 12);
        assert.equal(corvusZone.currentVillain.stage, 2);
        assert.equal(corvusZone.currentVillain.hitPoints, 11);
        assert.equal(tower.damage, 2);
        assert.deepEqual(
            match.scenario.getVillains().map(({name, stage}) => [name, stage]),
            [
                [PROXIMA_NAME, 2],
                [PROXIMA_NAME, 3],
                [CORVUS_NAME, 2],
                [CORVUS_NAME, 3],
            ]
        );
    });

    test('step 1 places equal acceleration threat on both shared main schemes', async () => {
        const {match, dialogs} = await createMatch();
        const schemes = match.scenario.zones.map(zone =>
            zone.currentScheme.currentSide);
        const initialThreat = schemes.map(scheme => scheme.threat);
        const villainPhase = new PlayVillainPhaseEffect({match});

        await villainPhase.stepAccelerateScheme({
            match,
            player: match.initialPlayer,
        });

        const threatAdded = schemes.map((scheme, index) =>
            scheme.threat - initialThreat[index]);
        assert.ok(threatAdded[0] > 0);
        assert.equal(threatAdded[0], threatAdded[1]);
        assert.equal(dialogs.filter(({dialogType}) =>
            dialogType === DIALOG_ACCELERATE).length, 2);
    });

    test('only the active Villain activates for each player while minions scheme on the active track', async () => {
        const {match, dialogs} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const [proximaZone, corvusZone] = match.scenario.zones;
        const player = match.initialPlayer;
        match.players.forEach(zonePlayer =>
            zonePlayer.superhero.selectedSide = 0);
        const proximaPlan = proximaZone.currentScheme.currentSide;
        const corvusPlan = corvusZone.currentScheme.currentSide;
        const initialThreat = [proximaPlan.threat, corvusPlan.threat];
        const minion = match.getMinionsFor(player).find(card =>
            card.name === SIEGE_TROOP_NAME);
        const villainPhase = new PlayVillainPhaseEffect({match});

        assert.ok(match.players.every(zonePlayer => zonePlayer.isAlterEgo));
        assert.equal(match.scenario.villain.name, CORVUS_NAME);
        assert.ok(minion);
        match.drawEncounterCards = async () => [];

        await villainPhase.stepActivations({match, player});

        const villainActivations = dialogs.filter(({data}) =>
            [PROXIMA_NAME, CORVUS_NAME].includes(data?.character?.name));
        assert.deepEqual(
            villainActivations.map(({data}) => data.character.name),
            [CORVUS_NAME, CORVUS_NAME]
        );
        assert.deepEqual([
            proximaPlan.threat - initialThreat[0],
            corvusPlan.threat - initialThreat[1],
        ], [0, 6]);
    });

    test('player-card effects can choose either Villain while encounter effects use the active Villain', async () => {
        const {factory, match, dialogs} = await createMatch({
            choiceIndex: 1,
        });
        const [proximaZone, corvusZone] = match.scenario.zones;
        const playerCard = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Carta de jugador de prueba',
                resources: [],
            },
        });
        const playerEffect = match.effectsFactory.createEffect({
            type: EFFECT_PLACE_DAMAGE,
            params: {
                damage: 1,
                target: TARGET_VILLAIN,
            },
        });
        playerEffect.ability = {card: playerCard};
        const playerTargets = await playerEffect.getValidTarget({
            match,
            player: match.initialPlayer,
        });

        assert.equal(playerCard.isPlayerCard, true);
        assert.deepEqual(playerTargets, [
            proximaZone.currentVillain,
            corvusZone.currentVillain,
        ]);
        const selectedPlayerTarget = await playerEffect.selectTarget({
            match,
            player: match.initialPlayer,
        });
        const selectionDialog = dialogs.at(-1);
        assert.equal(selectionDialog.dialogType, DIALOG_SELECT_TARGET);
        assert.deepEqual(
            selectionDialog.data.cards.map(({name}) => name),
            [PROXIMA_NAME, CORVUS_NAME]
        );
        assert.strictEqual(selectedPlayerTarget, proximaZone.currentVillain);

        const encounterEffect = match.effectsFactory.createEffect({
            type: EFFECT_PLACE_DAMAGE,
            params: {
                damage: 1,
                target: TARGET_VILLAIN,
            },
        });
        encounterEffect.ability = {card: corvusZone.currentVillain};

        assert.deepEqual(
            await encounterEffect.getValidTarget({
                match,
                player: match.initialPlayer,
            }),
            [match.scenario.villain]
        );
    });

    test('Tenacious Defense switches the active Villain after the Players phase', async () => {
        const {match} = await createMatch({choiceIndex: 1});
        const [proximaZone, corvusZone] = match.scenario.zones;
        const defense = corvusZone.currentScheme.getAttachedCards().find(card =>
            card.name === TENACIOUS_DEFENSE_NAME);

        assert.equal(match.scenario.villain.name, CORVUS_NAME);
        match.phase = PHASE_PLAYERS;
        const playersPhase = new PlayPlayersPhaseEffect({match});
        await playersPhase.triggerEnds({
            match,
            player: match.initialPlayer,
        });

        assert.strictEqual(defense.attachedTo.parent, proximaZone.currentScheme);
        assert.ok(proximaZone.currentScheme.getAttachedCards().includes(defense));
        assert.equal(match.scenario.villain.name, PROXIMA_NAME);
        assert.equal(match.scenario.mainScheme.name, UNDER_SIEGE_NAME);
    });

    test('replaces completion of both plans with their printed effects', async () => {
        const {match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const [proximaZone, corvusZone] = match.scenario.zones;
        const tower = findInZones(match, TOWER_NAME);
        const player = match.initialPlayer;
        const firstScheme = proximaZone.currentScheme.currentSide;
        const secondScheme = corvusZone.currentScheme.currentSide;

        firstScheme.threat = firstScheme.value;
        const firstCompleted = await match.scenario.completeMainScheme(
            firstScheme,
            {player}
        );

        assert.equal(firstCompleted, false);
        assert.equal(firstScheme.threat, 0);
        assert.notEqual(firstScheme.completed, true);
        assert.equal(tower.damage, 13);

        const encounterCounts = match.players.map(({gameZone}) =>
            gameZone.encounters.length);
        secondScheme.threat = secondScheme.value;
        const secondCompleted = await match.scenario.completeMainScheme(
            secondScheme,
            {player}
        );

        assert.equal(secondCompleted, false);
        assert.equal(secondScheme.threat, 0);
        assert.notEqual(secondScheme.completed, true);
        assert.deepEqual(
            match.players.map(({gameZone}, index) =>
                gameZone.encounters.length - encounterCounts[index]),
            [1, 1]
        );
    });

    test('flips the Tower at nine damage per player and loses at the same threshold when damaged', async () => {
        const {factory, match} = await createMatch({
            players: 2,
            choiceIndex: 1,
        });
        const tower = findInZones(match, TOWER_NAME);
        const duplicateTower = factory.cardsFactory.createGameCardFromConfig(
            towerDefense.config.setAsideCards[0].card
        );
        match.scenario.zones[1].addToGameZone(duplicateTower);
        const player = match.initialPlayer;

        tower.damage = 17;
        await new PlaceDamageEffect({
            match,
            selectedTarget: tower,
            damage: 1,
        }).runEffect({match, player});

        assert.equal(tower.damage, 0);
        assert.ok(tower.currentSide.traits.includes(TRAIT_DAMAGED));
        assert.ok(match.scenario.deck.discardPile.includes(duplicateTower));
        assert.notEqual(match.gameOverReason, MATCH_END_REASON_SCENARIO_FAILED);

        await new PlaceDamageEffect({
            match,
            selectedTarget: tower,
            damage: 18,
        }).runEffect({match, player});

        assert.equal(tower.damage, 18);
        assert.equal(
            match.gameOverReason,
            MATCH_END_REASON_SCENARIO_FAILED
        );
    });

    test('Proxima chooses Tower damage or +2 ATQ for her attack', async () => {
        const towerChoice = await createMatch({choiceIndex: 1});
        const towerChoicePlayer = towerChoice.match.initialPlayer;
        const towerChoiceTower = findInZones(towerChoice.match, TOWER_NAME);
        const towerChoiceVillain = towerChoice.match.scenario.zones
            .find(zone => zone.currentVillain.name === PROXIMA_NAME)
            .currentVillain;
        const openDialog = towerChoice.match.openDialog;
        let towerDamageChoiceText;
        towerChoice.match.openDialog = async dialog => {
            if (dialog.title === 'Elige una opción') {
                towerDamageChoiceText = dialog.data.options[0].text;
                return {selected: dialog.data.options[0]};
            }

            return openDialog(dialog);
        };
        const towerDamageAttack = new EnemyAttackEffect({
            enemy: towerChoiceVillain,
            match: towerChoice.match,
            selectedTarget: towerChoicePlayer,
        });
        towerDamageAttack.dealBoostCards = async () => {};
        towerDamageAttack.showBoostCards = async () => {};
        towerDamageAttack.resolveBoostCards = async () => 0;
        await towerDamageAttack.runEffect({
            match: towerChoice.match,
            player: towerChoicePlayer,
        });

        assert.equal(towerChoiceTower.damage, 2);
        assert.equal(towerDamageAttack.modifyAttack, 0);
        assert.equal(
            towerDamageChoiceText,
            'Hace 1 de Daño a la Torre de los Vengadores.'
        );

        const attackChoice = await createMatch({choiceIndex: 1});
        const attackChoicePlayer = attackChoice.match.initialPlayer;
        const attackChoiceTower = findInZones(attackChoice.match, TOWER_NAME);
        const attackChoiceVillain = attackChoice.match.scenario.zones
            .find(zone => zone.currentVillain.name === PROXIMA_NAME)
            .currentVillain;
        const empoweredAttack = new EnemyAttackEffect({
            enemy: attackChoiceVillain,
            match: attackChoice.match,
            selectedTarget: attackChoicePlayer,
        });
        empoweredAttack.dealBoostCards = async () => {};
        empoweredAttack.showBoostCards = async () => {};
        empoweredAttack.resolveBoostCards = async () => 0;
        await empoweredAttack.runEffect({
            match: attackChoice.match,
            player: attackChoicePlayer,
        });

        assert.equal(attackChoiceTower.damage, 1);
        assert.equal(empoweredAttack.modifyAttack, 2);
    });

    test('Villains stay at zero until both are defeated, then their tracks advance together', async () => {
        const {match, dialogs} = await createMatch({choiceIndex: 1});
        const [proximaZone, corvusZone] = match.scenario.zones;
        const player = match.initialPlayer;
        const proximaI = proximaZone.currentVillain;
        const corvusI = corvusZone.currentVillain;
        const defeatDialogs = () => dialogs.filter(dialog =>
            dialog.title === 'Villanos derrotados' ||
            dialog.title?.endsWith(' ha sido derrotado'));

        assert.equal(
            await createDefeatEffect(match, proximaI).canRun({player}),
            false
        );
        assert.equal(
            await createDefeatEffect(match, corvusI).canRun({player}),
            false
        );

        proximaI.damage = await proximaI.getHitPoints({player}) + 1;
        assert.equal(await proximaI.getLife(), 0);
        assert.equal(proximaI.life, 0);
        assert.equal(
            (await proximaI.getEffectiveStats({player})).life,
            0
        );
        assert.strictEqual(proximaZone.currentVillain, proximaI);
        assert.equal(
            await createDefeatEffect(match, proximaI).canRun({player}),
            false
        );
        await createDefeatEffect(match, proximaI).runEffect({match, player});
        assert.equal(defeatDialogs().length, 0);

        const bloodTies = match.scenario.deck.cards.find(card =>
            card.name === BLOOD_TIES_NAME);
        await new RevealEncounterEffect({
            card: bloodTies,
            fromEncounterDeck: true,
            match,
        }).runEffect({match, player});
        assert.equal(await proximaI.getLife(), 1);
        assert.equal(
            await createDefeatEffect(match, proximaI).canRun({player}),
            false
        );

        proximaI.removeTough();
        corvusI.removeTough();
        proximaI.damage = await proximaI.getHitPoints({player});
        corvusI.damage = await corvusI.getHitPoints({player});
        assert.equal(
            await createDefeatEffect(match, proximaI).canRun({player}),
            true
        );
        await createDefeatEffect(match, corvusI).runEffect({player});

        const proximaII = proximaZone.currentVillain;
        const corvusII = corvusZone.currentVillain;
        assert.equal(proximaII.stage, 2);
        assert.equal(proximaII.damage, 0);
        assert.equal(corvusII.stage, 2);
        assert.equal(corvusII.damage, 0);
        assert.equal(defeatDialogs().length, 1);
        assert.equal(defeatDialogs()[0].title, 'Villanos derrotados');
        assert.deepEqual(
            defeatDialogs()[0].data.cards.map(({name}) => name).sort(),
            [CORVUS_NAME, PROXIMA_NAME].sort()
        );

        proximaII.damage = await proximaII.getHitPoints({player});
        corvusII.damage = await corvusII.getHitPoints({player});
        await createDefeatEffect(match, corvusII).runEffect({player});

        assert.equal(proximaZone.currentVillain, null);
        assert.equal(corvusZone.currentVillain, null);
        assert.equal(match.gameOverReason, MATCH_END_REASON_VILLAIN_DEFEATED);
        assert.equal(defeatDialogs().length, 2);
        assert.ok(defeatDialogs().every(dialog =>
            dialog.title === 'Villanos derrotados'));
    });

    test('Corvus damages the Tower by the discarded card boost icons only after an undefended attack', async () => {
        const {match} = await createMatch({choiceIndex: 1});
        const player = match.initialPlayer;
        const corvus = match.scenario.villain;
        const tower = findInZones(match, TOWER_NAME);
        const boostCard = match.scenario.deck.cards.find(card =>
            card.name === LANDING_SHIP_NAME);

        assert.equal(boostCard.boost, 2);
        match.scenario.deck.cards.splice(
            match.scenario.deck.cards.indexOf(boostCard),
            1
        );
        match.scenario.deck.cards.unshift(boostCard);

        const attack = new EnemyAttackEffect({
            enemy: corvus,
            match,
            selectedTarget: player,
        });
        attack.dealBoostCards = async () => {};
        attack.showBoostCards = async () => {};
        attack.resolveBoostCards = async () => 0;
        await attack.runEffect({player});

        assert.equal(attack.isDefended, false);
        assert.equal(tower.damage, 3);
        assert.ok(match.scenario.deck.discardPile.includes(boostCard));

        const nextCard = match.scenario.deck.cards[0];
        const defendedAttack = new EnemyAttackEffect({
            enemy: corvus,
            match,
            selectedTarget: player,
        });
        defendedAttack.dealBoostCards = async () => {};
        defendedAttack.showBoostCards = async () => {};
        defendedAttack.resolveBoostCards = async () => 0;
        defendedAttack.defense = async () => {
            defendedAttack.defender = player.superhero.currentSide;
        };
        await defendedAttack.runEffect({player});

        assert.equal(defendedAttack.isDefended, true);
        assert.equal(tower.damage, 3);
        assert.strictEqual(match.scenario.deck.cards[0], nextCard);
    });
});
