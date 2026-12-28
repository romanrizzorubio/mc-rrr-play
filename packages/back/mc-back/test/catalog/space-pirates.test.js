import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    CARD_TYPE_MINION,
    CARD_TYPE_RESOURCE,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    DIALOG_DISCARD_RANDOM_HAND,
    DIALOG_ENCOUNTERS_REVEAL,
    DIALOG_LIST,
    DIALOG_REVEAL_CARDS,
    DIALOG_SELECT_TARGET,
    DIALOG_USE_CARD,
    EFFECT_DEAL_BOOST,
    EFFECT_DISCARD_UNTIL,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_REMOVE_CARD,
    EFFECT_REVEAL_ENCOUNTER,
    EFFECT_STORE_BOOST,
    EFFECT_TOUGH,
    TARGET_ENCOUNTER_DECK,
    TRAIT_CRIMINAL,
    TRIGGER_CHARACTER_GET_ATTACK,
    TRIGGER_THIS_ATTACK,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import blackPanther from '../../../mc-data/seed/catalog/heroes/blackpanther.js';
import rhino from '../../../mc-data/seed/catalog/scenarios/rhino.js';
import {EnemyAttackEffect} from '../../src/effects/enemy-attack-effect.js';
import {GetAttackEffect} from '../../src/effects/get-attack-effect.js';
import {ResolveBoostEffect} from '../../src/effects/resolve-boost-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

const SET = 'space-pirates';
const SET_NAME = 'Piratas espaciales';

