import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_BOOST,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_HERO_ACTION,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_MINION,
    CARD_TYPE_RESOURCE,
    DIALOG_PAY_COST,
    EFFECT_DISCARD_GAME,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MODIFY_BOOST_ICONS,
    EFFECT_PREVENT_DAMAGE,
    OPERATOR_MAX,
    RESOURCE_ANY,
    RESOURCE_PHYSICAL,
    TARGET_ACTIVATION,
    TARGET_CONDITION_CARD,
    TARGET_EFFECT,
    TARGET_THIS,
    TRAIT_ARMOR,
    TRAIT_KREE,
    TRAIT_SOLDIER,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {DealDamageEffect} from '../../src/effects/deal-damage-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

describe('Militantes Kree modular encounter set', () => {
    const getFixture = async () => {
        const catalog = await loadCatalog();
        const set = catalog.sets.find(({_id}) => _id === 'kree-militants');
        const rhinoScenario = catalog.scenarios.find(({_id}) => _id === 'rhino');
        const captainAmerica = catalog.heroes.find(({_id}) =>
            _id === 'captain-america');
        assert.ok(set);
        assert.ok(rhinoScenario);
        assert.ok(captainAmerica);

        const match = new Match({
            name: 'kree-militants-test',
            mc: {mcSocket: {send() {}}},
        });
        match.persist = async () => {};
        match.refresh = async () => {};
        match.skipDiscardOrderDialog = true;
        const factory = new MatchFactory(match);
        const player = match.createPlayer({
            name: 'Captain America',
            initial: true,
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
        player.refresh = async () => {};
        player.superhero.refresh = async () => {};
        player.superhero.sides.forEach(side => {
            side.refresh = async () => {};
        });
        match.currentPlayer = player;
        match.currentTurnPlayer = player;
        match.openDialog = async () => ({});
        match.scenario = await factory.createScenario({
            ...rhinoScenario.config,
            sets: [],
            defaultSets: [],
            cards: [],
        });
        await match.scenario.initScenario([], false);
        match.phase = 'players';
        match.playing = true;

        return {
            cardsFactory: factory.cardsFactory,
            match,
            player,
            scenario: match.scenario,
            set,
        };
    };

    const getEntry = (set, name) => {
        const entry = set.config.cards.find(({card}) =>
            card.params.name === name);
        assert.ok(entry, `Expected ${name} in Militantes Kree.`);

        return entry;
    };

    const createSetCard = (cardsFactory, scenario, set, name) =>
        cardsFactory.createGameCardFromConfig(
            getEntry(set, name).card,
            {owner: scenario}
        );

    const addEnemy = async ({
        attack,
        cardsFactory,
        name,
        scenario,
    }) => {
        const enemy = cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_MINION,
            params: {
                name,
                set: 'kree-militants-test',
                boost: 0,
                attack,
                scheme: 1,
                hitPoints: 8,
            },
        }, {owner: scenario});
        enemy.controller = scenario;
        scenario.gameZone.addToGameZone(enemy);
        await enemy.initTriggers();

        return enemy;
    };

    const runBoostAbility = async ({
        activationEffect,
        cardsFactory,
        match,
        player,
        scenario,
        set,
        name,
        boostValue = 0,
    }) => {
        const card = createSetCard(cardsFactory, scenario, set, name);
        const boostResolution = {boostValue};

        await card.boostAbility.resolveAbility({
            activation: {effect: activationEffect},
            card,
            effect: boostResolution,
            match,
            player,
        });

        return boostResolution;
    };

    test('registers all four cards with their supplied copy counts and data', async () => {
        const {set} = await getFixture();
        assert.equal(set._id, 'kree-militants');
        assert.equal(set.config.name, 'Militantes Kree');
        assert.equal(set.config.standard, false);
        assert.deepEqual(
            set.config.cards.map(({count, card}) => [
                card.type,
                card.params.name,
                card.params.image,
                card.params.set,
                count,
            ]),
            [
                [
                    CARD_TYPE_ATTACHMENT,
                    'Armadura de combate kree',
                    'sets/kree-militants/16131.png',
                    'kree-militants',
                    1,
                ],
                [
                    CARD_TYPE_MINION,
                    'Comando kree',
                    'sets/kree-militants/16132.png',
                    'kree-militants',
                    3,
                ],
                [
                    CARD_TYPE_MINION,
                    'Lugarteniente kree',
                    'sets/kree-militants/16133.png',
                    'kree-militants',
                    2,
                ],
                [
                    CARD_TYPE_MINION,
                    'Soldado kree',
                    'sets/kree-militants/16134.png',
                    'kree-militants',
                    3,
                ],
            ]
        );

        const armor = getEntry(set, 'Armadura de combate kree').card;
        assert.deepEqual(armor.params.traits, [TRAIT_ARMOR]);
        assert.equal(armor.params.boost, 2);
        assert.deepEqual(armor.params.attach, {
            target: TARGET_CONDITION_CARD,
            condition: {
                isEnemy: true,
                attack: {operator: OPERATOR_MAX},
            },
        });

        const commando = getEntry(set, 'Comando kree').card;
        assert.deepEqual(commando.params.traits, [TRAIT_KREE, TRAIT_SOLDIER]);
        assert.deepEqual(commando.params.keywords, {patrol: true});
        assert.deepEqual(
            {
                attack: commando.params.attack,
                scheme: commando.params.scheme,
                hitPoints: commando.params.hitPoints,
                boost: commando.params.boost,
            },
            {attack: 2, scheme: 1, hitPoints: 6, boost: 2}
        );

        const lieutenant = getEntry(set, 'Lugarteniente kree').card;
        assert.deepEqual(lieutenant.params.traits, [TRAIT_KREE, TRAIT_SOLDIER]);
        assert.deepEqual(lieutenant.params.keywords, {
            guard: true,
            stalwart: true,
        });
        assert.deepEqual(
            {
                attack: lieutenant.params.attack,
                scheme: lieutenant.params.scheme,
                hitPoints: lieutenant.params.hitPoints,
                boost: lieutenant.params.boost,
            },
            {attack: 1, scheme: 2, hitPoints: 7, boost: 0}
        );

        const soldier = getEntry(set, 'Soldado kree').card;
        assert.deepEqual(soldier.params.traits, [TRAIT_KREE, TRAIT_SOLDIER]);
        assert.deepEqual(soldier.params.keywords, {quickStrike: true});
        assert.deepEqual(
            {
                attack: soldier.params.attack,
                scheme: soldier.params.scheme,
                hitPoints: soldier.params.hitPoints,
                boost: soldier.params.boost,
            },
            {attack: 1, scheme: 1, hitPoints: 5, boost: 1}
        );
    });

    test('compiles each printed and Boost ability to one runnable effect', async () => {
        const {cardsFactory, scenario, set} = await getFixture();

        for (const {card: config} of set.config.cards) {
            const card = cardsFactory.createGameCardFromConfig(config, {
                owner: scenario,
            });
            card.abilities.forEach(ability => {
                assert.ok(ability.effect);
                assert.equal(typeof ability.effect.canRun, 'function');
            });
            if (card.boostAbility) {
                assert.ok(card.boostAbility.effect);
                assert.equal(typeof card.boostAbility.effect.canRun, 'function');
            }
        }

        const armor = getEntry(set, 'Armadura de combate kree').card;
        assert.equal(armor.params.abilities[0].type, ABILITY_FORCED_INTERRUPT);
        assert.equal(
            armor.params.abilities[0].params.trigger,
            TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE
        );
        assert.equal(
            armor.params.abilities[0].params.effect.type,
            EFFECT_PREVENT_DAMAGE
        );
        assert.equal(armor.params.abilities[0].params.effect.params.damage, 1);
        assert.equal(armor.params.abilities[1].type, ABILITY_HERO_ACTION);
        assert.deepEqual(
            armor.params.abilities[1].params.arrow.params.resources,
            [RESOURCE_ANY, RESOURCE_ANY, RESOURCE_ANY]
        );
        assert.equal(armor.params.abilities[1].params.arrow.params.sameType, true);
        assert.equal(
            armor.params.abilities[1].params.effect.type,
            EFFECT_DISCARD_GAME
        );
        assert.equal(
            armor.params.abilities[1].params.effect.params.target,
            TARGET_THIS
        );

        const commando = getEntry(set, 'Comando kree').card;
        assert.equal(commando.params.boostAbility.type, ABILITY_BOOST);
        assert.equal(
            commando.params.boostAbility.params.effect.params.effect.type,
            EFFECT_MODIFY_ATTACK
        );
        assert.equal(
            commando.params.boostAbility.params.effect.params.effect.params.target,
            TARGET_ACTIVATION
        );
        assert.equal(
            getEntry(set, 'Lugarteniente kree').card.params.boostAbility.params
                .effect.params.effect.type,
            EFFECT_MODIFY_BOOST_ICONS
        );
        assert.equal(
            getEntry(set, 'Lugarteniente kree').card.params.boostAbility.params
                .effect.params.effect.params.target,
            TARGET_EFFECT
        );
        assert.equal(
            getEntry(set, 'Soldado kree').card.params.boostAbility.params
                .effect.params.effect.type,
            EFFECT_MODIFY_ATTACK
        );
    });

    test('attaches to a highest-ATQ enemy and reduces only its attack damage', async () => {
        const {cardsFactory, match, player, scenario, set} = await getFixture();
        const weaker = await addEnemy({
            attack: 1,
            cardsFactory,
            name: 'Weaker Kree',
            scenario,
        });
        const highest = await addEnemy({
            attack: 3,
            cardsFactory,
            name: 'Highest Kree',
            scenario,
        });
        const tiedHighest = await addEnemy({
            attack: 3,
            cardsFactory,
            name: 'Tied Kree',
            scenario,
        });

        const armor = createSetCard(
            cardsFactory,
            scenario,
            set,
            'Armadura de combate kree'
        );
        armor.controller = scenario;
        scenario.gameZone.addToGameZone(armor);
        const attachEffect = armor.card.createAttachEffect(armor);
        const eligibleEnemies = await attachEffect.getValidTarget({
            card: armor,
            match,
            player,
        });
        assert.equal(eligibleEnemies.includes(weaker), false);
        assert.equal(eligibleEnemies.includes(highest), true);
        assert.equal(eligibleEnemies.includes(tiedHighest), true);
        attachEffect.selectedTarget = highest;
        await attachEffect.runEffect({player});
        await armor.initTriggers();
        assert.ok(highest.attached.includes(armor));

        await new DealDamageEffect({
            match,
            selectedTarget: highest,
            damage: 3,
            isAttack: true,
            character: player.superhero,
        }).runEffect({player});
        assert.equal(highest.damage, 2);

        await new DealDamageEffect({
            match,
            selectedTarget: highest,
            damage: 3,
            isAttack: false,
            character: player.superhero,
        }).runEffect({player});
        assert.equal(highest.damage, 5);
    });

    test('the Hero Action pays three same-type resources before discarding the armor', async () => {
        const {cardsFactory, match, player, scenario, set} = await getFixture();
        const armor = createSetCard(
            cardsFactory,
            scenario,
            set,
            'Armadura de combate kree'
        );
        armor.controller = scenario;
        scenario.gameZone.addToGameZone(armor);
        const attachEffect = armor.card.createAttachEffect(armor);
        const validTargets = await attachEffect.getValidTarget({
            card: armor,
            match,
            player,
        });
        assert.ok(validTargets.includes(match.villain));
        attachEffect.selectedTarget = match.villain;
        await attachEffect.runEffect({player});
        await armor.initTriggers();

        const paymentCards = Array.from({length: 3}, (_, index) =>
            cardsFactory.createGameCardFromConfig({
                type: CARD_TYPE_RESOURCE,
                params: {
                    name: `Physical resource ${index}`,
                    resources: [RESOURCE_PHYSICAL],
                },
            }, {owner: player}));
        player.hand.cards = paymentCards;
        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            if (dialog.dialogType !== DIALOG_PAY_COST) {
                return {};
            }
            assert.deepEqual(dialog.data.requirement, [
                RESOURCE_ANY,
                RESOURCE_ANY,
                RESOURCE_ANY,
            ]);

            return {
                paid: {
                    hand: paymentCards.map(card => ({id: card.id})),
                    generators: [],
                },
                resources: [
                    RESOURCE_PHYSICAL,
                    RESOURCE_PHYSICAL,
                    RESOURCE_PHYSICAL,
                ],
                fullyPaid: true,
            };
        };

        const actionIndex = armor.abilities.findIndex(ability =>
            ability.abilityType === ABILITY_HERO_ACTION);
        assert.notEqual(actionIndex, -1);
        await player.resolveAbility(armor.id, actionIndex);

        assert.equal(dialogs.filter(({dialogType}) =>
            dialogType === DIALOG_PAY_COST).length, 1);
        assert.equal(player.hand.cards.length, 0);
        assert.ok(paymentCards.every(card =>
            player.deck.discardPile.includes(card)));
        assert.equal(match.villain.attached.includes(armor), false);
        assert.ok(
            scenario.deck.discardPile.includes(armor) ||
            scenario.deck.cards.includes(armor)
        );
    });

    test('Boost abilities add their printed attack keywords and icons only on attacks', async () => {
        const {cardsFactory, match, player, scenario, set} = await getFixture();

        const commandoAttack = {isAttack: true, keywords: {}};
        await runBoostAbility({
            activationEffect: commandoAttack,
            cardsFactory,
            match,
            player,
            scenario,
            set,
            name: 'Comando kree',
        });
        assert.deepEqual(commandoAttack.keywords, {piercing: true});

        const soldierAttack = {isAttack: true, keywords: {}};
        await runBoostAbility({
            activationEffect: soldierAttack,
            cardsFactory,
            match,
            player,
            scenario,
            set,
            name: 'Soldado kree',
        });
        assert.deepEqual(soldierAttack.keywords, {overkill: true});

        const lieutenantAttack = {isAttack: true};
        const attackBoost = await runBoostAbility({
            activationEffect: lieutenantAttack,
            cardsFactory,
            match,
            player,
            scenario,
            set,
            name: 'Lugarteniente kree',
        });
        assert.equal(attackBoost.boostValue, 3);

        const lieutenantScheme = {isScheme: true};
        const schemeBoost = await runBoostAbility({
            activationEffect: lieutenantScheme,
            cardsFactory,
            match,
            player,
            scenario,
            set,
            name: 'Lugarteniente kree',
        });
        assert.equal(schemeBoost.boostValue, 0);
    });
});
