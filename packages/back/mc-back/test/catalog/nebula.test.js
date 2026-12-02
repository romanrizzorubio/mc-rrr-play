import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_SPECIAL,
    ABILITY_WHEN_REVEALED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_RESOURCE,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    CHARACTER_VILLAIN,
    DIALOG_PAY_COST,
    DIALOG_DISCARD_ORDER,
    DIALOG_ENCOUNTERS_REVEAL,
    DIALOG_REVEAL_CARDS,
    DIALOG_SELECT_CARD,
    EFFECT_ADD_KEYWORD,
    EFFECT_CHAINED,
    EFFECT_DELAYED,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DISCARD_UNTIL,
    EFFECT_DO_IF,
    EFFECT_DO_IF_TAKE_DAMAGE,
    EFFECT_ENEMY_ATTACK,
    EFFECT_ENEMY_SCHEME,
    EFFECT_PLACE_COUNTERS,
    EFFECT_PLACE_THREAT,
    EFFECT_PREVENT_DAMAGE,
    EFFECT_REVEAL_ENCOUNTER,
    EFFECT_RESOLVE_SPECIAL_ABILITY,
    EFFECT_SHOW_CARDS,
    EFFECT_STUN,
    EFFECT_STORE_BOOST,
    EFFECT_TAKE_DAMAGE,
    EFFECT_TOUGH,
    PRIORITY_FORCED_INTERRUPT,
    RESOURCE_MENTAL,
    STATUS_STALWART,
    TARGET_ACTIVATION,
    TARGET_ATTACHED,
    TARGET_CONDITION_CARD,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENVIRONMENT,
    TARGET_EFFECT,
    TARGET_MAIN_SCHEME,
    TARGET_SOURCE,
    TARGET_YOU,
    TARGET_VILLAIN,
    TRAIT_TECH,
    TRAIT_TECHNIQUE,
    TRIGGER_CHARACTER_GET_KEYWORD,
    TRIGGER_CHARACTER_GET_RETALIATE,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
    TRIGGER_VILLAIN_ACTIVATES,
} from 'mc-shared';
import blackPanther from '../../../mc-data/seed/catalog/heroes/blackpanther.js';
import captainAmerica from '../../../mc-data/seed/catalog/heroes/captain-america.js';
import nebula from '../../../mc-data/seed/catalog/scenarios/nebula.js';
import shipCommand from '../../../mc-data/seed/catalog/sets/ship-command.js';
import {DefeatEffect} from '../../src/effects/defeat-effect.js';
import {PlayVillainPhaseEffect} from '../../src/effects/play-villain-phase-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';
import {PlayerZone} from '../../src/model/match/player-zone.js';
import {Calc} from '../../src/engine/calc.js';
import {DealDamageEffect} from '../../src/effects/deal-damage-effect.js';
import {DiscardFromGameEffect} from '../../src/effects/discard-from-game-effect.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';
import {ResolveBoostEffect} from '../../src/effects/resolve-boost-effect.js';
import {ToughEffect} from '../../src/effects/tough-effect.js';

const SET = 'nebula';
const VILLAIN_NAME = 'Nébula';
const AMBITION_NAME = 'Ambición sin escrúpulos';
const EVASIVE_MANOEUVERS_NAME = 'Maniobras evasivas';
const IRON_RESOLVE_NAME = 'Constancia férrea';
const MASTERY_WITH_WEAPONS_NAME = 'Maestría con las armas';
const OPEN_GUARD_NAME = 'Guardia abierta';
const KILLING_INTENT_NAME = 'Intenciones asesinas';
const FLYING_BARREL_NAME = 'Tonel volado';
const EVASION_SHIP_NAME = 'Nave de Nébula';
const READY_FOR_COMBAT_NAME = 'Lista para el combate';
const RUTHLESS_NAME = 'Despiadada';
const TECHNIQUE_ATTACHMENT_CONDITION = {
    isAttachment: true,
    traits: TRAIT_TECHNIQUE,
};
const TECHNIQUE_SPECIAL_SELECTION_TITLE =
    '¿Qué capacidad Especial quieres resolver?';
const TECHNIQUE_SPECIAL_BOOST_SELECTION_TITLE =
    'Se va a resolver la siguiente técnica';
const TECHNIQUE_SPECIAL_RESOLUTION_TITLE =
    'Resolución de la capacidad Especial';
const TECHNIQUE_SPECIAL_RESOLUTION_SUBTITLE =
    'Se va a resolver la capacidad Especial de esta Técnica.';
const SHIP_COMMAND_SET = 'ship-command';

const testAttachmentConfig = (
    name,
    {trait = TRAIT_TECHNIQUE, special = false} = {},
) => ({
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name,
        set: 'nebula-test',
        image: 'scenarios/nebula-test/00001.png',
        ...(trait ? {traits: [trait]} : {}),
        attach: TARGET_VILLAIN,
        ...(special ? {
            abilities: [
                {
                    type: ABILITY_SPECIAL,
                    params: {
                        name: 'Especial',
                        effect: {
                            type: EFFECT_TAKE_DAMAGE,
                            params: {target: TARGET_YOU, damage: 1},
                        },
                    },
                },
            ],
        } : {}),
    },
});

const createMatch = async ({
    expert = false,
    includeSecondPlayer = true,
    confirmMay = true,
    paymentResourceCount = 1,
    cancelPayment = false,
} = {}) => {
    const dialogs = [];
    const match = new Match({
        name: 'nebula-test',
        mc: {
            mcSocket: {send() {}},
            data: {
                async getSetConfig(id) {
                    return id === SHIP_COMMAND_SET ?
                        structuredClone(shipCommand.config) :
                        undefined;
                },
            },
        },
    });
    match.persist = async () => {};
    match.refresh = async () => {};
    match.skipSurgeNotification = true;
    match.openDialog = async dialog => {
        dialogs.push(dialog);
        if (dialog.dialogType === DIALOG_PAY_COST) {
            if (cancelPayment) {
                return undefined;
            }

            const cards = dialog.data.cards.hand.slice(
                0,
                paymentResourceCount
            );
            const resources = cards.flatMap(({resources: icons}) => icons);

            return {
                paid: {
                    hand: cards.map(({id}) => ({id})),
                    generators: [],
                },
                resources,
                fullyPaid: resources.length === dialog.data.cost,
            };
        }
        if (dialog.dialogType === DIALOG_SELECT_CARD) {
            return {selected: [{id: dialog.data.cards[0].id}]};
        }
        if (dialog.dialogType === DIALOG_DISCARD_ORDER) {
            return {
                selected: dialog.data.cards.map(({id}) => ({id})),
            };
        }
        if (dialog.dialogType === 'confirm') {
            return {confirmed: confirmMay};
        }
        if (dialog.dialogType === 'list') {
            return {selected: {id: 0}};
        }

        return {
            selected: dialog.data?.cards?.[0] ??
                dialog.data?.options?.[0],
        };
    };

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
        ...(includeSecondPlayer ? [
            createPlayer(captainAmerica.config, 'Otro jugador', false),
        ] : []),
    ];
    const [player] = players;
    match.currentPlayer = player;
    match.currentTurnPlayer = player;

    const scenarioConfig = structuredClone(nebula.config);
    scenarioConfig.sets = [SHIP_COMMAND_SET];
    scenarioConfig.defaultSets = [];
    const scenario = await factory.createScenario(scenarioConfig);
    match.addScenario(scenario);

    const setupCards = [
        factory.cardsFactory.createGameCardFromConfig(
            testAttachmentConfig('Técnica de preparación', {
                special: true,
            }),
            {owner: scenario},
        ),
        factory.cardsFactory.createGameCardFromConfig(
            testAttachmentConfig('Accesorio Tecnología', {
                trait: TRAIT_TECH,
            }),
            {owner: scenario},
        ),
        factory.cardsFactory.createGameCardFromConfig(
            testAttachmentConfig('Técnica restante'),
            {owner: scenario},
        ),
    ];
    let scenarioAmbitionCopies = [];
    let scenarioEvasiveManeuversCopies = [];
    let scenarioIronResolveCopies = [];
    let scenarioMasteryWithWeaponsCopies = [];
    let scenarioOpenGuardCopies = [];
    let scenarioKillingIntentCopies = [];
    let scenarioFlyingBarrelCopies = [];
    let scenarioReadyForCombatCopies = [];
    let scenarioRuthlessCopies = [];
    let scenarioDeckCardCount = 0;
    const selectVillain = scenario.selectVillain.bind(scenario);
    scenario.selectVillain = async (...params) => {
        scenarioDeckCardCount = scenario.deck.cards.length;
        scenarioAmbitionCopies = scenario.deck.cards.filter(card =>
            card.name === AMBITION_NAME);
        scenarioEvasiveManeuversCopies = scenario.deck.cards.filter(card =>
            card.name === EVASIVE_MANOEUVERS_NAME);
        scenarioIronResolveCopies = scenario.deck.cards.filter(card =>
            card.name === IRON_RESOLVE_NAME);
        scenarioMasteryWithWeaponsCopies = scenario.deck.cards.filter(card =>
            card.name === MASTERY_WITH_WEAPONS_NAME);
        scenarioOpenGuardCopies = scenario.deck.cards.filter(card =>
            card.name === OPEN_GUARD_NAME);
        scenarioKillingIntentCopies = scenario.deck.cards.filter(card =>
            card.name === KILLING_INTENT_NAME);
        scenarioFlyingBarrelCopies = scenario.deck.cards.filter(card =>
            card.name === FLYING_BARREL_NAME);
        scenarioReadyForCombatCopies = scenario.deck.cards.filter(card =>
            card.name === READY_FOR_COMBAT_NAME);
        scenarioRuthlessCopies = scenario.deck.cards.filter(card =>
            card.name === RUTHLESS_NAME);
        scenario.deck.cards = setupCards.slice();
        scenario.selectVillain = selectVillain;

        return selectVillain(...params);
    };

    await scenario.initScenario(match.createObligations(), expert);
    await match.resolveSetupDecks();
    match.playing = true;
    match.phase = 'players';

    return {
        dialogs,
        factory,
        match,
        player,
        players,
        scenario,
        scenarioAmbitionCopies,
        scenarioEvasiveManeuversCopies,
        scenarioIronResolveCopies,
        scenarioMasteryWithWeaponsCopies,
        scenarioOpenGuardCopies,
        scenarioKillingIntentCopies,
        scenarioFlyingBarrelCopies,
        scenarioReadyForCombatCopies,
        scenarioRuthlessCopies,
        scenarioDeckCardCount,
        setupCards,
    };
};

