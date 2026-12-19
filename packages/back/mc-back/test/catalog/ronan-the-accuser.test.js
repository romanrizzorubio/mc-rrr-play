import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_BOOST,
    ABILITY_FIRST_PLAYER_ACTION,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_HERO_ACTION,
    ABILITY_WHEN_REVEALED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_ENVIRONMENT,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    EFFECT_ATTACH,
    EFFECT_CHAINED,
    EFFECT_CANCEL_ENCOUNTER,
    EFFECT_DEAL_BOOST,
    EFFECT_DO_IF,
    EFFECT_DELAYED,
    EFFECT_ENEMY_ATTACK,
    EFFECT_ENEMY_SCHEME,
    EFFECT_EXHAUST,
    EFFECT_MODIFY_ATTACK,
    EFFECT_REMOVE_COUNTER,
    EFFECT_REMOVE_THREAT,
    EFFECT_SURGE,
    EFFECT_TAKE_DAMAGE,
    EFFECT_TOUGH,
    KEYWORD_HINDER,
    KEYWORD_OVERKILL,
    KEYWORD_PIERCING,
    KEYWORD_STALWART,
    KEYWORD_SURGE,
    KEYWORD_USES,
    TARGET_INITIAL_PLAYER_SUPERHERO,
    TARGET_ANY_PLAYER,
    TARGET_ALL_SUPPORTS,
    TARGET_EFFECT,
    TARGET_MAIN_SCHEME,
    TARGET_SUPPORT_YOU_CONTROL,
    TARGET_THIS,
    TARGET_YOU,
    TARGET_VILLAIN,
    PRIORITY_INTERRUPT,
    TRAIT_CONDITION,
    TRIGGER_TREACHERY_REVEAL,
    TRIGGER_VILLAIN_ATTACKS_YOU,
    ABILITY_INTERRUPT,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {AccelerateSchemeEffect} from '../../src/effects/accelerate-scheme-effect.js';
import {CANCEL_ENCOUNTER_REVEAL} from '../../src/effects/cancel-encounter-effect.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';
import {RemoveThreatEffect} from '../../src/effects/remove-threat-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {EnemyAttackEffect} from '../../src/effects/enemy-attack-effect.js';
import {EnemySchemeEffect} from '../../src/effects/enemy-scheme-effect.js';
import {ResolveBoostEffect} from '../../src/effects/resolve-boost-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';
import {Engine} from '../../src/engine/engine.js';

const SET = 'ronan-the-accuser';
const RONAN_NAME = 'Ronan el Acusador';
const FANATICISM_NAME = 'Fanatismo';
const KREE_COMMAND_SHIP_NAME = 'Nave de mando kree';
const MILANO_NAME = 'Milano';
const SHIP_COMMAND_SET = 'ship-command';
const POWER_GEM_NAME = 'Gema del Poder';
const UNIVERSAL_WEAPON_NAME = 'Arma universal';
const POWER_CUT_NAME = 'Corte de energía';
const TACTICAL_SUPERIORITY_NAME = 'Superioridad táctica';
const FLANKING_MANEUVER_NAME = 'Maniobra de pinza';
const OBSTINATE_FURY_NAME = 'Furia obstinada';
const KREE_PHYSIOLOGY_NAME = 'Fisiología kree';
const ACCUSATION_NAME = '¡Se os acusa!';

