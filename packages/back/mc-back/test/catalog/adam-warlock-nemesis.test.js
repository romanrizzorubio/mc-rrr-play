import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_OPTION,
    ABILITY_WHEN_REVEALED,
    CALC_DIFFERENT_ASPECTS,
    CARD_TYPE_EVENT,
    CARD_TYPE_MINION,
    CARD_TYPE_OBLIGATION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CLASSIFICATION_AGGRESSION,
    CLASSIFICATION_JUSTICE,
    CLASSIFICATION_LEADERSHIP,
    CLASSIFICATION_PROTECTION,
    EFFECT_CANNOT_TARGET,
    EFFECT_CATEGORY_THREAT_REMOVAL,
    EFFECT_CHAINED,
    EFFECT_CHOOSE_ABILITY,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF,
    EFFECT_ENGAGE,
    EFFECT_EXHAUST,
    EFFECT_FLIP,
    EFFECT_MAY,
    EFFECT_MOVE_THREAT,
    EFFECT_PLACE_THREAT,
    EFFECT_REMOVE_CARD,
    EFFECT_REMOVE_THREAT,
    EFFECT_REVEAL_ENCOUNTER,
    EFFECT_SEARCH_CARD_REVEAL,
    EFFECT_STUN,
    KEYWORD_INCITE,
    KEYWORD_QUICK_STRIKE,
    KEYWORD_TOUGHNESS,
    PRIORITY_FORCED_RESPONSE,
    TARGET_ALTEREGO,
    TARGET_ALTEREGO_SIDE,
    TARGET_CARD,
    TARGET_MAIN_SCHEME,
    TARGET_YOU,
    TARGET_YOUR_SUPERHERO,
    TRAIT_ELITE,
    TRAIT_MYSTIC,
    TRIGGER_INSTANT,
    TRIGGER_PLAYER_DECK_CYCLED,
    TRIGGER_THIS_ACTIVATES,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {EnemyActivationEffect} from '../../src/effects/enemy-activation-effect.js';
import {MoveToDeckEffect} from '../../src/effects/move-to-deck-effect.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Deck} from '../../src/model/match/deck.js';
import {Match} from '../../src/model/match/match.js';

const universalChurchName = 'Iglesia Universal de la Verdad';

const createFixture = async name => {
    const catalog = await loadCatalog();
    const hero = catalog.heroes.find(({_id}) => _id === 'adam-warlock');
    const scenarioConfig = catalog.scenarios.find(({_id}) =>
        _id === 'risky-business')?.config;
    assert.ok(hero, 'Missing Adam Warlock catalog config.');
    assert.ok(scenarioConfig, 'Missing the Risky Business scenario config.');

    const match = new Match({
        mc: {mcSocket: {send() {}}},
        name,
    });
    match.openDialog = async ({data} = {}) => data?.cards?.[0] ?
        {selected: data.cards[0]} :
        {};
    match.openPublicDialog = async () => ({});

    const matchFactory = new MatchFactory(match);
    const superhero = matchFactory.createSuperhero({
        ...hero.config,
        cards: [],
        precon: [],
    });
    superhero.selectedSide = 1;
    superhero.refresh = async () => {};
    const player = match.createPlayer({
        name: 'Adam Warlock',
        superhero,
        initial: true,
    });
    player.initPlayer();
    await superhero.initTriggers({match, player});

    const scenario = await matchFactory.createScenario({
        ...scenarioConfig,
        cards: [],
        defaultSets: [],
        setAsideCards: [],
        sets: [],
    });
    [
        ...scenario.villains,
        ...scenario.expertVillains,
        ...scenario.mainSchemes,
    ].forEach(card => {
        card.owner = scenario;
        card.sides?.forEach(side => {
            side.owner = scenario;
        });
    });
    scenario.deck = new Deck({owner: scenario, isScenarioDeck: true});

    const zone = scenario.createZone();
    zone.addPlayer(player);
    zone.addVillain(scenario.villains[0]);
    const mainScheme = scenario.mainSchemes[0];
    mainScheme.selectedSide = 1;
    zone.addScheme(mainScheme);
    mainScheme.currentSide.initScheme();
    match.addScenario(scenario);

    return {
        cardsFactory: new CardsFactory({match}),
        catalog,
        hero,
        mainScheme,
        match,
        player,
        scenario,
        superhero,
        zone,
    };
};

const getNemesisEntry = (hero, name) => {
    const entry = hero.config.nemesis.find(({card}) =>
        card.params.name === name);
    assert.ok(entry, `Missing Adam Warlock nemesis card: ${name}`);

    return entry;
};

