import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_BOOST,
    CARD_TYPE_MINION,
    CARD_TYPE_OBLIGATION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_VILLAIN,
    EFFECT_CATEGORY_THREAT_REMOVAL,
    EFFECT_CHOOSE_ABILITY,
    EFFECT_CANNOT_TARGET,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF,
    EFFECT_ENGAGE,
    EFFECT_EXHAUST,
    EFFECT_FLIP,
    EFFECT_MAY,
    EFFECT_SEARCH_CARD_REVEAL,
    EFFECT_SEARCH_CARDS,
    EFFECT_SIMULTANEOUS,
    EFFECT_SURGE,
    EFFECT_TAKE_DAMAGE,
    PLACE_OUTSIDE_NEMESIS,
    TARGET_ALTEREGO,
    TARGET_INITIAL_PLAYER,
    TARGET_THIS,
    TARGET_YOU,
    TARGET_YOUR_SUPERHERO,
    TRAIT_SYMBIOTE,
    TRIGGER_INSTANT,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import standard from '../../../mc-data/seed/catalog/sets/standard.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';
import {ScenarioZone} from '../../src/model/match/scenario-zone.js';

const getVenom = async () => {
    const {heroes} = await loadCatalog();
    const venom = heroes.find(({_id}) => _id === 'venom');
    assert.ok(venom);

    return venom;
};

const createVenomGame = async ({
    initial = true,
    selectedSide = 1,
} = {}) => {
    const venom = await getVenom();
    const match = new Match({
        mc: {mcSocket: {send() {}}},
        name: 'venom-nemesis-test',
    });
    match.openDialog = async () => ({});
    match.openPublicDialog = async () => {};
    match.persist = async () => {};
    match.refresh = async () => {};

    const matchFactory = new MatchFactory(match);
    const scenarioDiscardPile = [];
    const scenario = {
        apart: [],
        deck: {
            discardPile: scenarioDiscardPile,
            async discard(card) {
                scenarioDiscardPile.push(card);
            },
            async refresh() {},
        },
        match,
    };
    scenario.gameZone = new ScenarioZone({
        id: 'venom-nemesis-test',
        owner: scenario,
    });
    scenario.gameZone.refresh = async () => {};
    scenario.villain = matchFactory.cardsFactory.createGameCardFromConfig({
        type: CARD_TYPE_VILLAIN,
        params: {
            name: 'Villano de prueba',
            set: 'test',
            stage: 1,
            attack: 1,
            scheme: 1,
            hitPoints: 10,
            boost: 1,
        },
    });
    scenario.villain.controller = scenario;
    scenario.gameZone.addVillain(scenario.villain);
    match.scenario = scenario;

    const superhero = matchFactory.createSuperhero({
        ...structuredClone(venom.config),
        cards: [],
        precon: [],
    });
    superhero.selectedSide = selectedSide;

    const player = match.createPlayer({
        initial,
        name: 'Flash Thompson',
        superhero,
    });
    player.initPlayer();
    player.refresh = async () => {};
    player.gameZone.refresh = async () => {};
    await superhero.initTriggers({match, player});

    return {
        match,
        matchFactory,
        player,
        scenarioDiscardPile,
        superhero,
        venom,
    };
};

const putObligationInPlay = async ({player, superhero}) => {
    const obligation = superhero.obligations.find(({name}) =>
        name === 'Luchar por el control');
    assert.ok(obligation);
    obligation.owner = player;
    await player.addToGameZone(obligation);

    return obligation;
};

const getObligationResolver = obligation => {
    const resolver = obligation.abilities.find(({effect}) =>
        effect?.effectType === EFFECT_CHOOSE_ABILITY);
    assert.ok(resolver);

    return resolver;
};