describe('Piratas espaciales modular encounter set', () => {
    let catalogPromise;

    const getCatalog = () => {
        catalogPromise ??= loadCatalog();

        return catalogPromise;
    };

    const getSet = async () => {
        const {sets} = await getCatalog();
        const set = sets.find(({_id}) => _id === SET);
        assert.ok(set, `Expected modular set "${SET}" to be registered.`);

        return set;
    };

    const getEntry = (set, name) => {
        const entry = set.config.cards.find(({card}) =>
            card.params.name === name);
        assert.ok(entry, `Expected ${name} in ${SET_NAME}.`);

        return entry;
    };

    const createGame = async () => {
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
            name: 'space-pirates-test',
            autoSave: false,
        });
        match.persist = async () => {};
        match.refresh = async () => {};
        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            if (dialog.dialogType === DIALOG_DISCARD_RANDOM_HAND &&
                dialog.data?.cards?.length) {
                return {selected: {id: dialog.data.cards[0].id}};
            }
            if (dialog.dialogType === DIALOG_SELECT_TARGET &&
                dialog.data?.cards?.length) {
                return {selected: {id: dialog.data.cards[0].id}};
            }
            if (dialog.dialogType === DIALOG_USE_CARD &&
                dialog.data?.cards?.length) {
                return {selected: {id: dialog.data.cards[0].id}};
            }

            const option = dialog.data?.options?.[0];
            if (option) {
                return {selected: {id: option.id}};
            }

            return {};
        };
        const factory = new MatchFactory(match);
        const superhero = factory.createSuperhero({
            ...structuredClone(blackPanther.config),
            cards: [],
            nemesis: [],
            precon: [],
        });
        superhero.selectedSide = 1;
        const player = match.createPlayer({
            name: 'Player',
            initial: true,
            superhero,
        });
        player.initPlayer();

        const scenario = await factory.createScenario({
            ...structuredClone(rhino.config),
            defaultSets: [],
            setAsideSets: [],
            sets: [],
        });
        match.addScenario(scenario);
        await match.initScenario(match.createObligations(), false);
        await match.resolveSetupDecks();
        match.phase = 'players';
        match.playing = true;

        return {dialogs, factory, match, player, scenario};
    };

    const createGameCard = (cardsFactory, cardConfig, owner) =>
        cardsFactory.createGameCardFromConfig(cardConfig, {owner});

    const putInScenario = async (card, scenario, match, player) => {
        card.controller = scenario;
        scenario.gameZone.addToGameZone(card);
        await card.initTriggers({match, player});
    };

    test('loads the printed cards, counts, stats, boosts, and compiled abilities', async () => {
        const set = await getSet();

        assert.equal(set.config.name, SET_NAME);
        assert.equal(set.config.standard, false);
        assert.deepEqual(
            set.config.cards.map(({count, card}) => [card.params.name, count]),
            [
                ['Comandante pirata', 1],
                ['Lacaya pirata', 4],
                ['Dar la voz de alarma', 1],
                ['Honor entre ladrones', 2],
            ]
        );

        const commander = getEntry(set, 'Comandante pirata').card;
        const lackey = getEntry(set, 'Lacaya pirata').card;
        const alarm = getEntry(set, 'Dar la voz de alarma').card;
        const honor = getEntry(set, 'Honor entre ladrones').card;

        for (const card of [commander, lackey, alarm, honor]) {
            assert.equal(card.params.set, SET);
        }
        assert.equal(commander.type, CARD_TYPE_MINION);
        assert.deepEqual(commander.params.traits, [TRAIT_CRIMINAL]);
        assert.deepEqual(
            [
                commander.params.attack,
                commander.params.scheme,
                commander.params.hitPoints,
                commander.params.boost,
                commander.params.keywords.quickStrike,
            ],
            [2, 2, 6, 1, true]
        );
        assert.equal(commander.params.abilities[0].type, ABILITY_FORCED_RESPONSE);
        assert.equal(commander.params.abilities[0].params.trigger, TRIGGER_THIS_ATTACK);
        assert.equal(commander.params.abilities[0].params.effect.params.effects[1].type, EFFECT_REMOVE_CARD);
        assert.equal(commander.params.boostAbility.params.effect.type, EFFECT_DEAL_BOOST);

        assert.equal(lackey.type, CARD_TYPE_MINION);
        assert.equal(getEntry(set, 'Lacaya pirata').count, 4);
        assert.deepEqual(lackey.params.traits, [TRAIT_CRIMINAL]);
        assert.deepEqual(
            [
                lackey.params.attack,
                lackey.params.scheme,
                lackey.params.hitPoints,
                lackey.params.boost,
                lackey.params.keywords.quickStrike,
            ],
            [2, 1, 3, 1, true]
        );
        assert.equal(lackey.params.abilities[0].type, ABILITY_FORCED_RESPONSE);
        assert.equal(lackey.params.abilities[0].params.effect.type, EFFECT_REMOVE_CARD);
        assert.equal(lackey.params.abilities[0].params.effect.params.showDialog, true);

        assert.equal(alarm.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.deepEqual(alarm.params.startingThreat, [2, true]);
        assert.equal(alarm.params.boost, 0);
        assert.equal(alarm.params.abilities[0].type, ABILITY_CONSTANT);
        assert.equal(alarm.params.abilities[0].params.trigger, TRIGGER_CHARACTER_GET_ATTACK);
        assert.equal(alarm.params.abilities[0].params.effect.type, EFFECT_MODIFY_ATTACK_VALUE);
        assert.equal(
            alarm.params.boostAbility.params.effect.type,
            EFFECT_REVEAL_ENCOUNTER
        );
        assert.equal(
            alarm.params.boostAbility.params.effect.params.card,
            'card'
        );

        assert.equal(honor.type, CARD_TYPE_TREACHERY);
        assert.equal(honor.params.boost, 2);
        assert.equal(honor.params.abilities[0].params.effect.params.effects[0].type, EFFECT_DISCARD_UNTIL);
        assert.equal(honor.params.abilities[0].params.effect.params.effects[0].params.target, TARGET_ENCOUNTER_DECK);
        assert.equal(
            honor.params.abilities[0].params.effect.params.effects[0].params.showDiscardedCards,
            true
        );
        assert.equal(honor.params.abilities[0].params.effect.params.effects[2].type, EFFECT_TOUGH);
        assert.equal(honor.params.abilities[0].params.effect.params.effects[3].type, EFFECT_STORE_BOOST);

        const factory = new MatchFactory(new Match({
            mc: {mcSocket: {send() {}}},
            name: 'space-pirates-compile-test',
            autoSave: false,
        })).cardsFactory;
        for (const {card: cardConfig} of set.config.cards) {
            const gameCard = createGameCard(factory, cardConfig, {});
            const abilities = [
                ...gameCard.abilities,
                ...(gameCard.boostAbility ? [gameCard.boostAbility] : []),
            ];

            for (const ability of abilities) {
                assert.ok(ability.effect, `${cardConfig.params.name} needs an effect.`);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            }
        }
    });

    test('both forced responses remove the damaged-player cards from the game', async () => {
        const {dialogs, factory, match, player, scenario} = await createGame();
        const set = await getSet();
        const commander = createGameCard(
            factory.cardsFactory,
            getEntry(set, 'Comandante pirata').card,
            scenario
        );
        const lackey = createGameCard(
            factory.cardsFactory,
            getEntry(set, 'Lacaya pirata').card,
            scenario
        );
        await putInScenario(commander, scenario, match, player);
        await putInScenario(lackey, scenario, match, player);
        const handCards = ['Hand card one', 'Hand card two'].map(name =>
            createGameCard(factory.cardsFactory, {
                type: CARD_TYPE_RESOURCE,
                params: {name},
            }, player));
        player.hand.cards.push(...handCards);
        const commanderAttack = new EnemyAttackEffect({
            enemy: commander,
            giveBoost: false,
            match,
            selectedTarget: player,
        });
        await commanderAttack.runEffect({match, player});

        assert.ok(player.superhero.damage > 0);
        assert.equal(match.removedCards.length, 1);
        assert.ok(handCards.some(card => match.removedCards.includes(card)));
        assert.equal(handCards.filter(card => player.hand.cards.includes(card)).length, 1);
        assert.equal(handCards.some(card => player.deck.discardPile.includes(card)), false);
        const randomSelectionDialog = dialogs.find(dialog =>
            dialog.dialogType === DIALOG_DISCARD_RANDOM_HAND);
        assert.ok(randomSelectionDialog);
        assert.strictEqual(randomSelectionDialog.targetPlayer, player);
        assert.deepEqual(
            randomSelectionDialog.data.cards.map(({id}) => id),
            handCards.map(({id}) => id)
        );
        assert.ok(
            match.removedCards.includes(handCards[0]),
            'The card selected by the hand dialog should be removed from the game.'
        );

        const deckCards = ['Top player card', 'Next player card'].map(name =>
            createGameCard(factory.cardsFactory, {
                type: CARD_TYPE_RESOURCE,
                params: {name, image: 'sets/space-pirates/test-resource.png'},
            }, player));
        player.deck.cards = deckCards;
        const lackeyAttack = new EnemyAttackEffect({
            enemy: lackey,
            giveBoost: false,
            match,
            selectedTarget: player,
        });
        await lackeyAttack.runEffect({match, player});

        assert.equal(match.removedCards.length, 2);
        assert.ok(match.removedCards.some(card => card.name === 'Top player card'));
        assert.equal(player.deck.cards.length, 1);
        assert.equal(player.deck.cards[0].name, 'Next player card');
        assert.equal(
            player.deck.discardPile.some(card => card.name === 'Top player card'),
            false
        );
        const deckRemovalDialog = dialogs.find(dialog =>
            dialog.dialogType === DIALOG_LIST);
        assert.ok(deckRemovalDialog);
        assert.equal(deckRemovalDialog.showToAll, true);
        assert.strictEqual(deckRemovalDialog.targetPlayer, player);
        assert.equal(deckRemovalDialog.title, 'Carta retirada del juego');
        assert.equal(deckRemovalDialog.subtitle, undefined);
        assert.deepEqual(deckRemovalDialog.data.options, []);
        assert.equal(deckRemovalDialog.data.card.name, 'Top player card');
        assert.equal(
            deckRemovalDialog.data.card.image,
            'sets/space-pirates/test-resource.png'
        );
    });

    test('Dar la voz de alarma grants +1 ATQ to enemies but not heroes', async () => {
        const {factory, match, player, scenario} = await createGame();
        const set = await getSet();
        const alarm = createGameCard(
            factory.cardsFactory,
            getEntry(set, 'Dar la voz de alarma').card,
            scenario
        );
        await putInScenario(alarm, scenario, match, player);

        const villainAttack = new GetAttackEffect({
            match,
            selectedTarget: match.villain,
        });
        await villainAttack.runEffect({match, player});
        assert.equal(villainAttack.attack, match.villain.attack + 1);

        const heroAttack = new GetAttackEffect({
            match,
            selectedTarget: player.superhero.currentSide,
        });
        await heroAttack.runEffect({match, player});
        assert.equal(heroAttack.attack, player.superhero.currentSide.attack);
    });

    test('Dar la voz de alarma is revealed as an encounter when drawn as a boost', async () => {
        const {dialogs, factory, match, player, scenario} = await createGame();
        const set = await getSet();
        const alarm = createGameCard(
            factory.cardsFactory,
            getEntry(set, 'Dar la voz de alarma').card,
            scenario
        );
        dialogs.length = 0;
        scenario.deck.cards = [alarm];
        const boost = new ResolveBoostEffect({
            card: alarm,
            enemyActivation: {
                boostCards: [alarm],
                boostResolutionResults: [],
            },
            match,
        });

        await boost.runEffect({match, player});

        const boostDialog = dialogs.find(dialog =>
            dialog.dialogType === DIALOG_ENCOUNTERS_REVEAL &&
            dialog.data?.isBoost);
        const encounterRevealDialog = dialogs.find(dialog =>
            dialog.dialogType === DIALOG_ENCOUNTERS_REVEAL &&
            !dialog.data?.isBoost);

        assert.ok(boostDialog);
        assert.equal(boostDialog.data.card.id, alarm.id);
        assert.ok(encounterRevealDialog);
        assert.equal(encounterRevealDialog.data.card.id, alarm.id);
        assert.ok(scenario.gameZone.cards.includes(alarm));
    });

    test('Honor entre ladrones reveals a Criminal minion, gives it Tough, and stores a facedown future boost', async () => {
        const {dialogs, factory, match, player, scenario} = await createGame();
        const set = await getSet();
        const honor = createGameCard(
            factory.cardsFactory,
            getEntry(set, 'Honor entre ladrones').card,
            scenario
        );
        const discardedCard = createGameCard(factory.cardsFactory, {
            type: CARD_TYPE_TREACHERY,
            params: {name: 'Non-minion encounter card', boost: 0},
        }, scenario);
        const criminalMinion = createGameCard(
            factory.cardsFactory,
            getEntry(set, 'Comandante pirata').card,
            scenario
        );
        const futureBoost = createGameCard(factory.cardsFactory, {
            type: CARD_TYPE_TREACHERY,
            params: {name: 'Facedown future boost', boost: 1},
        }, scenario);
        const remainingCard = createGameCard(factory.cardsFactory, {
            type: CARD_TYPE_TREACHERY,
            params: {name: 'Remaining encounter card', boost: 0},
        }, scenario);
        scenario.deck.discardPile = [];
        scenario.deck.cards = [
            discardedCard,
            criminalMinion,
            futureBoost,
            remainingCard,
        ];
        player.superhero.selectedSide = 0;

        const whenRevealed = honor.abilities.find(ability =>
            ability.isWhenRevealed);
        assert.ok(whenRevealed);
        await new RevealEncounterEffect({
            match,
            player,
            selectedTarget: honor,
        }).runEffect({match, player});

        assert.equal(match.scenario, scenario);
        assert.equal(whenRevealed.resolved, true);
        assert.ok(scenario.deck.discardPile.includes(discardedCard));
        assert.equal(scenario.deck.discardPile.includes(criminalMinion), false);
        const discardedCardsDialog = dialogs.find(dialog =>
            dialog.dialogType === DIALOG_REVEAL_CARDS);
        assert.ok(discardedCardsDialog);
        assert.equal(
            discardedCardsDialog.title,
            'Cartas descartadas por Honor entre ladrones'
        );
        assert.deepEqual(
            discardedCardsDialog.data.cards.map(({id}) => id),
            [discardedCard, criminalMinion].map(({id}) => id)
        );
        assert.equal(criminalMinion.tough, 1);
        assert.equal(criminalMinion.isInPlay, true);
        assert.equal(match.villain.faceDown.length, 1);
        assert.equal(match.villain.faceDown[0].isFutureBoost, true);
        assert.strictEqual(match.villain.faceDown[0].card, futureBoost);
        assert.equal(scenario.deck.cards.includes(futureBoost), false);

        const discardUntil = whenRevealed.effect.effects[0];
        assert.equal(discardUntil.effectType, EFFECT_DISCARD_UNTIL);
        assert.equal(discardUntil.removeFromDiscard, true);
    });
});