const createNemesisCard = (fixture, name) => {
    const {card} = getNemesisEntry(fixture.hero, name);

    return fixture.cardsFactory.createGameCardFromConfig(card, {
        owner: fixture.scenario,
    });
};

const createTestDeckCard = (cardsFactory, player, name, classification) =>
    cardsFactory.createGameCardFromConfig({
        type: CARD_TYPE_EVENT,
        params: {
            name,
            set: 'test',
            ...(classification ? {classification} : {}),
        },
    }, {owner: player});

const putInScenario = async ({card, match, player, scenario}) => {
    const effect = new PutPlayEffect({
        card,
        controller: scenario,
        match,
    });
    await effect.runEffect({card, match, player});
};

const setPlayerDeck = (cards, player) => {
    player.deck.cards = cards.slice();
    player.deck.discardPile = [];
    player.deck.emptyEventResolved = false;
};

describe('Adam Warlock nemesis', () => {
    test('defines the Obligation and complete nemesis set with printed properties', async () => {
        const {hero} = await createFixture('adam-warlock-nemesis-catalog');
        const obligation = hero.config.obligation;
        assert.equal(obligation.count, 1);
        assert.equal(obligation.card.type, CARD_TYPE_OBLIGATION);
        assert.equal(obligation.card.params.name, 'Ciclo de regeneración');
        assert.equal(obligation.card.params.image, 'heroes/adam-warlock/21066.png');
        assert.equal(obligation.card.params.boost, 2);
        assert.equal(obligation.card.params.giveToOwner, true);
        assert.equal(obligation.card.params.triggerInstant, true);

        const [adoption, resolution] = obligation.card.params.abilities;
        assert.equal(adoption.type, ABILITY_CONSTANT);
        assert.equal(adoption.params.trigger, TRIGGER_INSTANT);
        assert.equal(adoption.params.effect.type, EFFECT_MAY);
        assert.equal(
            adoption.params.effect.params.effect.type,
            EFFECT_FLIP
        );
        assert.equal(
            adoption.params.effect.params.effect.params.target,
            TARGET_YOUR_SUPERHERO
        );
        assert.equal(
            adoption.params.effect.params.effect.params.formTarget,
            TARGET_ALTEREGO_SIDE
        );
        assert.equal(resolution.params.trigger, TRIGGER_INSTANT);
        assert.equal(
            resolution.params.effect.type,
            EFFECT_CHOOSE_ABILITY
        );
        const [exhaustOption, discardOption] =
            resolution.params.effect.params.options;
        assert.equal(exhaustOption.type, ABILITY_OPTION);
        assert.equal(exhaustOption.params.arrow.type, EFFECT_EXHAUST);
        assert.equal(
            exhaustOption.params.arrow.params.target,
            TARGET_ALTEREGO
        );
        assert.equal(exhaustOption.params.effect.type, EFFECT_REMOVE_CARD);
        assert.equal(
            exhaustOption.params.effect.params.target,
            TARGET_CARD
        );
        assert.equal(discardOption.params.effect.type, EFFECT_CHAINED);
        const [discardTop, placeThreat, discardObligation] =
            discardOption.params.effect.params.effects;
        assert.equal(discardTop.type, EFFECT_DISCARD_FROM_DECK);
        assert.equal(discardTop.params.count, 5);
        assert.equal(placeThreat.type, EFFECT_PLACE_THREAT);
        assert.equal(placeThreat.params.target, TARGET_MAIN_SCHEME);
        assert.equal(placeThreat.params.paramsCalc.formula, CALC_DIFFERENT_ASPECTS);
        assert.equal(discardObligation.type, EFFECT_DISCARD_GAME);

        assert.deepEqual(
            hero.config.nemesis.map(({count, card}) =>
                [card.params.name, count]),
            [
                ['El Magus', 1],
                [universalChurchName, 1],
                ['Fanático de la Verdad', 2],
                ['Inquisición cósmica', 1],
            ]
        );
        const markedNemesisMinions = hero.config.nemesis
            .filter(({card}) =>
                card.type === CARD_TYPE_MINION && card.params.nemesis)
            .map(({card}) => card.params.name);
        assert.deepEqual(markedNemesisMinions, ['El Magus']);

        const magus = getNemesisEntry(hero, 'El Magus').card;
        assert.equal(magus.params.unique, true);
        assert.deepEqual(magus.params.traits, [TRAIT_ELITE, TRAIT_MYSTIC]);
        assert.equal(magus.params.attack, 2);
        assert.equal(magus.params.scheme, 2);
        assert.equal(magus.params.hitPoints, 5);
        assert.equal(magus.params.keywords[KEYWORD_QUICK_STRIKE], true);
        assert.equal(magus.params.keywords[KEYWORD_TOUGHNESS], true);
        assert.equal(magus.params.abilities[0].type, ABILITY_FORCED_RESPONSE);
        assert.equal(
            magus.params.abilities[0].params.trigger,
            TRIGGER_THIS_ACTIVATES
        );

        const church = getNemesisEntry(hero, universalChurchName).card;
        assert.equal(church.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.deepEqual(church.params.startingThreat, [2, true]);
        assert.equal(church.params.icons.acceleration, 1);
        assert.equal(church.params.boost, 0);
        assert.equal(
            church.params.abilities[0].type,
            ABILITY_FORCED_RESPONSE
        );
        assert.equal(
            church.params.abilities[0].params.trigger,
            TRIGGER_PLAYER_DECK_CYCLED
        );
        assert.equal(church.params.abilities[0].params.globalScope, true);
        const [exhaust, stun] =
            church.params.abilities[0].params.effect.params.effects;
        assert.equal(exhaust.type, EFFECT_EXHAUST);
        assert.equal(stun.type, EFFECT_STUN);
        assert.equal(
            church.params.boostAbility.params.effect.type,
            EFFECT_REVEAL_ENCOUNTER
        );

        const fanatic = getNemesisEntry(hero, 'Fanático de la Verdad').card;
        assert.equal(fanatic.params.boost, 0);
        assert.equal(fanatic.params.attack, 2);
        assert.equal(fanatic.params.scheme, 1);
        assert.equal(fanatic.params.hitPoints, 4);
        assert.equal(fanatic.params.nemesis, undefined);
        assert.equal(
            fanatic.params.abilities[0].params.validation.type,
            EFFECT_CANNOT_TARGET
        );
        assert.deepEqual(
            fanatic.params.abilities[0].params.validation.params.effectCategories,
            [EFFECT_CATEGORY_THREAT_REMOVAL]
        );
        assert.equal(
            fanatic.params.boostAbility.params.effect.type,
            EFFECT_ENGAGE
        );
        assert.equal(
            fanatic.params.boostAbility.params.effect.params.target,
            TARGET_YOU
        );

        const inquisition = getNemesisEntry(
            hero,
            'Inquisición cósmica'
        ).card;
        assert.equal(inquisition.params.keywords[KEYWORD_INCITE], 2);
        assert.equal(inquisition.params.boost, 2);
        assert.equal(
            inquisition.params.abilities[0].type,
            ABILITY_WHEN_REVEALED
        );
        assert.equal(
            inquisition.params.abilities[0].params.effect.type,
            EFFECT_DO_IF
        );
        assert.equal(
            inquisition.params.abilities[0].params.effect.params.effectNot.type,
            EFFECT_SEARCH_CARD_REVEAL
        );
    });

    test('the Obligation can flip to alter ego and remove itself by exhausting it', async () => {
        const {match, player, superhero} =
            await createFixture('adam-warlock-obligation-exhaust');
        const obligation = superhero.obligations[0];
        obligation.owner = player;
        await player.addToGameZone(obligation);

        const adoption = obligation.abilities[0];
        await adoption.resolveAbility({card: obligation, match, player});
        assert.equal(superhero.currentSide.isAlterEgo, true);

        const resolver = obligation.abilities.find(({effect}) =>
            effect?.effectType === EFFECT_CHOOSE_ABILITY);
        assert.ok(resolver);
        await resolver.effect.options[0].resolveAbility({
            card: obligation,
            match,
            player,
        });

        assert.equal(superhero.exhausted, true);
        assert.equal(player.gameZone.cards.includes(obligation), false);
        assert.ok(match.removedCards.includes(obligation));
    });

    test('the Obligation places threat per distinct aspect among the five discarded cards', async () => {
        const {
            cardsFactory,
            mainScheme,
            match,
            player,
            superhero,
        } = await createFixture('adam-warlock-obligation-discard');
        const obligation = superhero.obligations[0];
        obligation.owner = player;
        await player.addToGameZone(obligation);

        setPlayerDeck([
            createTestDeckCard(
                cardsFactory,
                player,
                'Agresión 1',
                CLASSIFICATION_AGGRESSION
            ),
            createTestDeckCard(
                cardsFactory,
                player,
                'Justicia 1',
                CLASSIFICATION_JUSTICE
            ),
            createTestDeckCard(
                cardsFactory,
                player,
                'Liderazgo 1',
                CLASSIFICATION_LEADERSHIP
            ),
            createTestDeckCard(
                cardsFactory,
                player,
                'Agresión 2',
                CLASSIFICATION_AGGRESSION
            ),
            createTestDeckCard(
                cardsFactory,
                player,
                'Justicia 2',
                CLASSIFICATION_JUSTICE
            ),
            createTestDeckCard(
                cardsFactory,
                player,
                'Protección',
                CLASSIFICATION_PROTECTION
            ),
        ], player);
        const initialThreat = mainScheme.currentSide.threat;
        const resolver = obligation.abilities.find(({effect}) =>
            effect?.effectType === EFFECT_CHOOSE_ABILITY);

        await resolver.effect.options[1].resolveAbility({
            card: obligation,
            match,
            player,
        });

        assert.equal(player.deck.discardPile.length, 5);
        assert.equal(player.deck.cards.length, 1);
        assert.equal(mainScheme.currentSide.threat - initialThreat, 3);
        assert.equal(player.gameZone.cards.includes(obligation), false);
    });

    test('El Magus discards the top five cards after its activation', async () => {
        const {
            cardsFactory,
            hero,
            match,
            player,
            scenario,
        } = await createFixture('adam-warlock-magus-activation');
        const magus = cardsFactory.createGameCardFromConfig(
            getNemesisEntry(hero, 'El Magus').card,
            {owner: scenario}
        );
        await putInScenario({card: magus, match, player, scenario});

        const cards = Array.from({length: 6}, (_, index) =>
            createTestDeckCard(
                cardsFactory,
                player,
                `Carta ${index + 1}`
            ));
        setPlayerDeck(cards, player);
        const activation = new EnemyActivationEffect({
            enemy: magus,
            match,
            player,
        });
        activation.resolved = true;
        const triggerParams = activation.getTriggersParams({match, player});
        assert.equal(magus.isInPlay, true);
        assert.equal(activation.canContinueActivation(), true);
        assert.ok(activation.getTriggersEnds(triggerParams)
            .includes(TRIGGER_THIS_ACTIVATES));
        const registeredTrigger = match.triggerCards[magus.id]
            .triggers[TRIGGER_THIS_ACTIVATES][PRIORITY_FORCED_RESPONSE][0];
        assert.equal(await registeredTrigger.canTrigger(triggerParams), true);
        assert.equal(
            match.isScenarioZoneAbilityAllowed(
                registeredTrigger.ability,
                triggerParams
            ),
            true
        );

        await activation.triggerEnds(triggerParams);
        assert.equal(registeredTrigger.triggered, true);

        assert.deepEqual(
            player.deck.discardPile.map(({name}) => name),
            cards.slice(0, 5).map(({name}) => name)
        );
        assert.deepEqual(
            player.deck.cards.map(({name}) => name),
            cards.slice(5).map(({name}) => name)
        );
    });

    test('the Church boost reveals it, and cycling any player deck exhausts and stuns that hero', async () => {
        const {
            cardsFactory,
            catalog,
            hero,
            match,
            player,
            scenario,
            superhero,
        } = await createFixture('adam-warlock-church-shuffle');
        const church = cardsFactory.createGameCardFromConfig(
            getNemesisEntry(hero, universalChurchName).card,
            {owner: scenario}
        );

        scenario.separatePlayAreas = true;
        await church.boostAbility.resolveAbility({
            card: church,
            match,
            player,
        });
        assert.ok(scenario.gameZone.sideSchemes.includes(church));

        const otherHero = catalog.heroes.find(({_id}) =>
            _id === 'captain-america');
        assert.ok(otherHero, 'Missing the Captain America catalog config.');
        const otherSuperhero = new MatchFactory(match).createSuperhero({
            ...otherHero.config,
            cards: [],
            nemesis: [],
            precon: [],
        });
        otherSuperhero.selectedSide = 1;
        const otherPlayer = match.createPlayer({
            name: 'Steve Rogers',
            superhero: otherSuperhero,
        });
        otherPlayer.initPlayer();
        const otherZone = scenario.createZone({id: 'scenario-zone-2'});
        otherZone.addPlayer(otherPlayer);

        const cards = Array.from({length: 4}, (_, index) =>
            createTestDeckCard(
                cardsFactory,
                otherPlayer,
                `Carta de mazo ${index + 1}`
            ));
        otherPlayer.deck.initDeck(cards);
        assert.equal(superhero.exhausted, false);
        assert.equal(superhero.stunned, 0);
        assert.equal(otherSuperhero.exhausted, false);
        assert.equal(otherSuperhero.stunned, 0);

        await new MoveToDeckEffect({
            cards: [],
            match,
            selectedTarget: otherPlayer.deck,
        }).runEffect({player: otherPlayer});

        assert.equal(superhero.exhausted, false);
        assert.equal(superhero.stunned, 0);
        assert.equal(otherSuperhero.exhausted, false);
        assert.equal(otherSuperhero.stunned, 0);

        otherPlayer.deck.discardPile.push(...otherPlayer.deck.cards.splice(0));
        await otherPlayer.deck.cycle();

        assert.equal(superhero.exhausted, false);
        assert.equal(superhero.stunned, 0);
        assert.equal(otherSuperhero.exhausted, true);
        assert.equal(otherSuperhero.stunned, 1);
    });

    test('Fanatic boost engages it and its restriction only blocks removing threat from the Church', async () => {
        const {
            cardsFactory,
            hero,
            mainScheme,
            match,
            player,
            scenario,
        } = await createFixture('adam-warlock-fanatic-restriction');
        const church = cardsFactory.createGameCardFromConfig(
            getNemesisEntry(hero, universalChurchName).card,
            {owner: scenario}
        );
        await putInScenario({card: church, match, player, scenario});

        const fanatic = cardsFactory.createGameCardFromConfig(
            getNemesisEntry(hero, 'Fanático de la Verdad').card,
            {owner: scenario}
        );
        await fanatic.boostAbility.resolveAbility({
            card: fanatic,
            match,
            player,
        });
        assert.equal(fanatic.isInPlay, true);
        assert.equal(fanatic.engaged, player);

        const validation = fanatic.abilities[0].validation;
        const removeThreat = {
            effectType: EFFECT_REMOVE_THREAT,
            effectCategories: [EFFECT_CATEGORY_THREAT_REMOVAL],
        };
        const moveThreat = {
            effectType: EFFECT_MOVE_THREAT,
            effectCategories: [EFFECT_CATEGORY_THREAT_REMOVAL],
        };
        assert.equal(validation.effectType, EFFECT_CANNOT_TARGET);
        assert.equal(validation.isInvalidTarget({
            effect: removeThreat,
            sourceTarget: church,
            targetCard: church,
        }), true);
        assert.equal(validation.isInvalidTarget({
            effect: removeThreat,
            sourceTarget: mainScheme.currentSide,
            targetCard: mainScheme.currentSide,
        }), false);
        assert.equal(validation.isInvalidTarget({
            effect: moveThreat,
            sourceTarget: church,
            targetCard: church,
        }), true);
        assert.equal(validation.isInvalidTarget({
            effect: moveThreat,
            sourceTarget: mainScheme.currentSide,
            targetCard: church,
        }), false);
    });

    test('Cosmic Inquisition incites, discards ten if the Church is in play, or searches and reveals it', async () => {
        {
            const {
                cardsFactory,
                hero,
                mainScheme,
                player,
                match,
                scenario,
            } = await createFixture('adam-warlock-inquisition-church-in-play');
            const church = cardsFactory.createGameCardFromConfig(
                getNemesisEntry(hero, universalChurchName).card,
                {owner: scenario}
            );
            await putInScenario({
                card: church,
                match,
                player,
                scenario,
            });

            const inquisition = createNemesisCard(
                {cardsFactory, hero, scenario},
                'Inquisición cósmica'
            );
            setPlayerDeck(Array.from({length: 11}, (_, index) =>
                createTestDeckCard(
                    cardsFactory,
                    player,
                    `Carta descartada ${index + 1}`
                )), player);
            const initialThreat = mainScheme.currentSide.threat;

            await new RevealEncounterEffect({
                selectedTarget: inquisition,
                match,
            }).runEffect({player});

            assert.equal(player.deck.discardPile.length, 10);
            assert.equal(player.deck.cards.length, 1);
            assert.equal(mainScheme.currentSide.threat - initialThreat, 2);
        }

        {
            const {
                cardsFactory,
                hero,
                mainScheme,
                match,
                player,
                scenario,
            } = await createFixture('adam-warlock-inquisition-search');
            const inquisition = createNemesisCard(
                {cardsFactory, hero, scenario},
                'Inquisición cósmica'
            );
            const initialThreat = mainScheme.currentSide.threat;

            await new RevealEncounterEffect({
                selectedTarget: inquisition,
                match,
            }).runEffect({player});

            assert.equal(player.deck.discardPile.length, 0);
            assert.equal(mainScheme.currentSide.threat - initialThreat, 2);
            assert.ok(scenario.gameZone.sideSchemes.some(card =>
                card.name === universalChurchName));
        }
    });
});