const createStageThreeMatch = async options => {
    const stageThree = await createMatch({...options, expert: true});
    await new DefeatEffect({
        match: stageThree.match,
        selectedTarget: stageThree.match.villain,
    }).runEffect({match: stageThree.match, player: stageThree.player});

    return stageThree;
};

const createFillerTreachery = (factory, owner, name) =>
    factory.cardsFactory.createGameCardFromConfig({
        type: CARD_TYPE_TREACHERY,
        params: {name, set: 'nebula-test', boost: 0},
    }, {owner});

const createResource = (factory, owner, name) =>
    factory.cardsFactory.createGameCardFromConfig({
        type: CARD_TYPE_RESOURCE,
        params: {name, resources: [RESOURCE_MENTAL]},
    }, {owner});

const reveal = (match, card, player) =>
    new RevealEncounterEffect({
        match,
        selectedTarget: card,
    }).runEffect({match, player});

const attachToVillain = async (factory, match, player, name, options) => {
    const card = factory.cardsFactory.createGameCardFromConfig(
        testAttachmentConfig(name, options),
        {owner: match.scenario},
    );
    await new PutPlayEffect({
        card,
        controller: match.scenario,
        match,
        selectedTarget: match.villain,
    }).runEffect({match, player, card});

    return card;
};

const attachAmbitionToNebula = async (factory, match, player) => {
    const card = factory.cardsFactory.createGameCardFromConfig(
        structuredClone(nebula.config.cards[0].card),
        {owner: match.scenario},
    );
    await new PutPlayEffect({
        card,
        controller: match.scenario,
        match,
        selectedTarget: match.villain,
    }).runEffect({match, player, card});

    return card;
};

const attachOpenGuardToNebula = async (factory, match, player) => {
    const config = nebula.config.cards.find(({card}) =>
        card.params.name === OPEN_GUARD_NAME).card;
    const card = factory.cardsFactory.createGameCardFromConfig(
        structuredClone(config),
        {owner: match.scenario},
    );
    await new PutPlayEffect({
        card,
        controller: match.scenario,
        match,
        selectedTarget: match.villain,
    }).runEffect({match, player, card});

    return card;
};

const triggerNebulaActivation = (match, player) =>
    match.trigger(
        PRIORITY_FORCED_INTERRUPT,
        [TRIGGER_VILLAIN_ACTIVATES],
        {
            player,
            effect: {character: match.villain},
        },
    );

