import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_BOOST,
    ABILITY_WHEN_REVEALED,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    DIALOG_SELECT_TARGET,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_DEAL_BOOST,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DO_IF,
    EFFECT_ENGAGE,
    EFFECT_EXHAUST,
    EFFECT_PLACE_THREAT,
    EFFECT_TAKE_DAMAGE,
    KEYWORD_HINDER,
    KEYWORD_PATROL,
    KEYWORD_SURGE,
    KEYWORD_VILLAINOUS,
    KEYWORD_VICTORY,
    TARGET_MAIN_SCHEME,
    TARGET_SCENARIO,
    TARGET_YOU,
    TARGET_YOUR_SUPERHERO,
    TARGET_VILLAIN,
    TRAIT_BADOON,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {pymParticles} from '../../../mc-data/seed/catalog/shared/resources.js';
import {EnemyAttackEffect} from '../../src/effects/enemy-attack-effect.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';
import {ResolveBoostEffect} from '../../src/effects/resolve-boost-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

const SET = 'badoon-headhunter';
const SCENARIO = 'brotherhood-of-badoon';
const HEADHUNTER_NAME = 'Cazador de cabezas badoon';
const ON_THE_HUNT_NAME = 'De cacería';
const GUILTY_OF_A_CRIME_NAME = 'Culpable de un delito';
const HENCHMAN_NAME = 'Secuaz de cazador de cabezas';
const SIDE_SCHEME_NAME = 'Captura de fugitivos';

const getEntry = (set, name) => {
    const entry = set.config.cards.find(({card}) => card.params.name === name);
    assert.ok(entry, `Expected ${name} in ${set.config.name}.`);

    return entry;
};

const createGameCard = (factory, scenario, cardConfig) =>
    factory.cardsFactory.createGameCardFromConfig(
        structuredClone(cardConfig),
        {owner: scenario}
    );