describe('Ronan el Acusador scenario', () => {
    let catalogPromise;

    const getCatalog = () => {
        catalogPromise ??= loadCatalog();

        return catalogPromise;
    };

    const createGame = async ({expert = false, playerCount = 1} = {}) => {
        const catalog = await getCatalog();
        const setConfigs = new Map(catalog.sets.map(({_id, config}) =>
            [_id, config]));
        const match = new Match({
            mc: {
                mcSocket: {send() {}},
                data: {
                    async getSetConfig(id) {
                        const config = setConfigs.get(id);
                        if (!config) {
                            throw new Error(`Unknown encounter set: ${id}`);
                        }

                        return structuredClone(config);
                    },
                },
            },
            name: 'ronan-the-accuser-test',
            autoSave: false,
        });
        match.persist = async () => {};
        match.refresh = async () => {};
        match.openDialog = async dialog => {
            if (dialog.data?.cards?.length) {
                return {selected: {id: dialog.data.cards[0].id}};
            }

            const option = dialog.data?.options?.[0];
            return option ? {selected: {id: option.id}} : {};
        };
        const factory = new MatchFactory(match);
        const heroConfig = catalog.heroes.find(({_id}) =>
            _id === 'blackpanther');
        assert.ok(heroConfig);

        for (let index = 0; index < playerCount; index++) {
            const superhero = factory.createSuperhero({
                ...structuredClone(heroConfig.config),
                cards: [],
                nemesis: [],
                precon: [],
            });
            superhero.selectedSide = 1;
            const player = match.createPlayer({
                name: `Player ${index + 1}`,
                initial: index === 0,
                superhero,
            });
            await player.initPlayer();
        }

        const scenarioRecord = catalog.scenarios.find(({_id}) => _id === SET);
        assert.ok(scenarioRecord);
        const scenario = await factory.createScenario(
            structuredClone(scenarioRecord.config)
        );
        match.addScenario(scenario);
        await match.initScenario(match.createObligations(), expert);
        await match.resolveSetupDecks();

        return {factory, match, players: match.players, scenario};
    };

    test('catalog defines the supplied Villain stages, scheme pairs, cards, and registered sets', async () => {
        const catalog = await getCatalog();
        const scenario = catalog.scenarios.find(({_id}) => _id === SET);
        const {config} = scenario;
        const registeredSets = new Set(catalog.sets.map(({_id}) => _id));

        assert.deepEqual(
            config.villains.map(({params}) => params.stage),
            [1, 2]
        );
        assert.deepEqual(
            config.expertVillains.map(({params}) => params.stage),
            [2, 3]
        );
        assert.deepEqual(
            config.mainSchemes.map(sides =>
                sides.map(({params}) => params.stage)),
            [[1, 1], [2, 2]]
        );
        assert.equal(config.mainSchemes[1][1].params.final, true);
        assert.deepEqual(config.sets, [
            'standard',
            'power-stone',
            'ship-command',
        ]);
        assert.deepEqual(config.defaultSets, ['kree-militants']);
        assert.ok(config.sets.every(id => registeredSets.has(id)));
        assert.ok(config.defaultSets.every(id => registeredSets.has(id)));
        assert.ok(!config.sets.includes(SET));
        assert.ok(!config.defaultSets.includes(SET));
        assert.deepEqual(
            config.cards.map(({card}) =>
                Number(card.params.image.match(/(\d+)\.png$/)[1])),
            [16108, 16109, 16110, 16111, 16112, 16113, 16114, 16115, 16116]
        );
        assert.deepEqual(
            config.cards.map(({count}) => count),
            [1, 1, 2, 1, 2, 1, 2, 2, 3]
        );
        const universalWeaponConfig = config.cards.find(({card}) =>
            card.params.name === UNIVERSAL_WEAPON_NAME).card;
        assert.equal(universalWeaponConfig.params.attack, 1);
        assert.equal(universalWeaponConfig.params.scheme, 1);
        assert.deepEqual(config.cards[0].card.params.icons, {hazard: 1});
        assert.equal(config.cards[0].card.type, CARD_TYPE_ENVIRONMENT);
        const fanaticismConfig = config.cards[2].card;
        assert.equal(fanaticismConfig.type, CARD_TYPE_ATTACHMENT);
        assert.equal(fanaticismConfig.params.name, FANATICISM_NAME);
        assert.equal(fanaticismConfig.params.set, SET);
        assert.deepEqual(fanaticismConfig.params.traits, [TRAIT_CONDITION]);
        assert.equal(fanaticismConfig.params.attack, 1);
        assert.equal(fanaticismConfig.params.boost, 2);
        assert.equal(fanaticismConfig.params.keywords[KEYWORD_SURGE], true);
        assert.deepEqual(
            fanaticismConfig.params.keywords[KEYWORD_USES],
            {fixed: 1, perPlayer: 1}
        );
        assert.deepEqual(
            fanaticismConfig.params.abilities.map(({type}) => type),
            [ABILITY_FORCED_INTERRUPT]
        );
        assert.equal(
            fanaticismConfig.params.abilities[0].params.trigger,
            TRIGGER_VILLAIN_ATTACKS_YOU
        );
        const [modifyAttackConfig, delayedConfig] =
            fanaticismConfig.params.abilities[0].params.effect.params.effects;
        assert.deepEqual(
            modifyAttackConfig.params.modify.keywords,
            {
                [KEYWORD_OVERKILL]: true,
                [KEYWORD_PIERCING]: true,
            }
        );
        assert.equal(delayedConfig.type, EFFECT_DELAYED);
        assert.equal(
            delayedConfig.params.effect.type,
            EFFECT_REMOVE_COUNTER
        );
        const powerCutEntry = config.cards.find(({card}) =>
            card.params.name === POWER_CUT_NAME);
        assert.deepEqual(powerCutEntry.card.params.icons, {crisis: true});
        assert.equal(powerCutEntry.card.params.boost, 0);
        const flankingManeuverEntry = config.cards.find(({card}) =>
            card.params.name === FLANKING_MANEUVER_NAME);
        assert.equal(flankingManeuverEntry.count, 2);
        assert.equal(
            flankingManeuverEntry.card.type,
            CARD_TYPE_SIDE_SCHEME_SCENARIO
        );
        assert.equal(flankingManeuverEntry.card.params.set, SET);
        assert.equal(
            flankingManeuverEntry.card.params.image,
            `scenarios/${SET}/16112.png`
        );
        assert.equal(flankingManeuverEntry.card.params.startingThreat, 3);
        assert.deepEqual(
            flankingManeuverEntry.card.params.keywords[KEYWORD_HINDER],
            [2, true]
        );
        assert.deepEqual(flankingManeuverEntry.card.params.icons, {
            acceleration: 2,
        });
        assert.equal(flankingManeuverEntry.card.params.boost, 3);
        const [flankingActionConfig] =
            flankingManeuverEntry.card.params.abilities;
        assert.equal(flankingActionConfig.type, ABILITY_FIRST_PLAYER_ACTION);
        assert.equal(flankingActionConfig.params.arrow.type, EFFECT_EXHAUST);
        assert.equal(
            flankingActionConfig.params.arrow.params.target,
            TARGET_SUPPORT_YOU_CONTROL
        );
        assert.deepEqual(
            flankingActionConfig.params.arrow.params.condition,
            {set: SHIP_COMMAND_SET}
        );
        assert.equal(
            flankingActionConfig.params.effect.type,
            EFFECT_REMOVE_THREAT
        );
        assert.equal(
            flankingActionConfig.params.effect.params.threat,
            3
        );
        assert.equal(
            flankingActionConfig.params.effect.params.target,
            TARGET_THIS
        );
        const tacticalSuperiorityEntry = config.cards.find(({card}) =>
            card.params.name === TACTICAL_SUPERIORITY_NAME);
        assert.equal(tacticalSuperiorityEntry.card.params.boost, 2);
        assert.deepEqual(config.setupKeywordExclusions, [{
            name: POWER_GEM_NAME,
            set: 'power-stone',
        }]);
        const obstinateFuryEntry = config.cards.find(({card}) =>
            card.params.name === OBSTINATE_FURY_NAME);
        const obstinateFuryConfig = obstinateFuryEntry.card;
        assert.equal(obstinateFuryEntry.count, 2);
        assert.equal(obstinateFuryConfig.type, CARD_TYPE_TREACHERY);
        assert.equal(obstinateFuryConfig.params.name, OBSTINATE_FURY_NAME);
        assert.equal(obstinateFuryConfig.params.set, SET);
        assert.equal(
            obstinateFuryConfig.params.image,
            `scenarios/${SET}/16114.png`
        );
        assert.equal(obstinateFuryConfig.params.boost, 0);
        const [obstinateFuryReveal] =
            obstinateFuryConfig.params.abilities;
        assert.equal(obstinateFuryReveal.type, ABILITY_WHEN_REVEALED);
        assert.equal(
            obstinateFuryReveal.params.effect.type,
            EFFECT_CHAINED
        );
        const [obstinateFuryAttack, surgeIfNoObstinateFuryAttack] =
            obstinateFuryReveal.params.effect.params.effects;
        assert.equal(obstinateFuryAttack.type, EFFECT_ENEMY_ATTACK);
        assert.equal(
            obstinateFuryAttack.params.enemyType,
            TARGET_VILLAIN
        );
        assert.equal(
            obstinateFuryAttack.params.target,
            TARGET_ANY_PLAYER
        );
        assert.deepEqual(obstinateFuryAttack.params.condition, {
            'superhero.attached.*.name': POWER_GEM_NAME,
        });
        assert.equal(surgeIfNoObstinateFuryAttack.type, EFFECT_DO_IF);
        assert.deepEqual(
            surgeIfNoObstinateFuryAttack.params.condition,
            {'effects.0.resolved': false}
        );
        assert.equal(
            surgeIfNoObstinateFuryAttack.params.effect.type,
            EFFECT_SURGE
        );
        assert.equal(obstinateFuryConfig.params.boostAbility.type, ABILITY_BOOST);
        assert.equal(
            obstinateFuryConfig.params.boostAbility.params.effect.type,
            EFFECT_ATTACH
        );
        assert.deepEqual(
            obstinateFuryConfig.params.boostAbility.params.effect.params,
            {
                cardCondition: {name: POWER_GEM_NAME},
                cardSource: 'match.inPlayCards',
                condition: {name: RONAN_NAME},
                target: TARGET_VILLAIN,
            }
        );
        const kreePhysiologyEntry = config.cards.find(({card}) =>
            card.params.name === KREE_PHYSIOLOGY_NAME);
        const kreePhysiologyConfig = kreePhysiologyEntry.card;
        assert.equal(kreePhysiologyEntry.count, 2);
        assert.equal(kreePhysiologyConfig.type, CARD_TYPE_TREACHERY);
        assert.equal(kreePhysiologyConfig.params.name, KREE_PHYSIOLOGY_NAME);
        assert.equal(kreePhysiologyConfig.params.set, SET);
        assert.equal(
            kreePhysiologyConfig.params.image,
            `scenarios/${SET}/16115.png`
        );
        assert.equal(kreePhysiologyConfig.params.boost, 1);
        assert.equal(
            kreePhysiologyConfig.params.keywords[KEYWORD_SURGE],
            true
        );
        const [kreePhysiologyReveal] = kreePhysiologyConfig.params.abilities;
        assert.equal(kreePhysiologyReveal.type, ABILITY_WHEN_REVEALED);
        assert.equal(kreePhysiologyReveal.params.effect.type, EFFECT_DO_IF);
        assert.deepEqual(
            kreePhysiologyReveal.params.effect.params.condition,
            {
                'match.inPlayCards': {
                    some: {name: RONAN_NAME, isTough: true},
                },
            }
        );
        assert.deepEqual(
            kreePhysiologyReveal.params.effect.params.effect,
            {
                type: EFFECT_TAKE_DAMAGE,
                params: {damage: 1, target: TARGET_YOU},
            }
        );
        assert.deepEqual(
            kreePhysiologyReveal.params.effect.params.effectNot,
            {
                type: EFFECT_TOUGH,
                params: {
                    condition: {name: RONAN_NAME},
                    target: TARGET_VILLAIN,
                },
            }
        );
        const accusationEntry = config.cards.at(-1);
        const accusationConfig = accusationEntry.card;
        assert.equal(accusationEntry.count, 3);
        assert.equal(accusationConfig.type, CARD_TYPE_TREACHERY);
        assert.equal(accusationConfig.params.name, ACCUSATION_NAME);
        assert.equal(accusationConfig.params.set, SET);
        assert.equal(
            accusationConfig.params.image,
            `scenarios/${SET}/16116.png`
        );
        assert.equal(accusationConfig.params.boost, 1);
        assert.deepEqual(
            accusationConfig.params.abilities.map(({type}) => type),
            [
                ABILITY_WHEN_REVEALED_ALTEREGO,
                ABILITY_WHEN_REVEALED_HERO,
            ]
        );
        const [alterEgoReveal, heroReveal] =
            accusationConfig.params.abilities;
        assert.equal(alterEgoReveal.params.effect.type, EFFECT_ENEMY_SCHEME);
        assert.equal(
            alterEgoReveal.params.effect.params.enemyType,
            TARGET_VILLAIN
        );
        assert.deepEqual(
            alterEgoReveal.params.effect.params.enemyCondition,
            {name: RONAN_NAME}
        );
        assert.equal(
            alterEgoReveal.params.effect.params.schemeModifier,
            1
        );
        assert.equal(
            alterEgoReveal.params.effect.params.target,
            TARGET_MAIN_SCHEME
        );
        assert.equal(heroReveal.params.effect.type, EFFECT_ENEMY_ATTACK);
        assert.equal(
            heroReveal.params.effect.params.enemyType,
            TARGET_VILLAIN
        );
        assert.deepEqual(
            heroReveal.params.effect.params.enemyCondition,
            {name: RONAN_NAME}
        );
        assert.equal(heroReveal.params.effect.params.attackModifier, 1);
        assert.equal(heroReveal.params.effect.params.target, TARGET_YOU);
        assert.equal(
            accusationConfig.params.boostAbility.type,
            ABILITY_BOOST
        );
        assert.equal(
            accusationConfig.params.boostAbility.params.effect.type,
            EFFECT_DEAL_BOOST
        );
        assert.equal(
            accusationConfig.params.boostAbility.params.effect.params.count,
            1
        );
    });

    test('scenario creation resolves Setup cards into their specified locations', async () => {
        const {players, scenario} = await createGame();
        const [initialPlayer] = players;
        const villain = scenario.gameZone.currentVillain;
        const commandShip = scenario.gameZone.cards.find(card =>
            card.name === KREE_COMMAND_SHIP_NAME);
        const milano = initialPlayer.supports.find(card =>
            card.name === MILANO_NAME);
        const powerGem = initialPlayer.superhero.attached.find(card =>
            card.name === POWER_GEM_NAME);
        const weapon = villain.attached.find(card =>
            card.name === UNIVERSAL_WEAPON_NAME);

        assert.equal(villain.name, RONAN_NAME);
        assert.equal(villain.stage, 1);
        assert.ok(commandShip);
        assert.ok(milano);
        assert.ok(powerGem);
        assert.ok(weapon);
        assert.strictEqual(powerGem.attachedTo, initialPlayer.superhero);
        assert.strictEqual(weapon.attachedTo, villain);
        const mainSchemeAction =
            scenario.gameZone.currentScheme.currentSide.abilities.find(
                ability => ability.isAction
            );
        const weaponAction = weapon.currentSide.abilities.find(
            ability => ability.isAction
        );
        assert.equal(mainSchemeAction?.requiresConfirmation, true);
        assert.equal(mainSchemeAction?.toObj().requiresConfirmation, true);
        assert.equal(weaponAction?.requiresConfirmation, true);
        assert.equal(weaponAction?.toObj().requiresConfirmation, true);
        assert.equal(scenario.hazardIcons, 1);
        assert.equal(
            scenario.deck.cards.filter(card =>
                [KREE_COMMAND_SHIP_NAME, UNIVERSAL_WEAPON_NAME]
                    .includes(card.name)).length,
            0
        );
        assert.equal(
            scenario.deck.cards.filter(card =>
                [POWER_CUT_NAME, TACTICAL_SUPERIORITY_NAME]
                    .includes(card.name)).length,
            2
        );
        assert.equal(
            scenario.deck.cards.filter(card =>
                card.name === FANATICISM_NAME).length,
            2
        );
        assert.equal(
            scenario.deck.cards.filter(card =>
                card.name === FLANKING_MANEUVER_NAME).length,
            2
        );
        assert.equal(
            scenario.deck.cards.filter(card =>
                card.name === OBSTINATE_FURY_NAME).length,
            2
        );
        assert.equal(
            scenario.deck.cards.filter(card =>
                card.name === KREE_PHYSIOLOGY_NAME).length,
            2
        );
        assert.equal(
            scenario.deck.cards.filter(card =>
                card.name === ACCUSATION_NAME).length,
            3
        );
    });

    test('Universal Weapon adds one ATK and one PLA to Ronan while attached', async () => {
        const {players, scenario} = await createGame();
        const [player] = players;
        const villain = scenario.gameZone.currentVillain;
        const weapon = villain.attached.find(card =>
            card.name === UNIVERSAL_WEAPON_NAME);
        assert.ok(weapon);

        const statsWithWeapon = await villain.getEffectiveStats({player});
        assert.equal(statsWithWeapon.attack, 3);
        assert.equal(statsWithWeapon.scheme, 3);

        await weapon.discard({player});

        const statsWithoutWeapon = await villain.getEffectiveStats({player});
        assert.equal(statsWithoutWeapon.attack, 2);
        assert.equal(statsWithoutWeapon.scheme, 2);
    });

    test('¡Se os acusa! has Ronan execute the plan or attack according to the revealed player identity', async () => {
        for (const isAlterEgo of [true, false]) {
            const {match, players, scenario} = await createGame();
            const [player] = players;
            const villain = scenario.gameZone.currentVillain;
            const card = scenario.deck.cards.find(candidate =>
                candidate.name === ACCUSATION_NAME);
            const sideIndex = player.superhero.sides.findIndex(side =>
                isAlterEgo ? side.isAlterEgo : side.isHero);

            assert.ok(card);
            assert.notEqual(sideIndex, -1);
            player.superhero.selectedSide = sideIndex;
            assert.equal(player.isAlterEgo === true, isAlterEgo);

            const powerGem = player.superhero.attached.find(candidate =>
                candidate.name === POWER_GEM_NAME);
            await powerGem.discard({player});

            const abilityType = isAlterEgo ?
                ABILITY_WHEN_REVEALED_ALTEREGO :
                ABILITY_WHEN_REVEALED_HERO;
            const revealAbility = card.abilities.find(ability =>
                ability.abilityType === abilityType);
            assert.ok(revealAbility);
            assert.equal(typeof revealAbility.effect.canRun, 'function');

            const scheme = scenario.gameZone.currentScheme.currentSide;
            const initialThreat = scheme.threat;
            const initialDamage = player.superhero.currentSide.damage;
            if (isAlterEgo) {
                assert.equal(
                    revealAbility.effect.target,
                    TARGET_MAIN_SCHEME
                );
                assert.deepEqual(revealAbility.effect.enemyCondition, {
                    name: RONAN_NAME,
                });
                const validSchemeTargets =
                    await revealAbility.effect.getValidTarget({match, player});
                assert.deepEqual(
                    validSchemeTargets.map(target => target.name),
                    [scheme.name]
                );
            } else {
                assert.deepEqual(revealAbility.effect.enemyCondition, {
                    name: RONAN_NAME,
                });
            }
            if (!isAlterEgo) {
                player.superhero.currentSide.setExhausted(true);
            }

            const reveal = new RevealEncounterEffect({
                card,
                match,
                player,
            });
            await reveal.runEffect({player});
            assert.strictEqual(revealAbility.effect.character, villain);
            const boostTotal = revealAbility.effect.boostResolutionResults
                .reduce((total, result) => total + result.boostValue, 0);

            if (isAlterEgo) {
                assert.equal(
                    await revealAbility.effect.getSchemeValue({match, player}),
                    4
                );
                assert.equal(scheme.threat, initialThreat + 4 + boostTotal);
                assert.equal(player.superhero.currentSide.damage, initialDamage);
            } else {
                assert.equal(
                    await revealAbility.effect.getAttackValue({match, player}),
                    4
                );
                assert.equal(scheme.threat, initialThreat);
                assert.equal(
                    player.superhero.currentSide.damage,
                    initialDamage + 4 + boostTotal
                );
            }
        }
    });

    test('¡Se os acusa! deals one extra boost card to Ronan for the current activation', async () => {
        const {match, players, scenario} = await createGame();
        const [player] = players;
        const villain = scenario.gameZone.currentVillain;
        const cardIndex = scenario.deck.cards.findIndex(candidate =>
            candidate.name === ACCUSATION_NAME);
        assert.notEqual(cardIndex, -1);
        const [card] = scenario.deck.cards.splice(cardIndex, 1);
        const activation = new EnemySchemeEffect({
            enemy: villain,
            match,
        });
        activation.boostCards.push(card);

        assert.equal(typeof card.boostAbility.effect.canRun, 'function');
        const boost = new ResolveBoostEffect({
            card,
            enemyActivation: activation,
            match,
            selectedTarget: villain,
        });
        await boost.runEffect({match, player});

        assert.equal(activation.boostCards.length, 2);
        assert.strictEqual(activation.boostCards[0], card);
        assert.notStrictEqual(activation.boostCards[1], card);
    });

    test('Fisiología kree gives Ronan Tough unless he already has a Tough status', async () => {
        for (const alreadyTough of [false, true]) {
            const {match, players, scenario} = await createGame();
            const [player] = players;
            const ronan = scenario.gameZone.currentVillain;
            const card = scenario.deck.cards.find(candidate =>
                candidate.name === KREE_PHYSIOLOGY_NAME);
            assert.ok(card);

            ronan.tough = alreadyTough ? 1 : 0;
            const damageBefore = player.superhero.damage;
            const [revealAbility] = card.abilities;
            assert.equal(typeof revealAbility.effect.canRun, 'function');
            await revealAbility.effect.runEffect({card, match, player});

            assert.equal(ronan.tough, 1);
            assert.equal(
                player.superhero.damage,
                damageBefore + Number(alreadyTough)
            );
        }
    });

    test('Furia obstinada attacks the player controlling the Power Gem in alter-ego form', async () => {
        const {match, players, scenario} = await createGame({
            playerCount: 2,
        });
        const [gemController, revealer] = players;
        const alterEgoSide = gemController.superhero.sides.findIndex(side =>
            side.isAlterEgo);
        assert.notEqual(alterEgoSide, -1);
        gemController.superhero.selectedSide = alterEgoSide;
        const card = scenario.deck.cards.find(card =>
            card.name === OBSTINATE_FURY_NAME);
        const revealAbility = card.abilities.find(ability =>
            ability.abilityType === ABILITY_WHEN_REVEALED);
        const [attack] = revealAbility.effect.effects;
        const reveal = {surge: false};

        assert.equal(gemController.superhero.currentSide.isAlterEgo, true);
        await revealAbility.effect.runEffect({
            card,
            match,
            player: revealer,
            reveal,
        });

        assert.equal(attack.resolved, true);
        assert.strictEqual(attack.selectedTarget, gemController);
        assert.equal(reveal.surge, false);
    });

    test('Furia obstinada gains Surge if no player controls the Power Gem', async () => {
        const {match, players, scenario} = await createGame();
        const [player] = players;
        const firstScheme = scenario.gameZone.currentScheme;
        firstScheme.currentSide.threat = firstScheme.currentSide.value;
        await scenario.completeMainScheme(firstScheme.currentSide, {
            match,
            player,
        });

        const villain = scenario.gameZone.currentVillain;
        assert.ok(villain.attached.some(card =>
            card.name === POWER_GEM_NAME));
        const card = scenario.deck.cards.find(candidate =>
            candidate.name === OBSTINATE_FURY_NAME);
        const revealAbility = card.abilities.find(ability =>
            ability.abilityType === ABILITY_WHEN_REVEALED);
        const [attack] = revealAbility.effect.effects;
        const reveal = {surge: false};

        await revealAbility.effect.runEffect({
            card,
            match,
            player,
            reveal,
        });

        assert.equal(attack.resolved, false);
        assert.equal(reveal.surge, true);
    });

    test('Furia obstinada gains Surge when Ronan’s attack is skipped or canceled', async () => {
        for (const {canceled, stunned} of [
            {stunned: true},
            {canceled: true},
        ]) {
            const {match, players, scenario} = await createGame();
            const [player] = players;
            const villain = scenario.gameZone.currentVillain;
            const card = scenario.deck.cards.find(candidate =>
                candidate.name === OBSTINATE_FURY_NAME);
            const revealAbility = card.abilities.find(ability =>
                ability.abilityType === ABILITY_WHEN_REVEALED);
            const [attack] = revealAbility.effect.effects;
            const reveal = {surge: false};

            if (stunned) {
                const universalWeapon = villain.attached.find(candidate =>
                    candidate.name === UNIVERSAL_WEAPON_NAME);
                await universalWeapon.discard({player});
                villain.stunned = 1;
                assert.equal(villain.isStunned, true);
            }
            if (canceled) {
                const trigger = attack.trigger.bind(attack);
                attack.trigger = async (...params) => {
                    attack.cancel();

                    return trigger(...params);
                };
            }

            await revealAbility.effect.runEffect({
                card,
                match,
                player,
                reveal,
            });

            assert.equal(attack.resolved, false);
            assert.equal(reveal.surge, true);
            if (stunned) {
                assert.equal(villain.stunned, 0);
            }
        }
    });

    test('Furia obstinada’s Boost ability attaches the Power Gem to Ronan', async () => {
        const {match, players, scenario} = await createGame();
        const [player] = players;
        const ronan = scenario.gameZone.currentVillain;
        const powerGem = player.superhero.attached.find(card =>
            card.name === POWER_GEM_NAME);
        const card = scenario.deck.cards.find(candidate =>
            candidate.name === OBSTINATE_FURY_NAME);

        await card.boostAbility.effect.runEffect({
            card,
            match,
            player,
        });

        assert.strictEqual(powerGem.attachedTo, ronan);
        assert.equal(powerGem.attachedTo.name, RONAN_NAME);
        assert.ok(ronan.attached.includes(powerGem));
    });

    test('Maniobra de pinza adds its Hinder threat and lets the initial player exhaust Milano', async () => {
        const {match, players, scenario} = await createGame({
            playerCount: 2,
        });
        const [initialPlayer, otherPlayer] = players;
        const milano = initialPlayer.supports.find(card =>
            card.name === MILANO_NAME);
        const sideSchemes = scenario.deck.cards.filter(card =>
            card.name === FLANKING_MANEUVER_NAME);
        const [sideScheme] = sideSchemes;

        assert.equal(sideSchemes.length, 2);
        assert.ok(milano);
        assert.ok(sideScheme);
        assert.equal(sideScheme.hinder, 4);
        assert.equal(sideScheme.accelerationIcons, 2);

        const accelerationIconsBefore = match.accelerationIcons;
        await new PutPlayEffect({
            card: sideScheme,
            controller: scenario,
            match,
        }).runEffect({match, player: initialPlayer});
        assert.equal(sideScheme.threat, 7);
        assert.equal(match.accelerationIcons, accelerationIconsBefore + 2);

        const action = sideScheme.abilities.find(ability =>
            ability.abilityType === ABILITY_FIRST_PLAYER_ACTION);
        assert.ok(action);
        assert.equal(await action.canRun({
            card: sideScheme,
            match,
            player: otherPlayer,
        }), false);
        assert.equal(await action.canRun({
            card: sideScheme,
            match,
            player: initialPlayer,
        }), true);

        const mainScheme = scenario.gameZone.currentScheme.currentSide;
        const mainSchemeThreatBefore = mainScheme.threat;
        const acceleration = new AccelerateSchemeEffect({
            match,
            selectedTarget: mainScheme,
        });
        const accelerationBase = await acceleration.getAccelerationBase(
            mainScheme,
            {match, player: initialPlayer}
        );
        await acceleration.execute({match, player: initialPlayer});
        assert.equal(
            mainScheme.threat - mainSchemeThreatBefore,
            accelerationBase + match.accelerationIcons + match.accelerationTokens
        );

        const actionParams = {
            ability: action,
            card: sideScheme,
            match,
            player: initialPlayer,
        };
        const exhaustCost = await action.arrow.getEffect(actionParams);
        assert.deepEqual(await exhaustCost.getValidTarget({
            ...actionParams,
            isCost: true,
        }), [milano]);

        await action.resolveAbility(actionParams);

        assert.equal(milano.exhausted, true);
        assert.equal(sideScheme.threat, 4);
    });

    test('stage two moves the Power Gem to Ronan and stores a boost on a later reveal', async () => {
        const {match, players, scenario} = await createGame();
        const [initialPlayer] = players;
        const firstScheme = scenario.gameZone.currentScheme;
        firstScheme.currentSide.threat = firstScheme.currentSide.value;

        await scenario.completeMainScheme(firstScheme.currentSide, {
            match,
            player: initialPlayer,
        });

        const villain = scenario.gameZone.currentVillain;
        const powerGem = villain.attached.find(card =>
            card.name === POWER_GEM_NAME);
        const stageTwoScheme = scenario.gameZone.currentScheme;
        const stageTwoA = stageTwoScheme.sides.find(side =>
            side.isMainScheme && side.final === undefined);
        const revealAbility = stageTwoA.abilities.find(ability =>
            ability.abilityType === ABILITY_WHEN_REVEALED);

        assert.ok(powerGem);
        assert.strictEqual(powerGem.attachedTo, villain);
        assert.equal(stageTwoScheme.currentSide.stage, 2);
        assert.ok(revealAbility);

        await revealAbility.resolveAbility({
            card: stageTwoA,
            match,
            player: initialPlayer,
        });

        assert.equal(villain.faceDown.length, 1);
        assert.equal(villain.faceDown[0].isFutureBoost, true);
    });

    test('Ronan gets an extra boost only while the activating player controls the Gem', async () => {
        const {match, players, scenario} = await createGame();
        const [initialPlayer] = players;
        const villain = scenario.gameZone.currentVillain;
        const activate = async () => {
            const activation = new EnemySchemeEffect({enemy: villain, match});
            activation.execute = async () => {};
            activation.getActivationCharacterData = async () => ({});
            activation.getCharacterDialogData = async () => ({});
            await activation.runEffect({match, player: initialPlayer});

            return activation;
        };

        assert.equal((await activate()).boostCards.length, 1);
        const firstScheme = scenario.gameZone.currentScheme;
        firstScheme.currentSide.threat = firstScheme.currentSide.value;
        await scenario.completeMainScheme(firstScheme.currentSide, {
            match,
            player: initialPlayer,
        });
        assert.equal((await activate()).boostCards.length, 0);
    });

    test('Fanatismo initializes each copy with one base Fury counter plus one per player', async () => {
        const {match, players, scenario} = await createGame({
            playerCount: 2,
        });
        const villain = scenario.gameZone.currentVillain;
        const fanaticisms = scenario.deck.cards.filter(card =>
            card.name === FANATICISM_NAME);
        const [first, second] = fanaticisms;

        assert.equal(fanaticisms.length, 2);
        for (const card of [first, second]) {
            const putPlay = new PutPlayEffect({
                card,
                controller: scenario,
                match,
                target: TARGET_VILLAIN,
            });
            await putPlay.runEffect({match, player: players[0]});

            assert.strictEqual(card.attachedTo, villain);
            assert.equal(card.uses, 3);
            assert.equal(card.counters, 3);
            assert.ok(card.abilities.every(ability =>
                typeof ability.effect?.canRun === 'function'));
        }

        assert.equal(first.counters, 3);
        assert.equal(second.counters, 3);
    });

    test('Fanatismo grants Overkill and Piercing during Ronan attacks and loses a counter after each attack', async () => {
        const {match, players, scenario} = await createGame();
        const [player] = players;
        const villain = scenario.gameZone.currentVillain;
        const fanaticism = scenario.deck.cards.find(card =>
            card.name === FANATICISM_NAME);
        const getAttachedAttackBonus = () => villain.attached.reduce(
            (total, card) => total + (card.card.attack || 0),
            0
        );
        const initialAttachedAttackBonus = getAttachedAttackBonus();
        const baseAttack = (await villain.getEffectiveStats({player})).attack;
        const putPlay = new PutPlayEffect({
            card: fanaticism,
            controller: scenario,
            match,
            target: TARGET_VILLAIN,
        });
        await putPlay.runEffect({match, player});

        assert.equal(fanaticism.uses, 2);
        assert.equal(fanaticism.counters, 2);
        assert.equal(
            (await villain.getEffectiveStats({player})).attack,
            baseAttack + 1
        );

        const attackKeywordsByAttack = [];
        const resolveAttack = async () => {
            const attack = new EnemyAttackEffect({
                enemy: villain,
                match,
                selectedTarget: player,
                giveBoost: false,
            });
            attack.defense = async () => {
                // Avoid ending the game before the delayed counter removal.
                attack.preventDamage = Number.MAX_SAFE_INTEGER;
                attackKeywordsByAttack.push({
                    overkill: attack.overkill,
                    piercing: attack.piercing,
                    delayedEffects: attack.delayedEffects.length,
                });
            };
            attack.getCharacterDialogData = async () => ({});
            await attack.runEffect({match, player});

            return attack;
        };

        const firstAttack = await resolveAttack();
        assert.deepEqual(attackKeywordsByAttack[0], {
            overkill: true,
            piercing: true,
            delayedEffects: 1,
        });
        assert.equal(firstAttack.delayedEffects[0].resolved, true);
        assert.equal(
            firstAttack.delayedEffects[0].effect.selectedTarget?.name,
            FANATICISM_NAME
        );
        assert.equal(fanaticism.counters, 1);
        assert.equal(fanaticism.isInPlay, true);

        await resolveAttack();
        assert.equal(fanaticism.isInPlay, false);
        assert.ok(scenario.deck.discardPile.includes(fanaticism));

        assert.deepEqual(attackKeywordsByAttack, [
            {overkill: true, piercing: true, delayedEffects: 1},
            {overkill: true, piercing: true, delayedEffects: 1},
        ]);
        assert.equal(fanaticism.attachedTo, undefined);
        assert.equal(villain.attached.includes(fanaticism), false);
        assert.equal(
            (await villain.getEffectiveStats({player})).attack,
            baseAttack + getAttachedAttackBonus() - initialAttachedAttackBonus
        );
        const [modifyAttack, delayed] =
            fanaticism.abilities[0].effect.effects;
        assert.equal(EFFECT_MODIFY_ATTACK, modifyAttack.effectType);
        assert.equal(TARGET_EFFECT, modifyAttack.target);
        assert.equal(EFFECT_DELAYED, delayed.effectType);
        assert.equal(EFFECT_REMOVE_COUNTER, delayed.effect.effectType);
    });

    test('Tactical Superiority attaches or adds threat and prevents moving the Gem off Ronan', async () => {
        const {match, players, scenario} = await createGame();
        const [initialPlayer] = players;
        const firstScheme = scenario.gameZone.currentScheme;
        firstScheme.currentSide.threat = firstScheme.currentSide.value;
        await scenario.completeMainScheme(firstScheme.currentSide, {
            match,
            player: initialPlayer,
        });

        const tactical = scenario.deck.cards.find(card =>
            card.name === TACTICAL_SUPERIORITY_NAME);
        assert.ok(tactical);
        assert.equal(tactical.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        await new PutPlayEffect({
            card: tactical,
            controller: scenario,
            match,
        }).runEffect({
            match,
            player: initialPlayer,
            selectedCard: tactical,
            selectedCardDeck: scenario.deck,
        });
        const revealAbility = tactical.abilities.find(ability =>
            ability.abilityType === ABILITY_WHEN_REVEALED);
        assert.ok(revealAbility);
        await revealAbility.resolveAbility({
            card: tactical,
            match,
            player: initialPlayer,
        });

        assert.equal(tactical.threat, 3);

        const villain = scenario.gameZone.currentVillain;
        const gem = villain.attached.find(card =>
            card.name === POWER_GEM_NAME);
        const moveGem = match.effectsFactory.createEffect({
            type: EFFECT_ATTACH,
            params: {
                card: gem,
                target: TARGET_INITIAL_PLAYER_SUPERHERO,
            },
        });
        const validationAbility = tactical.abilities.find(ability =>
            ability.validation);

        assert.ok(validationAbility);
        assert.equal(moveGem.effectType, EFFECT_ATTACH);
        assert.ok(match.inPlayCards.includes(tactical));
        assert.equal(validationAbility.validation.isInvalidTarget({
            effect: moveGem,
            match,
            player: initialPlayer,
            targetCard: initialPlayer.superhero,
        }), true);

        const blockedTargets = await moveGem.getValidTarget({
            match,
            player: initialPlayer,
        });
        assert.equal(blockedTargets.length, 0);
        const attachToRonan = match.effectsFactory.createEffect({
            type: EFFECT_ATTACH,
            params: {
                card: gem,
                target: TARGET_VILLAIN,
            },
        });
        const sameHostTargets = await attachToRonan.getValidTarget({
            match,
            player: initialPlayer,
        });
        assert.equal(sameHostTargets.length, 1);
        assert.strictEqual(sameHostTargets[0], villain);
    });

    test('Ronan II reveals Power Cut and the Weapon action returns it to the deck', async () => {
        const {match, players, scenario} = await createGame();
        const [initialPlayer] = players;
        const firstVillain = scenario.gameZone.currentVillain;
        await scenario.selectVillain(initialPlayer, firstVillain);
        const villain = scenario.gameZone.currentVillain;
        const powerCut = scenario.gameZone.cards.find(card =>
            card.name === POWER_CUT_NAME);
        const milano = initialPlayer.supports.find(card =>
            card.name === MILANO_NAME);

        assert.equal(villain.stage, 2);
        assert.ok(powerCut);
        assert.equal(powerCut.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.equal(powerCut.threat, 3);
        await powerCut.boostAbility.resolveAbility({
            card: powerCut,
            match,
            player: initialPlayer,
        });
        assert.equal(milano.exhausted, true);

        const weapon = villain.attached.find(card =>
            card.name === UNIVERSAL_WEAPON_NAME);
        const action = weapon.abilities.find(ability =>
            ability.abilityType === ABILITY_HERO_ACTION);
        assert.ok(action);
        await action.resolveAbility({
            card: weapon,
            match,
            player: initialPlayer,
        });

        assert.equal(initialPlayer.superhero.damage, 2);
        assert.equal(initialPlayer.encounters.length, 1);
        assert.ok(scenario.deck.cards.includes(weapon));
        assert.equal(villain.getKeyword(KEYWORD_STALWART), false);
    });

    test('Expert Ronan III reveals Tactical Superiority and moves the Power Gem to himself', async () => {
        const {players, scenario} = await createGame({expert: true});
        const [initialPlayer] = players;
        const secondVillain = scenario.gameZone.currentVillain;
        assert.equal(secondVillain.stage, 2);

        await scenario.selectVillain(initialPlayer, secondVillain);

        const stageThreeVillain = scenario.gameZone.currentVillain;
        const tactical = scenario.gameZone.cards.find(card =>
            card.name === TACTICAL_SUPERIORITY_NAME);
        const powerGem = stageThreeVillain.attached.find(card =>
            card.name === POWER_GEM_NAME);
        assert.equal(stageThreeVillain.stage, 3);
        assert.ok(tactical);
        assert.ok(powerGem);
        assert.equal(tactical.threat, 2);
    });

    test('the final scheme blocks threat removal only while the Gem is attached to Ronan', async () => {
        const {match, players, scenario} = await createGame();
        const [initialPlayer] = players;
        const firstScheme = scenario.gameZone.currentScheme;
        firstScheme.currentSide.threat = firstScheme.currentSide.value;
        await scenario.completeMainScheme(firstScheme.currentSide, {
            match,
            player: initialPlayer,
        });

        const scheme = scenario.gameZone.currentScheme;
        const villain = scenario.gameZone.currentVillain;
        const removeThreat = new RemoveThreatEffect({
            match,
            target: TARGET_MAIN_SCHEME,
            threat: 1,
        });

        assert.deepEqual(
            await removeThreat.getValidTarget({match, player: initialPlayer}),
            []
        );
        const powerGem = villain.attached.find(card =>
            card.name === POWER_GEM_NAME);
        await match.effectsFactory.createEffect({
            type: EFFECT_ATTACH,
            params: {
                card: powerGem,
                target: TARGET_INITIAL_PLAYER_SUPERHERO,
            },
        }).runEffect({match, player: initialPlayer});

        const availableTargets = await removeThreat.getValidTarget({
            match,
            player: initialPlayer,
        });
        assert.ok(availableTargets.includes(scheme.currentSide));
    });

    test('Kree Command Ship can cancel another player\'s encounter-deck treachery and Universal Weapon grants Stalwart', async () => {
        const {match, players, scenario} = await createGame({
            playerCount: 2,
        });
        const [initialPlayer, otherPlayer] = players;
        const commandShip = scenario.gameZone.cards.find(card =>
            card.name === KREE_COMMAND_SHIP_NAME);
        const interrupt = commandShip.abilities.find(ability =>
            ability.abilityType === ABILITY_INTERRUPT);
        const [interruptTrigger] =
            commandShip.triggers[TRIGGER_TREACHERY_REVEAL][PRIORITY_INTERRUPT];
        const milano = initialPlayer.supports.find(card =>
            card.name === MILANO_NAME);
        const weapon = scenario.gameZone.currentVillain.attached.find(card =>
            card.name === UNIVERSAL_WEAPON_NAME);
        const treachery = scenario.deck.cards.find(card => card.isTreachery);
        const deckReveal = new RevealEncounterEffect({
            fromEncounterDeck: true,
            match,
            selectedTarget: treachery,
        });
        const discardReveal = new RevealEncounterEffect({
            match,
            selectedTarget: treachery,
        });

        assert.ok(interrupt);
        assert.ok(interruptTrigger);
        assert.ok(milano);
        assert.equal(interrupt.effect.effectType, EFFECT_CANCEL_ENCOUNTER);
        assert.equal(interrupt.effect.type, CARD_TYPE_TREACHERY);
        assert.equal(interrupt.effect.full, false);
        assert.equal(interruptTrigger.abilityPlayer, 'match.initialPlayer');
        const exhaustMilano = interrupt.arrow.cost.effects[0];
        milano.controller = otherPlayer;
        assert.equal(exhaustMilano.effectType, EFFECT_EXHAUST);
        assert.equal(exhaustMilano.target, TARGET_ALL_SUPPORTS);
        assert.equal(exhaustMilano.condition.name, MILANO_NAME);
        assert.equal(exhaustMilano.isCost, true);
        assert.ok((await exhaustMilano.getValidTarget({
            match,
            player: initialPlayer,
        })).includes(milano));
        assert.ok(treachery);
        assert.equal(await interrupt.canRun({
            ...deckReveal.getTriggersParams({player: initialPlayer}),
            card: commandShip,
            match,
            player: initialPlayer,
        }), true);
        assert.equal(await interrupt.canRun({
            ...discardReveal.getTriggersParams({player: initialPlayer}),
            card: commandShip,
            match,
            player: initialPlayer,
        }), false);
        const otherRevealParams = {
            ...deckReveal.getTriggersParams({player: otherPlayer}),
            match,
            player: otherPlayer,
        };
        assert.equal(await interruptTrigger.canTrigger(otherRevealParams), true);
        assert.strictEqual(
            interruptTrigger.getAbilityParams(otherRevealParams).player,
            initialPlayer
        );
        assert.strictEqual(
            new Engine()._getPlayersTriggers(
                [interruptTrigger],
                otherRevealParams
            )[0],
            initialPlayer
        );
        await interruptTrigger.runTrigger({
            ...otherRevealParams,
            arrowPaid: true,
        });
        assert.equal(deckReveal.canceled, CANCEL_ENCOUNTER_REVEAL);
        assert.ok(weapon);
        assert.equal(
            scenario.gameZone.currentVillain.getKeyword(KEYWORD_STALWART),
            true
        );
        assert.ok(weapon.abilities.some(ability =>
            ability.abilityType === ABILITY_HERO_ACTION));
    });

    test('the initial player can use Milano, and the encounter deck contains only valid scenario cards', async () => {
        const {match, players, scenario} = await createGame({
            playerCount: 2,
        });
        const [initialPlayer, otherPlayer] = players;
        const milano = initialPlayer.supports.find(card =>
            card.name === MILANO_NAME);
        milano.controller = otherPlayer;
        const firstScheme = scenario.gameZone.currentScheme.currentSide;
        const action = firstScheme.abilities.find(ability =>
            ability.abilityType === ABILITY_FIRST_PLAYER_ACTION);

        assert.ok(action);
        assert.equal(await action.canRun({
            card: firstScheme,
            match,
            player: otherPlayer,
        }), false);
        assert.equal(await action.canRun({
            card: firstScheme,
            match,
            player: initialPlayer,
        }), true);
        await action.resolveAbility({
            card: firstScheme,
            match,
            player: initialPlayer,
        });

        assert.equal(milano.exhausted, true);
        assert.equal(firstScheme.threat, 1);
        assert.ok(scenario.deck.cards.every(card => card.set !== SET ||
            [
                FANATICISM_NAME,
                FLANKING_MANEUVER_NAME,
                OBSTINATE_FURY_NAME,
                POWER_CUT_NAME,
                TACTICAL_SUPERIORITY_NAME,
                KREE_PHYSIOLOGY_NAME,
                ACCUSATION_NAME,
            ].includes(card.name)));
        assert.equal(EFFECT_REMOVE_THREAT, action.effect.effectType);
        assert.equal(TARGET_THIS, action.effect.target);
    });
});