describe('Nebula scenario', () => {
    test('defines the supplied Villain stages, main schemes, and encounter sets', () => {
        assert.equal(nebula._id, SET);
        assert.equal(nebula.name, VILLAIN_NAME);
        assert.equal(nebula.folder, SET);
        assert.equal(nebula.config.name, SET);
        assert.deepEqual(
            nebula.config.villains.map(({params}) => params.stage),
            [1, 2],
        );
        assert.deepEqual(
            nebula.config.expertVillains.map(({params}) => params.stage),
            [2, 3],
        );
        assert.deepEqual(
            nebula.config.mainSchemes.map(([sideA, sideB]) => [
                sideA.params.stage,
                sideB.params.startingThreat,
                sideB.params.value,
                sideB.params.accelerationCalc.conditions,
            ]),
            [
                [1, [2, true], [6, true], {name: EVASION_SHIP_NAME}],
                [2, [3, true], [9, true], {name: EVASION_SHIP_NAME}],
            ],
        );
        assert.equal(nebula.config.mainSchemes[1][1].params.final, true);
        assert.deepEqual(
            nebula.config.sets,
            ['standard', 'power-stone', SHIP_COMMAND_SET],
        );
        assert.deepEqual(nebula.config.defaultSets, ['space-pirates']);
        assert.equal(
            nebula.config.setAsideCards[0].card.params.name,
            EVASION_SHIP_NAME,
        );
    });

    test('adds two Ambición sin escrúpulos attachments to the scenario encounter deck', async () => {
        const {scenarioAmbitionCopies} = await createMatch();
        const card = nebula.config.cards[0].card;

        assert.equal(nebula.config.cards[0].count, 2);
        assert.equal(card.type, CARD_TYPE_ATTACHMENT);
        assert.equal(card.params.name, AMBITION_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16094.png');
        assert.deepEqual(card.params.traits, [TRAIT_TECHNIQUE]);
        assert.equal(card.params.boost, 0);
        assert.deepEqual(card.params.attach, {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        });
        assert.equal(scenarioAmbitionCopies.length, 2);
        scenarioAmbitionCopies.forEach(copy => {
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
            assert.equal(
                typeof copy.boostAbility.effect.canRun,
                'function',
            );
        });

        const special = card.params.abilities.find(({type}) =>
            type === ABILITY_SPECIAL);
        assert.equal(special.params.effect.type, EFFECT_PLACE_THREAT);
        assert.equal(special.params.effect.params.target, TARGET_MAIN_SCHEME);
        assert.equal(special.params.effect.params.threat, 1);

        const damageLimit = card.params.abilities.find(({type}) =>
            type === ABILITY_CONSTANT);
        assert.equal(
            damageLimit.params.trigger,
            TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
        );
        assert.deepEqual(damageLimit.params.triggerParams, {
            target: TARGET_ATTACHED,
        });
        assert.deepEqual(damageLimit.params.condition, {
            'effect.isAttack': true,
            triggeredTargetDamage: '>5',
        });
        assert.equal(damageLimit.params.effect.type, EFFECT_PREVENT_DAMAGE);
        assert.equal(damageLimit.params.effect.params.target, TARGET_EFFECT);
        assert.deepEqual(
            damageLimit.params.effect.params.paramsCalc,
            {target: 'triggeredTargetDamage', plus: -5},
        );
        assert.equal(card.params.boostAbility.type, ABILITY_BOOST);
        assert.equal(
            card.params.boostAbility.params.effect.type,
            EFFECT_DELAYED,
        );
        assert.equal(
            card.params.boostAbility.params.effect.params.target,
            TARGET_ACTIVATION,
        );
        assert.equal(
            card.params.boostAbility.params.effect.params.effect.params
                .effects[1].type,
            EFFECT_RESOLVE_SPECIAL_ABILITY,
        );
        assert.deepEqual(
            card.params.boostAbility.params.effect.params.effect.params
                .effects[1].params.selectionTitle,
            TECHNIQUE_SPECIAL_BOOST_SELECTION_TITLE,
        );
    });

    test('adds two Intenciones asesinas side schemes with their When Revealed effect', async () => {
        const {scenarioKillingIntentCopies} = await createMatch();
        const entry = nebula.config.cards.find(({card}) =>
            card.params.name === KILLING_INTENT_NAME);
        const card = entry.card;

        assert.equal(entry.count, 2);
        assert.equal(card.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.equal(card.params.name, KILLING_INTENT_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16099.png');
        assert.deepEqual(card.params.startingThreat, [2, true]);
        assert.equal(card.params.boost, 3);
        assert.equal(scenarioKillingIntentCopies.length, 2);
        assert.deepEqual(
            nebula.config.cards.map(({card: configCard}) =>
                configCard.params.image),
            [
                'scenarios/nebula/16094.png',
                'scenarios/nebula/16095.png',
                'scenarios/nebula/16096.png',
                'scenarios/nebula/16097.png',
                'scenarios/nebula/16098.png',
                'scenarios/nebula/16099.png',
                'scenarios/nebula/16100.png',
                'scenarios/nebula/16101.png',
                'scenarios/nebula/16102.png',
            ],
        );

        const [whenRevealed] = card.params.abilities;
        assert.equal(whenRevealed.type, ABILITY_WHEN_REVEALED);
        assert.equal(whenRevealed.params.effect.type, EFFECT_CHAINED);
        const [discardUntil, revealEncounter] =
            whenRevealed.params.effect.params.effects;
        assert.deepEqual(discardUntil, {
            type: EFFECT_DISCARD_UNTIL,
            params: {
                target: TARGET_ENCOUNTER_DECK,
                condition: {
                    isAttachment: true,
                    traits: TRAIT_TECHNIQUE,
                },
                showDiscardedCards: true,
            },
        });
        assert.deepEqual(revealEncounter, {
            type: EFFECT_REVEAL_ENCOUNTER,
            params: {card: 'selectedCard'},
        });
        scenarioKillingIntentCopies.forEach(copy => {
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
        });
    });

    test('adds two Tonel volado treacheries with both Evasion counter effects', async () => {
        const {scenarioFlyingBarrelCopies} = await createMatch();
        const entry = nebula.config.cards.find(({card}) =>
            card.params.name === FLYING_BARREL_NAME);
        const card = entry.card;

        assert.equal(entry.count, 2);
        assert.equal(card.type, CARD_TYPE_TREACHERY);
        assert.equal(card.params.name, FLYING_BARREL_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16100.png');
        assert.deepEqual(card.params.keywords, {incite: 1, surge: true});
        assert.equal(card.params.boost, 1);
        assert.equal(scenarioFlyingBarrelCopies.length, 2);
        assert.deepEqual(
            nebula.config.cards.map(({card: configCard}) =>
                configCard.params.image),
            [
                'scenarios/nebula/16094.png',
                'scenarios/nebula/16095.png',
                'scenarios/nebula/16096.png',
                'scenarios/nebula/16097.png',
                'scenarios/nebula/16098.png',
                'scenarios/nebula/16099.png',
                'scenarios/nebula/16100.png',
                'scenarios/nebula/16101.png',
                'scenarios/nebula/16102.png',
            ],
        );

        const expectedCounterEffect = {
            type: EFFECT_PLACE_COUNTERS,
            params: {
                counters: 1,
                target: TARGET_ENVIRONMENT,
                condition: {name: EVASION_SHIP_NAME},
            },
        };
        const [whenRevealed] = card.params.abilities;
        assert.equal(whenRevealed.type, ABILITY_WHEN_REVEALED);
        assert.deepEqual(whenRevealed.params.effect, expectedCounterEffect);
        assert.equal(card.params.boostAbility.type, ABILITY_BOOST);
        assert.deepEqual(
            card.params.boostAbility.params.effect,
            expectedCounterEffect,
        );

        scenarioFlyingBarrelCopies.forEach(copy => {
            assert.equal(copy.boost, 1);
            assert.equal(copy.incite, 1);
            assert.equal(copy.surge, true);
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
            assert.equal(typeof copy.boostAbility.effect.canRun, 'function');
        });
    });

    test('Tonel volado places an Evasion counter when revealed and as a Boost', async () => {
        const revealed = await createMatch({includeSecondPlayer: false});
        const revealedShip = revealed.match.inPlayCards.find(card =>
            card.name === EVASION_SHIP_NAME);
        const config = nebula.config.cards.find(({card}) =>
            card.params.name === FLYING_BARREL_NAME).card;
        const revealedCard = revealed.factory.cardsFactory
            .createGameCardFromConfig(structuredClone(config), {
                owner: revealed.scenario,
            });
        const whenRevealed = revealedCard.abilities.find(ability =>
            ability.isWhenRevealed);
        await whenRevealed.resolveAbility({
            match: revealed.match,
            player: revealed.player,
            card: revealedCard,
        });

        assert.equal(revealedShip.counters, 1);

        const boosted = await createMatch({includeSecondPlayer: false});
        const boostedShip = boosted.match.inPlayCards.find(card =>
            card.name === EVASION_SHIP_NAME);
        const boostedCard = boosted.factory.cardsFactory
            .createGameCardFromConfig(structuredClone(config), {
                owner: boosted.scenario,
            });
        const boostEffect = new ResolveBoostEffect({
            activation: {},
            card: boostedCard,
            enemyActivation: {
                enemy: boosted.match.villain,
                boostCards: [boostedCard],
            },
            match: boosted.match,
        });

        await boostEffect.execute({
            card: boostedCard,
            match: boosted.match,
            player: boosted.player,
        });

        assert.equal(boostedShip.counters, 1);
    });

    test('Intenciones asesinas reveals the first discarded Técnica attachment', async () => {
        const {dialogs, factory, match, player, scenario} = await createMatch();
        const technologyAttachment = factory.cardsFactory.createGameCardFromConfig(
            testAttachmentConfig('Accesorio Tecnología', {
                trait: TRAIT_TECH,
            }),
            {owner: scenario},
        );
        const techniqueAttachment = factory.cardsFactory.createGameCardFromConfig(
            testAttachmentConfig('Accesorio Técnica'),
            {owner: scenario},
        );
        const remainingCard = createFillerTreachery(
            factory,
            scenario,
            'Perfidia restante',
        );
        const reserveCard = createFillerTreachery(
            factory,
            scenario,
            'Perfidia de reserva',
        );
        scenario.deck.cards = [
            technologyAttachment,
            techniqueAttachment,
            remainingCard,
            reserveCard,
        ];
        scenario.deck.discardPile = [];

        const cardConfig = nebula.config.cards.find(({card}) =>
            card.params.name === KILLING_INTENT_NAME).card;
        const sideScheme = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(cardConfig),
            {owner: scenario},
        );
        await reveal(match, sideScheme, player);

        assert.ok(scenario.deck.discardPile.includes(technologyAttachment));
        assert.ok(!scenario.deck.discardPile.includes(techniqueAttachment));
        assert.equal(techniqueAttachment.attachedTo, match.villain);
        assert.ok(scenario.deck.discardPile.includes(remainingCard));
        assert.deepEqual(scenario.deck.cards, [reserveCard]);
        const discardedCardsDialog = dialogs.find(({dialogType, data}) =>
            dialogType === DIALOG_REVEAL_CARDS &&
            data.cards.some(({name}) =>
                name === techniqueAttachment.name));
        assert.ok(discardedCardsDialog);
        assert.deepEqual(
            discardedCardsDialog.data.cards.map(({name}) => name),
            ['Accesorio Tecnología', 'Accesorio Técnica'],
        );
    });

    test('adds two Lista para el combate treacheries that resolve a discarded Technique Special', async () => {
        const {scenarioReadyForCombatCopies, scenarioDeckCardCount} =
            await createMatch();
        const entry = nebula.config.cards.find(({card}) =>
            card.params.name === READY_FOR_COMBAT_NAME);
        const card = entry.card;

        assert.equal(entry.count, 2);
        assert.equal(card.type, CARD_TYPE_TREACHERY);
        assert.equal(card.params.name, READY_FOR_COMBAT_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16101.png');
        assert.equal(card.params.boost, 2);
        assert.equal(card.params.traits, undefined);
        assert.equal(scenarioReadyForCombatCopies.length, 2);
        assert.equal(
            scenarioDeckCardCount,
            [
                ...nebula.config.cards,
                ...shipCommand.config.cards.filter(({card: setCard}) =>
                    !setCard.params.keywords?.permanent),
            ]
                .reduce((total, {count}) => total + count, 0),
        );
        scenarioReadyForCombatCopies.forEach(copy => {
            assert.equal(copy.boost, 2);
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
        });

        const [whenRevealed] = card.params.abilities;
        assert.equal(whenRevealed.type, ABILITY_WHEN_REVEALED);
        assert.deepEqual(whenRevealed.params.effect, {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_DISCARD_UNTIL,
                        params: {
                            target: TARGET_ENCOUNTER_DECK,
                            condition: TECHNIQUE_ATTACHMENT_CONDITION,
                            showDiscardedCards: true,
                        },
                    },
                    {
                        type: EFFECT_REVEAL_ENCOUNTER,
                        params: {
                            card: 'selectedCard',
                            thenEffect: {
                                type: EFFECT_CHAINED,
                                params: {
                                    effects: [
                                        {
                                            type: EFFECT_SHOW_CARDS,
                                            params: {
                                                target: TARGET_SOURCE,
                                                source: 'selectedCard',
                                                title:
                                                    TECHNIQUE_SPECIAL_RESOLUTION_TITLE,
                                                subtitle:
                                                    TECHNIQUE_SPECIAL_RESOLUTION_SUBTITLE,
                                            },
                                        },
                                        {
                                            type:
                                                EFFECT_RESOLVE_SPECIAL_ABILITY,
                                            params: {
                                                cards: 'selectedCards',
                                                filter:
                                                    TECHNIQUE_ATTACHMENT_CONDITION,
                                            },
                                        },
                                    ],
                                },
                            },
                        },
                    },
                ],
            },
        });
    });

    test('Lista para el combate shows discards, reveals the Technique, and resolves its Special', async () => {
        const {dialogs, factory, match, player, scenario} =
            await createMatch({includeSecondPlayer: false});
        const nonTechnique = createFillerTreachery(
            factory,
            scenario,
            'Perfidia que no es Técnica',
        );
        const technique = factory.cardsFactory.createGameCardFromConfig(
            testAttachmentConfig('Técnica descartada', {special: true}),
            {owner: scenario},
        );
        const remainingCard = createFillerTreachery(
            factory,
            scenario,
            'Perfidia restante',
        );
        const reserveCard = createFillerTreachery(
            factory,
            scenario,
            'Perfidia de reserva',
        );
        scenario.deck.cards = [
            nonTechnique,
            technique,
            remainingCard,
            reserveCard,
        ];
        scenario.deck.discardPile = [];

        const cardConfig = nebula.config.cards.find(({card}) =>
            card.params.name === READY_FOR_COMBAT_NAME).card;
        const treachery = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(cardConfig),
            {owner: scenario},
        );
        const startingDamage = player.superhero.damage;
        let damageWhenSpecialNoticeOpens;
        const openDialog = match.openDialog;
        match.openDialog = async dialog => {
            if (dialog.title === TECHNIQUE_SPECIAL_RESOLUTION_TITLE) {
                damageWhenSpecialNoticeOpens = player.superhero.damage;
            }

            return openDialog(dialog);
        };
        await reveal(match, treachery, player);

        assert.ok(scenario.deck.discardPile.includes(nonTechnique));
        assert.ok(scenario.deck.discardPile.includes(remainingCard));
        assert.ok(scenario.deck.discardPile.includes(treachery));
        assert.ok(!scenario.deck.discardPile.includes(technique));
        assert.equal(technique.isInPlay, true);
        assert.equal(technique.attachedTo, match.villain);
        assert.deepEqual(scenario.deck.cards, [reserveCard]);
        assert.equal(player.superhero.damage, startingDamage + 1);
        const discardedCardsDialog = dialogs.find(({dialogType, data}) =>
            dialogType === DIALOG_REVEAL_CARDS &&
            data.cards.some(({name}) => name === technique.name));
        assert.ok(discardedCardsDialog);
        assert.deepEqual(
            discardedCardsDialog.data.cards.map(({name}) => name),
            [nonTechnique.name, technique.name],
        );
        const techniqueRevealIndex = dialogs.findIndex(
            ({dialogType, data}) =>
            dialogType === DIALOG_ENCOUNTERS_REVEAL &&
                data.card?.name === technique.name,
        );
        const specialDialogIndex = dialogs.findIndex(({dialogType, title}) =>
            dialogType === DIALOG_REVEAL_CARDS &&
            title === TECHNIQUE_SPECIAL_RESOLUTION_TITLE);
        assert.ok(techniqueRevealIndex >= 0);
        assert.ok(specialDialogIndex > techniqueRevealIndex);
        assert.equal(
            dialogs[specialDialogIndex].subtitle,
            TECHNIQUE_SPECIAL_RESOLUTION_SUBTITLE,
        );
        assert.deepEqual(
            dialogs[specialDialogIndex].data.cards.map(({name}) => name),
            [technique.name],
        );
        assert.equal(damageWhenSpecialNoticeOpens, startingDamage);
        assert.equal(player.superhero.damage, startingDamage + 1);
    });

    test('adds two Despiadada treacheries and resolves its form-specific effects', async () => {
        const {factory, match, player, scenario, scenarioRuthlessCopies} =
            await createMatch({includeSecondPlayer: false});
        const entry = nebula.config.cards.find(({card}) =>
            card.params.name === RUTHLESS_NAME);
        const card = entry.card;
        const [alterEgoAbility, heroAbility] = card.params.abilities;

        assert.equal(entry.count, 2);
        assert.equal(card.type, CARD_TYPE_TREACHERY);
        assert.equal(card.params.name, RUTHLESS_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16102.png');
        assert.equal(card.params.boost, 2);
        assert.equal(card.params.traits, undefined);
        assert.equal(scenarioRuthlessCopies.length, 2);
        assert.deepEqual(
            nebula.config.cards.map(({card: configCard}) =>
                configCard.params.image),
            [
                'scenarios/nebula/16094.png',
                'scenarios/nebula/16095.png',
                'scenarios/nebula/16096.png',
                'scenarios/nebula/16097.png',
                'scenarios/nebula/16098.png',
                'scenarios/nebula/16099.png',
                'scenarios/nebula/16100.png',
                'scenarios/nebula/16101.png',
                'scenarios/nebula/16102.png',
            ],
        );
        scenarioRuthlessCopies.forEach(copy => {
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
        });

        assert.equal(alterEgoAbility.type, ABILITY_WHEN_REVEALED_ALTEREGO);
        const [schemeEffect, schemeCondition] =
            alterEgoAbility.params.effect.params.effects;
        assert.equal(schemeEffect.type, EFFECT_ENEMY_SCHEME);
        assert.equal(schemeEffect.params.enemyType, CHARACTER_VILLAIN);
        assert.equal(schemeEffect.params.target, TARGET_MAIN_SCHEME);
        assert.equal(schemeCondition.type, EFFECT_DO_IF);
        assert.deepEqual(schemeCondition.params.condition, {
            'effects.0.threatPlaced': '>0',
        });
        assert.deepEqual(
            schemeCondition.params.effect.params.condition,
            {name: EVASION_SHIP_NAME},
        );

        assert.equal(heroAbility.type, ABILITY_WHEN_REVEALED_HERO);
        const [attackEffect, damageCondition] =
            heroAbility.params.effect.params.effects;
        assert.equal(attackEffect.type, EFFECT_ENEMY_ATTACK);
        assert.equal(attackEffect.params.enemyType, CHARACTER_VILLAIN);
        assert.equal(attackEffect.params.target, TARGET_YOU);
        assert.equal(damageCondition.type, EFFECT_DO_IF_TAKE_DAMAGE);
        assert.equal(damageCondition.params.source, 'effects.0');
        assert.equal(damageCondition.params.target, TARGET_YOU);
        assert.deepEqual(
            damageCondition.params.effect.params.condition,
            {name: EVASION_SHIP_NAME},
        );

        const evasionShip = match.inPlayCards.find(({name}) =>
            name === EVASION_SHIP_NAME);
        player.superhero.selectedSide = 0;
        const alterEgoTreachery = factory.cardsFactory
            .createGameCardFromConfig(structuredClone(card), {owner: scenario});
        await reveal(match, alterEgoTreachery, player);
        assert.equal(evasionShip.counters, 1);

        const noThreat = await createMatch({includeSecondPlayer: false});
        noThreat.player.superhero.selectedSide = 0;
        noThreat.match.mainScheme.completed = true;
        const noThreatShip = noThreat.match.inPlayCards.find(({name}) =>
            name === EVASION_SHIP_NAME);
        const noThreatTreachery = noThreat.factory.cardsFactory
            .createGameCardFromConfig(structuredClone(card), {
                owner: noThreat.scenario,
            });
        await reveal(noThreat.match, noThreatTreachery, noThreat.player);
            assert.equal(noThreatShip.counters ?? 0, 0);

        const hero = await createMatch({includeSecondPlayer: false});
        const heroSide = hero.player.superhero.currentSide;
        const heroShip = hero.match.inPlayCards.find(({name}) =>
            name === EVASION_SHIP_NAME);
        const heroTreachery = hero.factory.cardsFactory
            .createGameCardFromConfig(structuredClone(card), {
                owner: hero.scenario,
            });
        await reveal(hero.match, heroTreachery, hero.player);
        assert.ok(heroSide.damage > 0);
        assert.equal(heroShip.counters, 1);

        const noDamage = await createMatch({includeSecondPlayer: false});
        const noDamageSide = noDamage.player.superhero.currentSide;
        const noDamageShip = noDamage.match.inPlayCards.find(({name}) =>
            name === EVASION_SHIP_NAME);
        const setupTechnique = noDamage.match.villain.attached.find(
            ({name}) => name === 'Técnica de preparación',
        );
        assert.ok(setupTechnique);
        await new DiscardFromGameEffect({
            match: noDamage.match,
            selectedTarget: setupTechnique,
        }).runEffect({match: noDamage.match, player: noDamage.player});
        noDamage.match.villain.stun();
        const noDamageTreachery = noDamage.factory.cardsFactory
            .createGameCardFromConfig(structuredClone(card), {
                owner: noDamage.scenario,
            });
        await reveal(noDamage.match, noDamageTreachery, noDamage.player);
        assert.equal(noDamageSide.damage, 0);
        assert.equal(noDamageShip.counters ?? 0, 0);
    });

    test('adds two Maniobras evasivas attachments to the scenario encounter deck', async () => {
        const {scenarioEvasiveManeuversCopies} = await createMatch();
        const entry = nebula.config.cards.find(({card}) =>
            card.params.name === EVASIVE_MANOEUVERS_NAME);
        const card = entry.card;

        assert.equal(entry.count, 2);
        assert.equal(card.type, CARD_TYPE_ATTACHMENT);
        assert.equal(card.params.name, EVASIVE_MANOEUVERS_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16095.png');
        assert.deepEqual(card.params.traits, [TRAIT_TECHNIQUE]);
        assert.equal(card.params.boost, 0);
        assert.deepEqual(card.params.attach, {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        });
        assert.deepEqual(
            nebula.config.cards.map(({card: configCard}) =>
                configCard.params.image),
            [
                'scenarios/nebula/16094.png',
                'scenarios/nebula/16095.png',
                'scenarios/nebula/16096.png',
                'scenarios/nebula/16097.png',
                'scenarios/nebula/16098.png',
                'scenarios/nebula/16099.png',
                'scenarios/nebula/16100.png',
                'scenarios/nebula/16101.png',
                'scenarios/nebula/16102.png',
            ],
        );
        assert.equal(scenarioEvasiveManeuversCopies.length, 2);
        scenarioEvasiveManeuversCopies.forEach(copy => {
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
            assert.equal(typeof copy.boostAbility.effect.canRun, 'function');
        });

        const stalwart = card.params.abilities.find(({type}) =>
            type === ABILITY_CONSTANT);
        assert.equal(stalwart.params.trigger, TRIGGER_CHARACTER_GET_KEYWORD);
        assert.deepEqual(stalwart.params.triggerParams, {
            target: TARGET_ATTACHED,
            keyword: 'stalwart',
        });
        assert.equal(stalwart.params.effect.type, EFFECT_ADD_KEYWORD);
        assert.deepEqual(stalwart.params.effect.params, {
            keyword: {stalwart: true},
            target: TARGET_ATTACHED,
        });

        const special = card.params.abilities.find(({type}) =>
            type === ABILITY_SPECIAL);
        assert.equal(special.params.effect.type, EFFECT_DO_IF);
        assert.deepEqual(special.params.effect.params.condition, {
            'player.isStunned': true,
        });
        assert.equal(
            special.params.effect.params.effect.type,
            EFFECT_STORE_BOOST,
        );
        assert.equal(
            special.params.effect.params.effect.params.target,
            TARGET_VILLAIN,
        );
        assert.equal(
            special.params.effect.params.effectNot.type,
            EFFECT_STUN,
        );
        assert.equal(
            special.params.effect.params.effectNot.params.target,
            TARGET_YOU,
        );
        assert.equal(card.params.boostAbility.type, ABILITY_BOOST);
        assert.equal(
            card.params.boostAbility.params.effect.type,
            EFFECT_DELAYED,
        );
    });

    test('adds two Constancia férrea attachments to the scenario encounter deck', async () => {
        const {scenarioIronResolveCopies} = await createMatch();
        const entry = nebula.config.cards.find(({card}) =>
            card.params.name === IRON_RESOLVE_NAME);
        const card = entry.card;

        assert.equal(entry.count, 2);
        assert.equal(card.type, CARD_TYPE_ATTACHMENT);
        assert.equal(card.params.name, IRON_RESOLVE_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16096.png');
        assert.deepEqual(card.params.traits, [TRAIT_TECHNIQUE]);
        assert.equal(card.params.boost, 0);
        assert.deepEqual(card.params.attach, {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        });
        assert.deepEqual(
            nebula.config.cards.map(({card: configCard}) =>
                configCard.params.image),
            [
                'scenarios/nebula/16094.png',
                'scenarios/nebula/16095.png',
                'scenarios/nebula/16096.png',
                'scenarios/nebula/16097.png',
                'scenarios/nebula/16098.png',
                'scenarios/nebula/16099.png',
                'scenarios/nebula/16100.png',
                'scenarios/nebula/16101.png',
                'scenarios/nebula/16102.png',
            ],
        );
        assert.equal(scenarioIronResolveCopies.length, 2);
        scenarioIronResolveCopies.forEach(copy => {
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
            assert.equal(typeof copy.boostAbility.effect.canRun, 'function');
        });

        const stalwart = card.params.abilities.find(({type}) =>
            type === ABILITY_CONSTANT);
        assert.equal(stalwart.params.trigger, TRIGGER_CHARACTER_GET_KEYWORD);
        assert.deepEqual(stalwart.params.triggerParams, {
            target: TARGET_ATTACHED,
            keyword: 'stalwart',
        });
        assert.equal(stalwart.params.effect.type, EFFECT_ADD_KEYWORD);
        assert.deepEqual(stalwart.params.effect.params, {
            keyword: {stalwart: true},
            target: TARGET_ATTACHED,
        });

        const special = card.params.abilities.find(({type}) =>
            type === ABILITY_SPECIAL);
        assert.equal(special.params.effect.type, EFFECT_DO_IF);
        assert.deepEqual(special.params.effect.params.condition, {
            'match.villain.isTough': true,
        });
        assert.equal(
            special.params.effect.params.effect.type,
            EFFECT_STORE_BOOST,
        );
        assert.equal(
            special.params.effect.params.effect.params.target,
            TARGET_VILLAIN,
        );
        assert.equal(
            special.params.effect.params.effectNot.type,
            EFFECT_TOUGH,
        );
        assert.equal(
            special.params.effect.params.effectNot.params.target,
            TARGET_VILLAIN,
        );
        assert.equal(card.params.boostAbility.type, ABILITY_BOOST);
        assert.equal(
            card.params.boostAbility.params.effect.type,
            EFFECT_DELAYED,
        );
    });

    test('adds two Maestría con las armas attachments to the scenario encounter deck', async () => {
        const {scenarioMasteryWithWeaponsCopies} = await createMatch();
        const entry = nebula.config.cards.find(({card}) =>
            card.params.name === MASTERY_WITH_WEAPONS_NAME);
        const card = entry.card;

        assert.equal(entry.count, 2);
        assert.equal(card.type, CARD_TYPE_ATTACHMENT);
        assert.equal(card.params.name, MASTERY_WITH_WEAPONS_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16097.png');
        assert.deepEqual(card.params.traits, [TRAIT_TECHNIQUE]);
        assert.equal(card.params.keywords?.retaliate, undefined);
        const retaliateAbility = card.params.abilities.find(({params}) =>
            params.effect?.type === EFFECT_ADD_KEYWORD &&
            params.effect.params.keyword?.retaliate === 1);
        assert.equal(retaliateAbility.type, ABILITY_CONSTANT);
        assert.equal(
            retaliateAbility.params.trigger,
            TRIGGER_CHARACTER_GET_RETALIATE
        );
        assert.deepEqual(retaliateAbility.params.triggerParams, {
            target: TARGET_ATTACHED,
        });
        assert.deepEqual(retaliateAbility.params.effect.params, {
            target: TARGET_ATTACHED,
            keyword: {retaliate: 1},
        });
        assert.equal(card.params.boost, 0);
        assert.deepEqual(card.params.attach, {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        });
        assert.deepEqual(
            nebula.config.cards.map(({card: configCard}) =>
                configCard.params.image),
            [
                'scenarios/nebula/16094.png',
                'scenarios/nebula/16095.png',
                'scenarios/nebula/16096.png',
                'scenarios/nebula/16097.png',
                'scenarios/nebula/16098.png',
                'scenarios/nebula/16099.png',
                'scenarios/nebula/16100.png',
                'scenarios/nebula/16101.png',
                'scenarios/nebula/16102.png',
            ],
        );
        assert.equal(scenarioMasteryWithWeaponsCopies.length, 2);
        scenarioMasteryWithWeaponsCopies.forEach(copy => {
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
            assert.equal(typeof copy.boostAbility.effect.canRun, 'function');
        });

        const special = card.params.abilities.find(({type}) =>
            type === ABILITY_SPECIAL);
        assert.equal(special.params.effect.type, EFFECT_TAKE_DAMAGE);
        assert.deepEqual(special.params.effect.params, {
            target: TARGET_YOU,
            damage: 1,
        });
        assert.equal(card.params.boostAbility.type, ABILITY_BOOST);
        assert.equal(
            card.params.boostAbility.params.effect.type,
            EFFECT_DELAYED,
        );
    });

    test('adds two Guardia abierta attachments to the scenario encounter deck', async () => {
        const {scenarioOpenGuardCopies} = await createMatch();
        const entry = nebula.config.cards.find(({card}) =>
            card.params.name === OPEN_GUARD_NAME);
        const card = entry.card;

        assert.equal(entry.count, 2);
        assert.equal(card.type, CARD_TYPE_ATTACHMENT);
        assert.equal(card.params.name, OPEN_GUARD_NAME);
        assert.equal(card.params.set, SET);
        assert.equal(card.params.image, 'scenarios/nebula/16098.png');
        assert.deepEqual(card.params.traits, [TRAIT_TECHNIQUE]);
        assert.equal(card.params.boost, 0);
        assert.deepEqual(card.params.attach, {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        });
        assert.deepEqual(
            nebula.config.cards.map(({card: configCard}) =>
                configCard.params.image),
            [
                'scenarios/nebula/16094.png',
                'scenarios/nebula/16095.png',
                'scenarios/nebula/16096.png',
                'scenarios/nebula/16097.png',
                'scenarios/nebula/16098.png',
                'scenarios/nebula/16099.png',
                'scenarios/nebula/16100.png',
                'scenarios/nebula/16101.png',
                'scenarios/nebula/16102.png',
            ],
        );
        assert.equal(scenarioOpenGuardCopies.length, 2);
        scenarioOpenGuardCopies.forEach(copy => {
            copy.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
            assert.equal(typeof copy.boostAbility.effect.canRun, 'function');
        });

        const special = card.params.abilities.find(({type}) =>
            type === ABILITY_SPECIAL);
        assert.equal(special.params.effect.type, EFFECT_DISCARD_RANDOM);
        assert.deepEqual(special.params.effect.params, {
            count: 1,
            target: TARGET_YOU,
        });

        const damageReduction = card.params.abilities.find(({type}) =>
            type === ABILITY_CONSTANT);
        assert.equal(
            damageReduction.params.trigger,
            TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
        );
        assert.deepEqual(damageReduction.params.triggerParams, {
            target: TARGET_ATTACHED,
        });
        assert.deepEqual(damageReduction.params.condition, {
            'effect.isAttack': true,
        });
        assert.equal(damageReduction.params.hideDialog, true);
        assert.equal(damageReduction.params.effect.type, EFFECT_PREVENT_DAMAGE);
        assert.deepEqual(damageReduction.params.effect.params, {
            target: TARGET_EFFECT,
            damage: 1,
        });
    });

    test('Ambición sin escrúpulos caps damage from each attack at five', async () => {
        const {factory, match, player} = await createMatch({
            includeSecondPlayer: false,
        });
        const attachment = await attachAmbitionToNebula(
            factory,
            match,
            player,
        );
        assert.strictEqual(attachment.attachedTo, match.villain);

        let expectedDamage = match.villain.damage;
        for (const [damage, taken] of [[5, 5], [8, 5], [3, 3]]) {
            await new DealDamageEffect({
                character: player.superhero,
                damage,
                isAttack: true,
                match,
                selectedTarget: match.villain,
            }).runEffect({match, player});
            expectedDamage += taken;
            assert.equal(match.villain.damage, expectedDamage);
        }

        const directDamageMatch = await createMatch({
            includeSecondPlayer: false,
        });
        await attachAmbitionToNebula(
            directDamageMatch.factory,
            directDamageMatch.match,
            directDamageMatch.player,
        );
        await new DealDamageEffect({
            character: directDamageMatch.player.superhero,
            damage: 6,
            isAttack: false,
            match: directDamageMatch.match,
            selectedTarget: directDamageMatch.match.villain,
        }).runEffect({
            match: directDamageMatch.match,
            player: directDamageMatch.player,
        });
        assert.equal(directDamageMatch.match.villain.damage, 6);
    });

    test('Guardia abierta reduces Nebula attack damage by one while attached', async () => {
        const {factory, match, player} = await createMatch({
            includeSecondPlayer: false,
        });
        const attachment = await attachOpenGuardToNebula(
            factory,
            match,
            player,
        );
        assert.strictEqual(attachment.attachedTo, match.villain);

        let expectedDamage = match.villain.damage;
        for (const [damage, taken] of [[1, 0], [5, 4], [2, 1]]) {
            await new DealDamageEffect({
                character: player.superhero,
                damage,
                isAttack: true,
                match,
                selectedTarget: match.villain,
            }).runEffect({match, player});
            expectedDamage += taken;
            assert.equal(match.villain.damage, expectedDamage);
        }

        await new DealDamageEffect({
            character: player.superhero,
            damage: 3,
            isAttack: false,
            match,
            selectedTarget: match.villain,
        }).runEffect({match, player});
        expectedDamage += 3;
        assert.equal(match.villain.damage, expectedDamage);

        await new DiscardFromGameEffect({
            match,
            selectedTarget: attachment,
        }).runEffect({match, player});
        assert.equal(attachment.isInPlay, false);

        await new DealDamageEffect({
            character: player.superhero,
            damage: 2,
            isAttack: true,
            match,
            selectedTarget: match.villain,
        }).runEffect({match, player});
        assert.equal(match.villain.damage, expectedDamage + 2);
    });

    test('the Boost ability attaches the card and resolves Special after the activation', async () => {
        const {dialogs, factory, match, player, scenario} = await createMatch({
            includeSecondPlayer: false,
        });
        const card = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(nebula.config.cards[0].card),
            {owner: scenario},
        );
        const delayedEffects = [];
        const activation = {
            createDelayedEffect(effect) {
                delayedEffects.push(effect);
            },
        };
        const boost = new ResolveBoostEffect({
            activation,
            card,
            enemyActivation: {
                enemy: match.villain,
                boostCards: [card],
            },
            match,
        });

        await boost.execute({card, match, player});

        assert.equal(delayedEffects.length, 1);
        assert.equal(card.isInPlay, false);
        const threatBefore = match.mainScheme.threat;
        await delayedEffects[0].resolve({match, player});

        assert.equal(card.isInPlay, true);
        assert.strictEqual(card.attachedTo, match.villain);
        assert.equal(match.mainScheme.threat, threatBefore + 1);
        const [specialSelection] = dialogs.filter(({dialogType, title}) =>
            dialogType === DIALOG_SELECT_CARD &&
            title === TECHNIQUE_SPECIAL_BOOST_SELECTION_TITLE);
        assert.ok(specialSelection);
        assert.equal(specialSelection.data.cards.length, 1);
        assert.equal(specialSelection.data.cards[0].name, AMBITION_NAME);
        assert.ok(specialSelection.data.cards[0].image);
    });

    test('Guardia abierta attaches to Nebula and resolves Special after its Boost activation', async () => {
        const {dialogs, factory, match, player, scenario} = await createMatch({
            includeSecondPlayer: false,
        });
        const config = nebula.config.cards.find(({card}) =>
            card.params.name === OPEN_GUARD_NAME).card;
        const card = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(config),
            {owner: scenario},
        );
        player.deck.cards.push(createResource(
            factory,
            player,
            'Carta restante del mazo',
        ));
        const handCards = Array.from({length: 2}, (_, index) =>
            createResource(factory, player, `Recurso ${index + 1}`));
        handCards.forEach(handCard => player.hand.addCard(handCard));
        const delayedEffects = [];
        const activation = {
            createDelayedEffect(effect) {
                delayedEffects.push(effect);
            },
        };
        const boost = new ResolveBoostEffect({
            activation,
            card,
            enemyActivation: {
                enemy: match.villain,
                boostCards: [card],
            },
            match,
        });

        await boost.execute({card, match, player});

        assert.equal(delayedEffects.length, 1);
        assert.equal(card.isInPlay, false);
        await delayedEffects[0].resolve({match, player});

        assert.equal(card.isInPlay, true);
        assert.strictEqual(card.attachedTo, match.villain);
        assert.equal(player.hand.cards.length, 1);
        assert.equal(
            player.deck.discardPile.filter(handCard =>
                handCards.includes(handCard)).length,
            1,
        );
        const specialSelection = dialogs.find(({dialogType, title}) =>
            dialogType === DIALOG_SELECT_CARD &&
            title === TECHNIQUE_SPECIAL_BOOST_SELECTION_TITLE);
        assert.ok(specialSelection);
        assert.equal(specialSelection.data.cards.length, 1);
        assert.equal(specialSelection.data.cards[0].name, OPEN_GUARD_NAME);
    });

    test('Maniobras evasivas grants Nebula Stalwart and stuns you after its Boost activation', async () => {
        const {factory, match, player, scenario} = await createMatch({
            includeSecondPlayer: false,
        });
        const card = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(nebula.config.cards.find(({card: configCard}) =>
                configCard.params.name === EVASIVE_MANOEUVERS_NAME).card),
            {owner: scenario},
        );
        assert.equal(
            await match.villain.getKeywordValue('stalwart', {player}),
            false,
        );
        match.villain.stun();
        match.villain.confuse();

        const delayedEffects = [];
        const activation = {
            createDelayedEffect(effect) {
                delayedEffects.push(effect);
            },
        };
        const boost = new ResolveBoostEffect({
            activation,
            card,
            enemyActivation: {
                enemy: match.villain,
                boostCards: [card],
            },
            match,
        });

        await boost.execute({card, match, player});

        assert.equal(delayedEffects.length, 1);
        assert.equal(card.isInPlay, false);
        await delayedEffects[0].resolve({match, player});

        assert.equal(card.isInPlay, true);
        assert.strictEqual(card.attachedTo, match.villain);
        assert.equal(
            await match.villain.getKeywordValue('stalwart', {player}),
            true,
        );
        assert.equal(match.villain.statusAvailable, STATUS_STALWART);
        assert.equal(match.villain.isStunned, false);
        assert.equal(match.villain.isConfused, false);
        assert.equal(player.isStunned, true);

        await card.discard();

        assert.equal(
            await match.villain.getKeywordValue('stalwart', {player}),
            false,
        );
        assert.notEqual(match.villain.statusAvailable, STATUS_STALWART);
    });

    test('Maniobras evasivas stores a facedown future boost if you are already stunned', async () => {
        const {factory, match, player, scenario} = await createMatch({
            includeSecondPlayer: false,
        });
        const card = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(nebula.config.cards.find(({card: configCard}) =>
                configCard.params.name === EVASIVE_MANOEUVERS_NAME).card),
            {owner: scenario},
        );
        player.superhero.stun();
        const stunnedCount = player.superhero.stunned;
        const storedBoostCount = match.villain.faceDown.length;

        const delayedEffects = [];
        const activation = {
            createDelayedEffect(effect) {
                delayedEffects.push(effect);
            },
        };
        const boost = new ResolveBoostEffect({
            activation,
            card,
            enemyActivation: {
                enemy: match.villain,
                boostCards: [card],
            },
            match,
        });

        await boost.execute({card, match, player});
        await delayedEffects[0].resolve({match, player});

        assert.equal(player.superhero.stunned, stunnedCount);
        assert.equal(player.isStunned, true);
        assert.equal(match.villain.faceDown.length, storedBoostCount + 1);
        assert.equal(
            match.villain.faceDown.at(-1).isFutureBoost,
            true,
        );
        assert.equal(match.villain.faceDown.at(-1).toObj().name, undefined);
    });

    test('Constancia férrea gives Nebula Tough after its Boost activation', async () => {
        const {factory, match, player, scenario} = await createMatch({
            includeSecondPlayer: false,
        });
        const card = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(nebula.config.cards.find(({card: configCard}) =>
                configCard.params.name === IRON_RESOLVE_NAME).card),
            {owner: scenario},
        );
        assert.equal(
            await match.villain.getKeywordValue('stalwart', {player}),
            false,
        );
        const storedBoostCount = match.villain.faceDown.length;
        const delayedEffects = [];
        const activation = {
            createDelayedEffect(effect) {
                delayedEffects.push(effect);
            },
        };
        const boost = new ResolveBoostEffect({
            activation,
            card,
            enemyActivation: {
                enemy: match.villain,
                boostCards: [card],
            },
            match,
        });

        await boost.execute({card, match, player});

        assert.equal(delayedEffects.length, 1);
        await delayedEffects[0].resolve({match, player});

        assert.equal(card.isInPlay, true);
        assert.strictEqual(card.attachedTo, match.villain);
        assert.equal(
            await match.villain.getKeywordValue('stalwart', {player}),
            true,
        );
        assert.equal(match.villain.statusAvailable, STATUS_STALWART);
        assert.equal(match.villain.isTough, true);
        assert.equal(match.villain.faceDown.length, storedBoostCount);

        await card.discard();

        assert.equal(
            await match.villain.getKeywordValue('stalwart', {player}),
            false,
        );
        assert.notEqual(match.villain.statusAvailable, STATUS_STALWART);
    });

    test('Constancia férrea stores a facedown future boost if Nebula is already Tough', async () => {
        const {factory, match, player, scenario} = await createMatch({
            includeSecondPlayer: false,
        });
        await new ToughEffect({
            match,
            selectedTarget: match.villain,
        }).runEffect({match, player});
        const card = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(nebula.config.cards.find(({card: configCard}) =>
                configCard.params.name === IRON_RESOLVE_NAME).card),
            {owner: scenario},
        );
        const storedBoostCount = match.villain.faceDown.length;
        const delayedEffects = [];
        const activation = {
            createDelayedEffect(effect) {
                delayedEffects.push(effect);
            },
        };
        const boost = new ResolveBoostEffect({
            activation,
            card,
            enemyActivation: {
                enemy: match.villain,
                boostCards: [card],
            },
            match,
        });

        await boost.execute({card, match, player});

        assert.equal(delayedEffects.length, 1);
        await delayedEffects[0].resolve({match, player});

        assert.equal(card.isInPlay, true);
        assert.strictEqual(card.attachedTo, match.villain);
        assert.equal(match.villain.isTough, true);
        assert.equal(match.villain.faceDown.length, storedBoostCount + 1);
        assert.equal(match.villain.faceDown.at(-1).isFutureBoost, true);
        assert.equal(match.villain.faceDown.at(-1).toObj().name, undefined);
    });

    test('Maestría con las armas grants Nebula Retaliate and deals you 1 damage after its Boost activation', async () => {
        const {factory, match, player, scenario} = await createMatch({
            includeSecondPlayer: false,
        });
        const cardConfig = nebula.config.cards.find(({card}) =>
            card.params.name === MASTERY_WITH_WEAPONS_NAME).card;
        const card = factory.cardsFactory.createGameCardFromConfig(
            structuredClone(cardConfig),
            {owner: scenario},
        );
        const damageBefore = player.superhero.damage;
        const delayedEffects = [];
        const activation = {
            createDelayedEffect(effect) {
                delayedEffects.push(effect);
            },
        };
        const boost = new ResolveBoostEffect({
            activation,
            card,
            enemyActivation: {
                enemy: match.villain,
                boostCards: [card],
            },
            match,
        });

        await boost.execute({card, match, player});

        assert.equal(delayedEffects.length, 1);
        assert.equal(card.isInPlay, false);
        await delayedEffects[0].resolve({match, player});

        assert.equal(card.isInPlay, true);
        assert.strictEqual(card.attachedTo, match.villain);
        assert.equal(match.villain.retaliate, 1);
        assert.equal(player.superhero.damage, damageBefore + 1);

        await card.discard();

        assert.equal(match.villain.retaliate, 0);
    });

    test('setup attaches only a Technique Attachment among the first two discarded encounter cards', async () => {
        const {match, player, scenario, setupCards} = await createMatch();
        const [
            techniqueAttachment,
            technologyAttachment,
            remainingTechnique,
        ] = setupCards;

        assert.ok(match.villain.attached.includes(techniqueAttachment));
        assert.equal(techniqueAttachment.isInPlay, true);
        assert.ok(scenario.deck.discardPile.includes(technologyAttachment));
        assert.ok(scenario.deck.cards.includes(remainingTechnique));
        assert.ok(match.inPlayCards.some(card =>
            card.name === EVASION_SHIP_NAME));
        assert.ok(player.gameZone.inPlayCards.some(card =>
            card.name === 'Milano'));
    });

    test('Technique Attachments gain Surge once per round in Stage I and once per player in Stage II', async () => {
        const stageOne = await createMatch();
        stageOne.scenario.deck.cards = Array.from({length: 8}, (_, index) =>
            createFillerTreachery(
                stageOne.factory,
                stageOne.scenario,
                `Revelación adicional I-${index}`,
            )
        );
        stageOne.scenario.deck.discardPile = [];

        const technology = stageOne.factory.cardsFactory
            .createGameCardFromConfig(
                testAttachmentConfig('Accesorio Tecnología', {
                    trait: TRAIT_TECH,
                }),
                {owner: stageOne.scenario},
            );
        await reveal(stageOne.match, technology, stageOne.players[0]);
        assert.equal(stageOne.scenario.deck.cards.length, 8);

        const firstStageOneTechnique = stageOne.factory.cardsFactory
            .createGameCardFromConfig(
                testAttachmentConfig('Primera Técnica'),
                {owner: stageOne.scenario},
            );
        const secondStageOneTechnique = stageOne.factory.cardsFactory
            .createGameCardFromConfig(
                testAttachmentConfig('Segunda Técnica'),
                {owner: stageOne.scenario},
            );

        await reveal(
            stageOne.match,
            firstStageOneTechnique,
            stageOne.players[0],
        );
        assert.equal(stageOne.scenario.deck.cards.length, 7);
        await reveal(
            stageOne.match,
            secondStageOneTechnique,
            stageOne.players[1],
        );
        assert.equal(stageOne.scenario.deck.cards.length, 7);

        const stageTwo = await createMatch({expert: true});
        stageTwo.scenario.deck.cards = Array.from({length: 8}, (_, index) =>
            createFillerTreachery(
                stageTwo.factory,
                stageTwo.scenario,
                `Revelación adicional II-${index}`,
            )
        );
        stageTwo.scenario.deck.discardPile = [];

        for (const [index, player] of [
            stageTwo.players[0],
            stageTwo.players[0],
            stageTwo.players[1],
        ].entries()) {
            const technique = stageTwo.factory.cardsFactory.createGameCardFromConfig(
                testAttachmentConfig(`Técnica de jugador ${index + 1}`),
                {owner: stageTwo.scenario},
            );
            await reveal(stageTwo.match, technique, player);
        }

        assert.equal(stageTwo.scenario.deck.cards.length, 6);
    });

    test('Nebula resolves all Technique Special abilities before discarding according to her stage', async () => {
        const stageOne = await createMatch();
        const stageOneSecondTechnique = await attachToVillain(
            stageOne.factory,
            stageOne.match,
            stageOne.player,
            'Segunda Técnica I',
            {special: true},
        );
        const technology = await attachToVillain(
            stageOne.factory,
            stageOne.match,
            stageOne.player,
            'Accesorio Tecnología en juego',
            {trait: TRAIT_TECH},
        );
        const stageOneDamage = stageOne.player.superhero.damage;

        await triggerNebulaActivation(stageOne.match, stageOne.player);

        assert.equal(stageOne.player.superhero.damage, stageOneDamage + 2);
        const specialSelections = stageOne.dialogs.filter(
            ({dialogType, title}) =>
                dialogType === DIALOG_SELECT_CARD &&
                title === TECHNIQUE_SPECIAL_SELECTION_TITLE,
        );
        assert.equal(specialSelections.length, 2);
        const [firstSpecialSelection, nextSpecialSelection] =
            specialSelections;
        assert.ok(firstSpecialSelection);
        assert.deepEqual(
            firstSpecialSelection.data.cards.map(({name}) => name).sort(),
            ['Segunda Técnica I', 'Técnica de preparación'],
        );
        assert.ok(firstSpecialSelection.data.cards.every(({image}) =>
            image));
        assert.ok(nextSpecialSelection);
        assert.equal(nextSpecialSelection.data.cards.length, 1);
        assert.ok(nextSpecialSelection.data.cards[0].image);
        assert.ok(stageOne.scenario.deck.discardPile.includes(
            stageOne.setupCards[0],
        ));
        assert.ok(stageOne.scenario.deck.discardPile.includes(
            stageOneSecondTechnique,
        ));
        assert.equal(technology.isInPlay, true);

        const stageTwo = await createMatch({expert: true});
        const stageTwoSecondTechnique = await attachToVillain(
            stageTwo.factory,
            stageTwo.match,
            stageTwo.player,
            'Segunda Técnica II',
            {special: true},
        );
        const stageTwoDamage = stageTwo.player.superhero.damage;

        await triggerNebulaActivation(stageTwo.match, stageTwo.player);

        assert.equal(stageTwo.player.superhero.damage, stageTwoDamage + 2);
        assert.equal(
            [stageTwo.setupCards[0], stageTwoSecondTechnique]
                .filter(card => card.isInPlay).length,
            1,
        );

        const stageThree = await createStageThreeMatch();
        assert.equal(stageThree.match.villain.stage, 3);

        const stageThreeFirstTechnique = stageThree.setupCards[0];
        const stageThreeSecondTechnique = await attachToVillain(
            stageThree.factory,
            stageThree.match,
            stageThree.player,
            'Segunda Técnica III',
            {special: true},
        );
        const playerDeckCard = createResource(
            stageThree.factory,
            stageThree.player,
            'Carta superior del mazo',
        );
        stageThree.player.deck.cards = [playerDeckCard];
        const stageThreeDamage = stageThree.player.superhero.damage;

        await triggerNebulaActivation(stageThree.match, stageThree.player);

        assert.equal(stageThree.player.superhero.damage, stageThreeDamage + 2);
        assert.equal(stageThree.player.deck.cards.length, 0);
        assert.ok(stageThree.match.removedCards.includes(playerDeckCard));
        assert.equal(
            [stageThreeFirstTechnique, stageThreeSecondTechnique]
                .filter(card => card.isInPlay).length,
            1,
        );
        assert.equal(
            stageThree.dialogs.filter(({dialogType}) =>
                dialogType === 'confirm').length,
            1,
        );
    });

    test('Stage III discards a Technique Attachment only after removing a deck card', async () => {
        const noDeckCard = await createStageThreeMatch();
        const noDeckCardTechnique = await attachToVillain(
            noDeckCard.factory,
            noDeckCard.match,
            noDeckCard.player,
            'Técnica sin carta superior',
        );

        await triggerNebulaActivation(noDeckCard.match, noDeckCard.player);

        assert.equal(noDeckCardTechnique.isInPlay, true);
        assert.equal(
            noDeckCard.dialogs.filter(({dialogType}) =>
                dialogType === 'confirm').length,
            0,
        );

        const declined = await createStageThreeMatch({confirmMay: false});
        const declinedTech = await attachToVillain(
            declined.factory,
            declined.match,
            declined.player,
            'Técnica con opción rechazada',
        );
        const deckCard = createResource(
            declined.factory,
            declined.player,
            'Carta superior no retirada',
        );
        declined.player.deck.cards = [deckCard];

        await triggerNebulaActivation(declined.match, declined.player);

        assert.deepEqual(declined.player.deck.cards, [deckCard]);
        assert.equal(declinedTech.isInPlay, true);
        assert.equal(
            declined.dialogs.filter(({dialogType}) =>
                dialogType === 'confirm').length,
            1,
        );
    });

    test('the ship gains Evasion counters and its action atomically spends one or two resources with Milano', async () => {
        const phaseMatch = await createMatch({includeSecondPlayer: false});
        const ship = phaseMatch.match.inPlayCards.find(card =>
            card.name === EVASION_SHIP_NAME);
        const villainPhase = new PlayVillainPhaseEffect({
            match: phaseMatch.match,
        });

        await villainPhase.triggerPhaseStart({
            match: phaseMatch.match,
            player: phaseMatch.player,
        });
        await villainPhase.triggerPhaseStart({
            match: phaseMatch.match,
            player: phaseMatch.player,
        });
        assert.equal(ship.counters, 2);

        for (const resourceCount of [1, 2]) {
            const {dialogs, factory, match, player} = await createMatch({
                includeSecondPlayer: false,
                paymentResourceCount: resourceCount,
            });
            const evasionShip = match.inPlayCards.find(card =>
                card.name === EVASION_SHIP_NAME);
            const milano = player.gameZone.inPlayCards.find(card =>
                card.name === 'Milano');
            player.deck.cards = [
                createResource(factory, player, 'Carta restante del mazo'),
            ];
            evasionShip.placeCounters(3);
            Array.from({length: 2}, (_, index) =>
                player.hand.addCard(createResource(
                    factory,
                    player,
                    `Recurso ${index + 1}`,
                ))
            );

            const action = evasionShip.abilities.find(ability =>
                ability.isAction);
            await action.resolveAbility({match, player});

            const spent = Math.min(resourceCount, 2);
            assert.equal(evasionShip.counters, 3 - spent);
            assert.equal(milano.exhausted, true);
            assert.equal(player.hand.cards.length, 2 - spent);
            assert.equal(
                player.deck.discardPile.filter(card =>
                    card.name.startsWith('Recurso ')).length,
                spent,
            );
            const paymentDialogs = dialogs.filter(({dialogType}) =>
                dialogType === DIALOG_PAY_COST);
            assert.equal(paymentDialogs.length, 1);
            assert.equal(paymentDialogs[0].showCancel, true);
            assert.equal(paymentDialogs[0].data.allowPartial, true);
            assert.equal(paymentDialogs[0].data.minResources, 1);
            assert.equal(paymentDialogs[0].data.cost, 2);
            assert.equal(
                paymentDialogs[0].data.cards.generators.some(({id}) =>
                    id === milano.id),
                false,
            );
        }
    });

    test('zero-resource payment and cancellation leave the whole ship action unpaid', async () => {
        for (const options of [
            {paymentResourceCount: 0},
            {cancelPayment: true},
        ]) {
            const {dialogs, factory, match, player} = await createMatch({
                ...options,
                includeSecondPlayer: false,
            });
            const evasionShip = match.inPlayCards.find(card =>
                card.name === EVASION_SHIP_NAME);
            const milano = player.gameZone.inPlayCards.find(card =>
                card.name === 'Milano');
            evasionShip.placeCounters(3);
            Array.from({length: 2}, (_, index) =>
                player.hand.addCard(createResource(
                    factory,
                    player,
                    `Recurso ${index + 1}`,
                ))
            );

            const action = evasionShip.abilities.find(ability =>
                ability.isAction);
            await action.resolveAbility({match, player});

            const paymentDialogs = dialogs.filter(({dialogType}) =>
                dialogType === DIALOG_PAY_COST);
            assert.equal(paymentDialogs.length, 1);
            assert.equal(paymentDialogs[0].showCancel, true);
            assert.equal(evasionShip.counters, 3);
            assert.equal(milano.exhausted, false);
            assert.equal(player.hand.cards.length, 2);
            assert.equal(player.deck.discardPile.length, 0);
        }
    });

    test('Stage II-A discards twice the current Evasion counter count from each deck', async () => {
        const {factory, match, players, scenario} = await createMatch();
        const ship = match.inPlayCards.find(card =>
            card.name === EVASION_SHIP_NAME);
        ship.placeCounters(1);

        players.forEach(player => {
            player.deck.cards = Array.from({length: 7}, (_, index) =>
                createResource(
                    factory,
                    player,
                    `${player.name} carta ${index + 1}`,
                )
            );
            player.deck.discardPile = [];
        });
        scenario.deck.cards = Array.from({length: 7}, (_, index) =>
            createFillerTreachery(
                factory,
                scenario,
                `Carta de encuentro ${index + 1}`,
            )
        );
        scenario.deck.discardPile = [];

        await scenario.advanceMainScheme(
            scenario.gameZone,
            2,
            match.initialPlayer,
        );

        assert.equal(ship.counters, 3);
        players.forEach(player => {
            assert.equal(player.deck.cards.length, 1);
            assert.equal(player.deck.discardPile.length, 6);
        });
        assert.equal(scenario.deck.cards.length, 1);
        assert.equal(scenario.deck.discardPile.length, 6);
        assert.equal(
            new Calc(scenario.gameZone.currentScheme.currentSide.accelerationCalc)
                .calculate({match}),
            3,
        );
    });
});