describe('Cazador de Cabezas Badoon modular encounter set', () => {
    let catalogPromise;

    const getCatalog = () => {
        catalogPromise ??= loadCatalog();

        return catalogPromise;
    };

    const createGame = async ({playerCount = 1} = {}) => {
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
            name: 'badoon-headhunter-test',
            autoSave: false,
        });
        match.persist = async () => {};
        match.refresh = async () => {};

        let optionIndex = 0;
        match.openDialog = async ({data, dialogType}) => {
            if (dialogType === DIALOG_SELECT_TARGET &&
                data?.cards?.length) {
                return {selected: {id: data.cards[0].id}};
            }

            const option = data?.options?.[optionIndex] ??
                data?.options?.[0];
            if (option) {
                return {selected: {id: option.id}};
            }

            const card = data?.cards?.[0];
            return card ? {selected: {id: card.id}} : {};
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

        const scenarioRecord = catalog.scenarios.find(({_id}) =>
            _id === SCENARIO);
        assert.ok(scenarioRecord);
        const scenario = await factory.createScenario(
            structuredClone(scenarioRecord.config)
        );
        match.addScenario(scenario);
        await match.initScenario(match.createObligations(), false);
        await match.resolveSetupDecks();

        return {
            factory,
            match,
            players: match.players,
            scenario,
            selectOption(index) {
                optionIndex = index;
            },
        };
    };

    test('catalog preserves every supplied card and compiles its abilities', async () => {
        const {sets} = await getCatalog();
        const set = sets.find(({_id}) => _id === SET);
        assert.ok(set);
        assert.equal(set.config.name, 'Cazador de Cabezas Badoon');
        assert.equal(set.config.standard, false);
        assert.deepEqual(
            set.config.cards.map(({card}) => card.params.name),
            [
                HEADHUNTER_NAME,
                ON_THE_HUNT_NAME,
                GUILTY_OF_A_CRIME_NAME,
                HENCHMAN_NAME,
                SIDE_SCHEME_NAME,
            ]
        );
        assert.deepEqual(
            set.config.cards.map(({count}) => count),
            [1, 1, 1, 1, 1]
        );
        for (const {card} of set.config.cards) {
            assert.equal(card.params.set, SET);
            assert.equal(
                card.params.image,
                `sets/${SET}/${card.params.image.match(/(\d+)\.png$/)[1]}.png`
            );
        }
        assert.deepEqual(
            set.config.cards.map(({card}) => card.params.boost),
            [0, 1, 1, 3, 3]
        );

        const headhunter = getEntry(set, HEADHUNTER_NAME).card;
        assert.equal(headhunter.type, CARD_TYPE_MINION);
        assert.deepEqual(headhunter.params.traits, [TRAIT_BADOON]);
        assert.deepEqual(headhunter.params.keywords, {
            [KEYWORD_VICTORY]: 2,
            [KEYWORD_VILLAINOUS]: true,
        });
        assert.deepEqual(
            headhunter.params.boostAbility.params.effect,
            {
                type: EFFECT_ENGAGE,
                params: {
                    cardSource: 'card',
                    target: TARGET_YOU,
                },
            }
        );

        const onTheHunt = getEntry(set, ON_THE_HUNT_NAME).card;
        assert.equal(onTheHunt.type, CARD_TYPE_TREACHERY);
        assert.deepEqual(onTheHunt.params.keywords, {
            [KEYWORD_SURGE]: true,
        });
        assert.equal(onTheHunt.params.abilities[0].type, ABILITY_WHEN_REVEALED);
        const choice = onTheHunt.params.abilities[0].params.effect;
        assert.equal(choice.type, EFFECT_CHOOSE);
        assert.deepEqual(
            choice.params.options.map(({type}) => type),
            [EFFECT_TAKE_DAMAGE, EFFECT_DISCARD_RANDOM]
        );
        assert.deepEqual(
            choice.params.options.map(({params}) => params.title),
            [
                'Sufre 2 de Daño',
                'Descarta 1 carta al azar de tu mano',
            ]
        );
        assert.deepEqual(
            choice.params.options.map(({params}) => params.target),
            [TARGET_YOU, TARGET_YOU]
        );
        assert.equal(choice.params.options[0].params.damage, 2);
        assert.equal(choice.params.options[1].params.count, 1);

        for (const name of [ON_THE_HUNT_NAME, GUILTY_OF_A_CRIME_NAME]) {
            const treachery = getEntry(set, name).card;
            assert.equal(treachery.params.boostAbility.type, ABILITY_BOOST);
            assert.deepEqual(
                treachery.params.boostAbility.params.effect,
                {
                    type: EFFECT_DEAL_BOOST,
                    params: {
                        count: 1,
                        target: TARGET_VILLAIN,
                    },
                }
            );
        }

        const guilty = getEntry(set, GUILTY_OF_A_CRIME_NAME).card;
        assert.equal(guilty.params.abilities[0].type, ABILITY_WHEN_REVEALED);
        const [exhaust, fallback] =
            guilty.params.abilities[0].params.effect.params.effects;
        assert.equal(exhaust.type, EFFECT_EXHAUST);
        assert.equal(exhaust.params.target, TARGET_YOUR_SUPERHERO);
        assert.equal(fallback.type, EFFECT_DO_IF);
        assert.deepEqual(fallback.params.condition, {
            'effects.0.resolved': false,
        });
        assert.deepEqual(fallback.params.effect, {
            type: EFFECT_PLACE_THREAT,
            params: {
                threat: 2,
                target: TARGET_MAIN_SCHEME,
            },
        });
        assert.equal(
            guilty.params.abilities[0].params.effect.type,
            EFFECT_CHAINED
        );

        const henchman = getEntry(set, HENCHMAN_NAME).card;
        assert.equal(henchman.type, CARD_TYPE_MINION);
        assert.deepEqual(henchman.params.traits, [TRAIT_BADOON]);
        assert.deepEqual(henchman.params.keywords, {
            [KEYWORD_SURGE]: true,
            [KEYWORD_PATROL]: true,
        });
        assert.deepEqual(
            [
                henchman.params.attack,
                henchman.params.scheme,
                henchman.params.hitPoints,
            ],
            [2, 1, 8]
        );

        const sideScheme = getEntry(set, SIDE_SCHEME_NAME).card;
        assert.equal(sideScheme.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.equal(sideScheme.params.startingThreat, 2);
        assert.deepEqual(sideScheme.params.icons, {crisis: true});
        assert.deepEqual(sideScheme.params.keywords, {
            [KEYWORD_SURGE]: true,
            [KEYWORD_HINDER]: [3, true],
        });

        const cardsFactory = new CardsFactory({
            match: {players: [], triggerCards: {}},
        });
        for (const {card} of set.config.cards) {
            const gameCard = cardsFactory.createGameCard({
                card: cardsFactory.createCard(card),
                owner: {},
            });
            const abilities = [
                ...gameCard.abilities,
                ...(gameCard.boostAbility ? [gameCard.boostAbility] : []),
            ];
            for (const ability of abilities) {
                assert.ok(ability.effect, `${card.params.name} needs an effect.`);
                assert.equal(Array.isArray(ability.effect), false);
                assert.equal(typeof ability.effect.canRun, 'function');
            }
        }
    });

    test('headhunter boost engages itself and Villainous grants a boost on its activation', async () => {
        const {sets} = await getCatalog();
        const set = sets.find(({_id}) => _id === SET);
        const {factory, match, players, scenario} = await createGame();
        const [player] = players;
        const headhunter = createGameCard(
            factory,
            scenario,
            getEntry(set, HEADHUNTER_NAME).card
        );
        scenario.deck.cards.push(headhunter);

        const villain = scenario.gameZone.currentVillain;
        const villainActivation = new EnemyAttackEffect({
            enemy: villain,
            match,
            selectedTarget: player,
        });
        villainActivation.boostCards.push(headhunter);
        const boost = new ResolveBoostEffect({
            card: headhunter,
            enemyActivation: villainActivation,
            match,
        });
        await boost.runEffect({match, player});

        assert.equal(headhunter.isInPlay, true);
        assert.equal(headhunter.controller === scenario, true);
        assert.equal(headhunter.engaged === player, true);
        assert.ok(player.minions.includes(headhunter));

        const minionActivation = new EnemyAttackEffect({
            enemy: headhunter,
            match,
            selectedTarget: player,
        });
        await minionActivation.dealBoostCards({match, player});
        assert.equal(minionActivation.boostCards.length, 1);
    });

    test('De cacería resolves either its damage or random-discard choice', async () => {
        const {sets} = await getCatalog();
        const set = sets.find(({_id}) => _id === SET);

        for (const choiceIndex of [0, 1]) {
            const {factory, match, players, scenario, selectOption} =
                await createGame();
            const [player] = players;
            const card = createGameCard(
                factory,
                scenario,
                getEntry(set, ON_THE_HUNT_NAME).card
            );
            selectOption(choiceIndex);

            let handCard;
            if (choiceIndex === 1) {
                assert.equal(player.hand.cards.length, 0);
                handCard = factory.cardsFactory.createGameCardFromConfig(
                    structuredClone(pymParticles),
                    {owner: player}
                );
                const deckCard = factory.cardsFactory.createGameCardFromConfig(
                    structuredClone(pymParticles),
                    {owner: player}
                );
                player.deck.cards.push(deckCard);
                player.hand.addCard(handCard);
            }

            const damageBefore = player.superhero.currentSide.damage;
            const reveal = new RevealEncounterEffect({
                card,
                match,
                player,
            });
            await reveal.reveal({match, player});

            if (choiceIndex === 0) {
                assert.equal(
                    player.superhero.currentSide.damage,
                    damageBefore + 2
                );
            } else {
                assert.equal(player.superhero.currentSide.damage, damageBefore);
                assert.equal(player.hand.cards.includes(handCard), false);
                assert.ok(player.deck.discardPile.includes(handCard));
            }
        }
    });

    test('Culpable de un delito exhausts the superhero or adds threat when already exhausted', async () => {
        const {sets} = await getCatalog();
        const set = sets.find(({_id}) => _id === SET);

        for (const alreadyExhausted of [false, true]) {
            const {factory, match, players, scenario} = await createGame();
            const [player] = players;
            const superhero = player.superhero.currentSide;
            const mainScheme = scenario.gameZone.currentScheme.currentSide;
            const threatBefore = mainScheme.threat;
            if (alreadyExhausted) {
                superhero.setExhausted(true);
            }

            const card = createGameCard(
                factory,
                scenario,
                getEntry(set, GUILTY_OF_A_CRIME_NAME).card
            );
            const reveal = new RevealEncounterEffect({
                card,
                match,
                player,
            });
            await reveal.reveal({match, player});

            assert.equal(superhero.exhausted, true);
            assert.equal(
                mainScheme.threat,
                threatBefore + (alreadyExhausted ? 2 : 0)
            );
        }
    });

    test('treachery boost abilities add one card to the current Villain activation', async () => {
        const {sets} = await getCatalog();
        const set = sets.find(({_id}) => _id === SET);
        const {factory, match, players, scenario} = await createGame();
        const [player] = players;
        const villain = scenario.gameZone.currentVillain;

        for (const name of [ON_THE_HUNT_NAME, GUILTY_OF_A_CRIME_NAME]) {
            const card = createGameCard(
                factory,
                scenario,
                getEntry(set, name).card
            );
            const activation = new EnemyAttackEffect({
                enemy: villain,
                match,
                selectedTarget: player,
            });
            activation.boostCards.push(card);

            const boost = new ResolveBoostEffect({
                card,
                enemyActivation: activation,
                match,
            });
            await boost.runEffect({match, player});

            assert.equal(activation.boostCards.length, 2);
        }
    });

    test('Captura de fugitivos enters play with starting and per-player Hinder threat', async () => {
        const {sets} = await getCatalog();
        const set = sets.find(({_id}) => _id === SET);
        const {factory, match, players, scenario} =
            await createGame({playerCount: 2});
        const [player] = players;
        const sideScheme = createGameCard(
            factory,
            scenario,
            getEntry(set, SIDE_SCHEME_NAME).card
        );
        const putPlay = new PutPlayEffect({
            card: sideScheme,
            controller: scenario,
            match,
            target: TARGET_SCENARIO,
        });
        await putPlay.runEffect({match, player});

        assert.equal(sideScheme.threat, 2 + 3 * players.length);
        assert.equal(sideScheme.surge, true);
        assert.equal(sideScheme.hasCrisis, true);
    });
});