describe('Veneno nemesis set', () => {
    test('defines Luchar por el control and four nemesis Symbiote minions', async () => {
        const venom = await getVenom();
        const {obligation, nemesis} = venom.config;
        const obligationCard = obligation.card;
        const sideScheme = nemesis.find(({card}) =>
            card.params.name === 'Frenesí Klyntar');
        const minion = nemesis.find(({card}) =>
            card.params.name === 'Simbionte rabioso');

        assert.equal(obligation.count, 1);
        assert.equal(obligationCard.type, CARD_TYPE_OBLIGATION);
        assert.equal(obligationCard.params.boost, 2);
        assert.equal(obligationCard.params.giveToOwner, true);
        assert.equal(obligationCard.params.triggerInstant, true);
        assert.equal(
            obligationCard.params.abilities[0].params.trigger,
            TRIGGER_INSTANT,
        );
        assert.equal(
            obligationCard.params.abilities[0].params.effect.type,
            EFFECT_MAY,
        );
        assert.equal(
            obligationCard.params.abilities[0].params.effect.params.effect.type,
            EFFECT_FLIP,
        );

        assert.equal(sideScheme.count, 1);
        assert.equal(sideScheme.card.type, CARD_TYPE_SIDE_SCHEME_SCENARIO);
        assert.deepEqual(sideScheme.card.params.startingThreat, [2, true]);
        assert.equal(sideScheme.card.params.boost, 3);
        assert.deepEqual(sideScheme.card.params.icons, {hazard: 1});
        const validation =
            sideScheme.card.params.abilities[0].params.validation;
        assert.equal(validation.type, EFFECT_CANNOT_TARGET);
        assert.deepEqual(validation.params.effectCategories, [
            EFFECT_CATEGORY_THREAT_REMOVAL,
        ]);
        assert.equal(minion.count, 4);
        assert.equal(minion.card.type, CARD_TYPE_MINION);
        assert.equal(minion.card.params.nemesis, true);
        assert.deepEqual(minion.card.params.traits, [TRAIT_SYMBIOTE]);
        assert.deepEqual(minion.card.params.keywords, {
            guard: true,
            patrol: true,
        });
        assert.equal(minion.card.params.boost, 2);

        const {superhero} = await createVenomGame();
        const runtimeSideScheme = superhero.nemesis.find(({name}) =>
            name === 'Frenesí Klyntar');
        assert.equal(runtimeSideScheme.hazardIcons, 1);
    });

    test('may flip Flash Thompson to alter ego', async () => {
        const {match, player, superhero} = await createVenomGame({
            selectedSide: 1,
        });
        const obligation = await putObligationInPlay({player, superhero});
        const adoption = obligation.abilities.find(({name}) =>
            name === 'Adoptar la identidad de alter ego');

        assert.ok(adoption);
        assert.equal(adoption.trigger, TRIGGER_INSTANT);
        assert.equal(adoption.effect.effectType, EFFECT_MAY);
        assert.equal(
            adoption.effect.effect.effectType,
            EFFECT_FLIP,
        );
        await adoption.resolveAbility({card: obligation, match, player});

        assert.equal(superhero.currentSide.isAlterEgo, true);
    });

    test('does not offer the alter-ego cost while Flash Thompson is Venom', async () => {
        const {match, player, superhero} = await createVenomGame({
            selectedSide: 1,
        });
        const obligation = await putObligationInPlay({player, superhero});
        const chooseAbility = getObligationResolver(obligation).effect;
        const [exhaustOption, otherOption] = chooseAbility.options;
        const validOptions = await chooseAbility.getValidOptions(
            {card: obligation, match, player},
            true,
        );

        assert.equal(superhero.isHero, true);
        assert.equal(validOptions.includes(exhaustOption), false);
        assert.equal(validOptions.includes(otherOption), true);
    });

    test('exhausts Flash Thompson, deals 2 damage, and discards the Obligation', async () => {
        const {
            match,
            player,
            scenarioDiscardPile,
            superhero,
        } = await createVenomGame({
            selectedSide: 0,
        });
        const obligation = await putObligationInPlay({player, superhero});
        const [exhaustOption] =
            getObligationResolver(obligation).effect.options;

        const cost = exhaustOption.arrow.cost;
        assert.equal(cost.effectType, EFFECT_SIMULTANEOUS);
        assert.equal(cost.effects[0].effectType, EFFECT_EXHAUST);
        assert.equal(cost.effects[0].target, TARGET_ALTEREGO);
        assert.equal(cost.effects[1].effectType, EFFECT_TAKE_DAMAGE);
        assert.equal(cost.effects[1].target, TARGET_YOUR_SUPERHERO);
        assert.equal(cost.effects[1].damage, 2);
        assert.equal(exhaustOption.effect.effectType, EFFECT_DISCARD_GAME);
        assert.equal(exhaustOption.effect.target, TARGET_THIS);

        await exhaustOption.resolveAbility({card: obligation, match, player});

        assert.equal(superhero.exhausted, true);
        assert.equal(superhero.damage, 2);
        assert.equal(player.gameZone.cards.includes(obligation), false);
        assert.ok(scenarioDiscardPile.includes(obligation));
    });

    test('puts one set-aside Symbiote against the initial player or gains Surge if unavailable', async () => {
        const {
            match,
            matchFactory,
            player,
            scenarioDiscardPile,
            superhero,
            venom,
        } = await createVenomGame({
            initial: false,
            selectedSide: 0,
        });
        const initialSuperhero = matchFactory.createSuperhero({
            ...structuredClone(venom.config),
            cards: [],
            obligation: undefined,
            precon: [],
            nemesis: [],
        });
        initialSuperhero.selectedSide = 1;
        const initialPlayer = match.createPlayer({
            initial: true,
            name: 'Jugador inicial',
            superhero: initialSuperhero,
        });
        initialPlayer.initPlayer();
        await initialSuperhero.initTriggers({match, player: initialPlayer});

        const obligation = await putObligationInPlay({player, superhero});
        const [, putMinionOption] =
            getObligationResolver(obligation).effect.options;
        const minion = superhero.nemesis.find(({name}) =>
            name === 'Simbionte rabioso');
        const [searchMinion, surgeIfUnavailable, engageMinion, discardObligation] =
            putMinionOption.effect.effects;
        const reveal = {surge: false};

        assert.equal(searchMinion.effectType, EFFECT_SEARCH_CARDS);
        assert.deepEqual(searchMinion.locations, [PLACE_OUTSIDE_NEMESIS]);
        assert.equal(searchMinion.firstMatch, true);
        assert.equal(surgeIfUnavailable.effectType, EFFECT_DO_IF);
        assert.equal(surgeIfUnavailable.effect.effectType, EFFECT_SURGE);
        assert.equal(engageMinion.effectType, EFFECT_ENGAGE);
        assert.equal(engageMinion.target, TARGET_INITIAL_PLAYER);
        assert.equal(discardObligation.effectType, EFFECT_DISCARD_GAME);
        assert.equal(discardObligation.target, TARGET_THIS);

        await putMinionOption.resolveAbility({
            card: obligation,
            match,
            player,
            reveal,
        });

        assert.equal(reveal.surge, false);
        assert.ok(initialPlayer.minions.includes(minion));
        assert.equal(minion.engaged, initialPlayer);
        assert.equal(superhero.nemesis.includes(minion), false);
        assert.equal(player.gameZone.cards.includes(obligation), false);

        const secondObligation =
            matchFactory.cardsFactory.createGameCardFromConfig(
                structuredClone(venom.config.obligation.card),
                {owner: player},
            );
        await player.addToGameZone(secondObligation);
        superhero.nemesis = superhero.nemesis.filter(({name}) =>
            name !== 'Simbionte rabioso');
        const [, fallbackOption] =
            getObligationResolver(secondObligation).effect.options;
        const fallbackReveal = {surge: false};

        await fallbackOption.resolveAbility({
            card: secondObligation,
            match,
            player,
            reveal: fallbackReveal,
        });

        assert.equal(fallbackReveal.surge, true);
        assert.equal(player.gameZone.cards.includes(secondObligation), false);
        assert.ok(scenarioDiscardPile.includes(secondObligation));
    });

    test('Simbionte rabioso enters play from its boost ability', async () => {
        const {match, player, superhero} = await createVenomGame();
        const minion = superhero.nemesis.find(({name}) =>
            name === 'Simbionte rabioso');

        assert.equal(minion.boostAbility.abilityType, ABILITY_BOOST);
        assert.equal(minion.boostAbility.effect.effectType, EFFECT_ENGAGE);
        assert.equal(minion.boostAbility.effect.target, TARGET_YOU);
        await minion.boostAbility.resolveAbility({
            card: minion,
            match,
            player,
        });

        assert.ok(player.minions.includes(minion));
        assert.equal(minion.engaged, player);
    });

    test('Shadow of the Past puts all four marked Simbionte rabioso copies into play', async () => {
        const {match, matchFactory, player, superhero} =
            await createVenomGame();
        const shadowConfig = standard.config.cards.find(({card}) =>
            card.params.name === 'Una sombra del pasado').card;
        const shadow = matchFactory.cardsFactory.createGameCardFromConfig(
            structuredClone(shadowConfig),
        );
        const revealMinions = shadow.abilities[0].effect.effects.find(
            ({effectType, condition}) =>
                effectType === EFFECT_SEARCH_CARD_REVEAL &&
                condition?.isMinion,
        );

        assert.ok(revealMinions);
        assert.equal(revealMinions.revealAll, true);
        await revealMinions.runEffect({card: shadow, match, player});

        const engagedNemesisMinions = player.minions.filter(({name, isNemesis}) =>
            name === 'Simbionte rabioso' && isNemesis);
        assert.equal(engagedNemesisMinions.length, 4);
        assert.ok(engagedNemesisMinions.every(({engaged}) => engaged === player));
        assert.equal(
            superhero.nemesis.filter(({name}) =>
                name === 'Simbionte rabioso').length,
            0,
        );
    });

    test('Frenesí Klyntar blocks removing threat from itself, but permits threat moved onto it', async () => {
        const {match, player, superhero} = await createVenomGame();
        const scheme = superhero.nemesis.find(({name}) =>
            name === 'Frenesí Klyntar');
        const minion = superhero.nemesis.find(({name}) =>
            name === 'Simbionte rabioso');
        const validation = scheme.abilities[0].validation;
        const removal = {
            effectCategories: [EFFECT_CATEGORY_THREAT_REMOVAL],
            sourceTarget: scheme,
        };

        assert.equal(validation.effectType, EFFECT_CANNOT_TARGET);
        assert.equal(validation.isInvalidTarget({
            effect: removal,
            match,
            sourceTarget: scheme,
            targetCard: scheme,
        }), false);

        superhero.nemesis = superhero.nemesis.filter(card => card !== minion);
        minion.controller = player;
        player.engage(minion);
        assert.ok(match.inPlayCards.includes(minion));
        assert.equal(validation.isInvalidTarget({
            effect: removal,
            match,
            sourceTarget: scheme,
            targetCard: scheme,
        }), true);

        const moveOntoScheme = {
            ...removal,
            sourceTarget: {name: 'Otro plan secundario'},
        };
        assert.equal(validation.isInvalidTarget({
            effect: moveOntoScheme,
            match,
            sourceTarget: moveOntoScheme.sourceTarget,
            targetCard: scheme,
        }), false);

        const otherScheme = {name: 'Otro plan secundario'};
        const removeThreatFromOtherScheme = {
            ...removal,
            sourceTarget: otherScheme,
        };
        assert.equal(validation.isInvalidTarget({
            effect: removeThreatFromOtherScheme,
            match,
            sourceTarget: otherScheme,
            targetCard: otherScheme,
        }), false);
    });
});
