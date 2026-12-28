import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_ACTION,
    ABILITY_ALTEREGO_ACTION,
    CLASSIFICATION_BASIC,
    CARD_TYPE_TREACHERY,
    CALC_DIFFERENT_ASPECTS,
    CLASSIFICATION_AGGRESSION,
    CLASSIFICATION_JUSTICE,
    CLASSIFICATION_LEADERSHIP,
    CLASSIFICATION_PROTECTION,
    DECK_POSITION_TOP,
    DIALOG_DISCARD_HAND,
    DIALOG_LIST,
    DIALOG_SELECT_CARD,
    DIALOG_USE_CARD,
    EFFECT_CANCEL_ENCOUNTER,
    PRIORITY_INTERRUPT,
    PRIORITY_FORCED_INTERRUPT,
    PRIORITY_RESPONSE,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    TARGET_YOUR_SUPERHERO,
    DIALOG_REVEAL_CARDS,
    DIALOG_SELECT_NUMBER,
    PHASE_VILLAIN,
    TRIGGER_ENEMY_ATTACKS,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
    TRIGGER_TREACHERY_REVEAL,
    TRIGGER_YOUR_DECK_EMPTY,
} from 'mc-shared';
import {REFRESH_EVENTS} from 'mc-endpoints';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {Engine} from '../../src/engine/engine.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {CancelEncounterEffect} from '../../src/effects/cancel-encounter-effect.js';
import {CANCEL_ENCOUNTER_REVEAL} from '../../src/effects/cancel-encounter-constants.js';
import {DiscardFromDeckEffect} from '../../src/effects/discard-from-deck-effect.js';
import {MoveToDeckEffect} from '../../src/effects/move-to-deck-effect.js';
import {PlayRoundEffect} from '../../src/effects/play-round-effect.js';
import {PlayCardEffect} from '../../src/effects/play-card-effect.js';
import {FlipEffect} from '../../src/effects/flip-effect.js';
import {TakeDamageEffect} from '../../src/effects/take-damage-effect.js';
import {Match} from '../../src/model/match/match.js';
import {Deck} from '../../src/model/match/deck.js';
import {ResolveBoostEffect} from '../../src/effects/resolve-boost-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';

const createFixture = async name => {
    const catalog = await loadCatalog();
    const hero = catalog.heroes.find(({_id}) => _id === 'adam-warlock');
    const match = new Match({
        mc: {mcSocket: {send() {}}},
        name,
    });
    const superhero = new MatchFactory(match).createSuperhero({
        ...hero.config,
        cards: [],
        precon: [],
        nemesis: [],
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

    return {
        catalog,
        hero,
        match,
        player,
        superhero,
        cardsFactory: new CardsFactory({match}),
    };
};

const createScenarioFixture = async ({catalog, match, player}) => {
    const scenarioConfig = catalog.scenarios.find(({_id}) =>
        _id === 'risky-business')?.config;
    assert.ok(scenarioConfig, 'Missing the Risky Business scenario config.');

    const scenario = await new MatchFactory(match).createScenario({
        ...scenarioConfig,
        cards: [],
        defaultSets: [],
        setAsideCards: [],
        sets: [],
    });
    const scenarioCards = [
        ...scenario.villains,
        ...scenario.expertVillains,
        ...scenario.mainSchemes,
    ];
    scenarioCards.forEach(card => {
        card.owner = scenario;
        card.sides.forEach(side => {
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

    return scenario;
};

const createPlayerCard = (catalog, cardsFactory, id, owner) => {
    const cardConfig = catalog.aspects.find(({_id}) => _id === id);
    assert.ok(cardConfig, `Missing shared card config: ${id}`);

    return cardsFactory.createGameCardFromConfig(
        cardConfig.card,
        {owner},
    );
};

const moveCardToEncounterDeck = async ({
    card,
    match,
    player,
    scenario,
}) => {
    const effect = new MoveToDeckEffect({
        cards: [card],
        match,
        position: DECK_POSITION_TOP,
        selectedTarget: scenario.deck,
    });
    await effect.runEffect({match, player});
};

const getFixedCard = (hero, name) => {
    const entry = hero.config.cards.find(({card}) =>
        card.params.name === name);
    assert.ok(entry, `Missing Adam Warlock card: ${name}`);

    return entry.card;
};

const addInPlayCard = async (cardsFactory, player, match, config) => {
    const card = cardsFactory.createGameCardFromConfig(config, {owner: player});
    card.controller = player;
    player.gameZone.addToGameZone(card);
    await card.initTriggers({match, player});

    return card;
};

describe('Adam Warlock hero', () => {
    test('defines both identities, fixed cards, precon references, and deck rules', async () => {
        const {catalog, hero} = await createFixture('adam-warlock-catalog');
        const preconIds = hero.config.precon.flatMap(({cardRefs}) =>
            cardRefs.map(({id}) => id)).sort();
        const sharedCardIds = new Set(catalog.aspects.map(({_id}) => _id));

        assert.deepEqual(hero.config.sides.map(({params}) => [
            params.name,
            params.handSize,
            params.hitPoints,
        ]), [
            ['Adam Warlock', 6, 11],
            ['Adam Warlock', 5, 11],
        ]);
        assert.equal(hero.config.sides[0].params.recovery, 3);
        assert.equal(hero.config.sides[1].params.thwart, 1);
        assert.equal(hero.config.sides[1].params.attack, 1);
        assert.equal(hero.config.sides[1].params.defense, 2);
        assert.deepEqual(hero.config.deckBuildingRules, {
            aspectCount: 4,
            equalAspectCardCounts: true,
            maxCopiesPerTitle: 1,
        });
        assert.deepEqual(
            hero.config.cards.map(({card, count}) =>
                [card.params.name, count]).sort(([a], [b]) =>
                a.localeCompare(b)),
            [
                ['Pip el Troll', 1],
                ['Mundo del alma', 1],
                ['Vara kármica', 1],
                ['Capa de Warlock', 1],
                ['Salvaguardia cósmica', 2],
                ['Sentidos místicos', 2],
                ['Rayo kármico', 3],
                ['Conciencia cósmica', 2],
                ['Magia cuántica', 2],
            ].sort(([a], [b]) => a.localeCompare(b)),
        );
        assert.equal(getFixedCard(hero, 'Mundo del alma').params.unique, true);
        assert.equal(getFixedCard(hero, 'Vara kármica').params.unique, true);
        assert.equal(getFixedCard(hero, 'Capa de Warlock').params.unique, true);
        const safeguardCancel =
            getFixedCard(hero, 'Salvaguardia cósmica')
                .params.abilities[0].params.effect.params.effects[0];
        assert.equal(safeguardCancel.type, EFFECT_CANCEL_ENCOUNTER);
        assert.equal(safeguardCancel.params.type, CARD_TYPE_TREACHERY);
        assert.equal(safeguardCancel.params.full, false);
        assert.deepEqual(preconIds, [
            'aggression-ataque-magico',
            'aggression-audacia',
            'aggression-el-intermediador',
            'aggression-entrenamiento-de-combate',
            'aggression-gancho',
            'aggression-marvel-boy',
            'basic-martinex',
            'justice-determinacion',
            'justice-for-justice',
            'justice-intuicion-heroica',
            'justice-quasar',
            'justice-tribunal-viviente',
            'justice-zona-de-silencio',
            'leadership-eternidad',
            'leadership-hacer-la-llamada',
            'leadership-hechizo-de-convocacion',
            'leadership-innovacion',
            'leadership-inspiracion',
            'leadership-mayor-victoria',
            'protection-chaleco-blindado',
            'protection-charlie-27',
            'protection-contragolpe',
            'protection-el-jardinero',
            'protection-hechizo-de-escudo',
            'protection-preservacion',
        ]);
        assert.ok(preconIds.every(id => sharedCardIds.has(id)));
        const aspectGroups = hero.config.precon.filter(group => group.aspect);
        assert.equal(aspectGroups.length, 4);
        aspectGroups.forEach(group => {
            assert.equal(
                group.cardRefs.reduce((count, {count: copies}) =>
                    count + copies, 0),
                6
            );
        });
        const basicGroup = hero.config.precon.find(group =>
            group.classification === CLASSIFICATION_BASIC);
        assert.deepEqual(basicGroup.cardRefs, [
            {id: 'basic-martinex', count: 1},
        ]);
        assert.equal(
            hero.config.cards.reduce((count, {count: copies}) =>
                count + copies, 0) +
                hero.config.precon.reduce((count, group) =>
                    count + group.cardRefs.reduce((groupCount, {count: copies}) =>
                        groupCount + copies, 0), 0),
            40
        );
    });

    test('creates runnable abilities for identity, fixed, and precon cards', async () => {
        const {catalog, hero, player, superhero, cardsFactory} =
            await createFixture('adam-warlock-ability-instances');
        const fixedCards = hero.config.cards.map(({card}) =>
            cardsFactory.createGameCardFromConfig(card, {owner: player}));
        const preconCards = hero.config.precon.flatMap(({cardRefs}) =>
            cardRefs.map(({id}) => {
                const config = catalog.aspects.find(({_id}) => _id === id);
                assert.ok(config, `Missing precon card: ${id}`);

                return cardsFactory.createGameCardFromConfig(
                    config.card,
                    {owner: player},
                );
            }));
        const abilities = [
            ...superhero.sides.flatMap(side => side.abilities),
            ...fixedCards.flatMap(card => card.abilities),
            ...preconCards.flatMap(card => card.abilities),
        ];

        assert.ok(abilities.length > 0);
        for (const ability of abilities) {
            const effect = ability.effect ?? ability.arrow?.cost;
            assert.ok(effect, `Missing effect for ${ability.card.name}`);
            assert.equal(
                typeof effect.canRun,
                'function',
                `${ability.card.name} has no runnable effect`,
            );
        }
    });

    test('Hechizo de escudo requires enough deck cards to prevent the incoming damage', async () => {
        const {catalog, match, player, superhero, cardsFactory} =
            await createFixture('adam-warlock-shield-spell-cost');
        const shieldSpell = createPlayerCard(
            catalog,
            cardsFactory,
            'protection-hechizo-de-escudo',
            player,
        );
        player.hand.addCard(shieldSpell);
        await shieldSpell.initTriggers({match, player});

        const [trigger] = shieldSpell.triggers[
            TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE
        ][PRIORITY_INTERRUPT];
        const deckCards = Array.from({length: 4}, () =>
            createPlayerCard(
                catalog,
                cardsFactory,
                'basic-genius',
                player,
            ));
        player.deck.addToDeck(deckCards.slice(0, 2));
        match.openDialog = async () => ({});

        const incomingDamage = new TakeDamageEffect({
            damage: 3,
            isAttack: true,
            match,
            selectedTarget: superhero.currentSide,
        });
        const damageParams = incomingDamage.getTriggersParams({
            match,
            player,
        });

        assert.ok(trigger);
        assert.equal(await trigger.canTrigger(damageParams), false);
        assert.equal(player.deck.cards.length, 2);
        assert.equal(player.deck.discardPile.length, 0);
        assert.ok(player.hand.cards.includes(shieldSpell));
        assert.equal(incomingDamage.preventDamage, 0);

        player.deck.addToDeck(deckCards.slice(2));
        assert.equal(await trigger.canTrigger(damageParams), true);
        await trigger.runTrigger(damageParams);

        assert.equal(player.deck.cards.length, 1);
        assert.equal(
            player.deck.discardPile.filter(card => deckCards.includes(card))
                .length,
            3,
        );
        assert.ok(player.deck.discardPile.includes(shieldSpell));
        assert.equal(incomingDamage.preventDamage, 3);
        assert.equal(incomingDamage.takenDamage, 0);
    });

    test('Quantum Magic moves the selected card from discard to hand', async () => {
        const {catalog, hero, match, player, cardsFactory} =
            await createFixture('adam-warlock-quantum-magic');
        const discardedCard = cardsFactory.createGameCardFromConfig(
            catalog.aspects.find(({_id}) =>
                _id === 'aggression-gancho').card,
            {owner: player},
        );
        const otherDiscardedCard = cardsFactory.createGameCardFromConfig(
            catalog.aspects.find(({_id}) =>
                _id === 'protection-contragolpe').card,
            {owner: player},
        );
        const deckCard = cardsFactory.createGameCardFromConfig(
            catalog.aspects.find(({_id}) => _id === 'basic-genius').card,
            {owner: player},
        );
        player.deck.addToDeck([deckCard]);
        await player.deck.discard([discardedCard, otherDiscardedCard]);

        const quantumMagic = cardsFactory.createGameCardFromConfig(
            getFixedCard(hero, 'Magia cuántica'),
            {owner: player},
        );
        const enemy = {
            damage: 0,
            isCharacter: true,
            isEnemy: true,
            isInPlay: true,
            canBeAttacked() {
                return true;
            },
            async getLife() {
                return 20 - this.damage;
            },
            placeDamage(damage) {
                this.damage += damage;
            },
            removeTough() {},
            async refresh() {},
        };
        const scheme = {
            isInPlay: true,
            isMainScheme: true,
            isScheme: true,
            threat: 5,
            canRemoveThreat() {
                return this.threat > 0;
            },
            removeThreat(threat) {
                this.threat = Math.max(0, this.threat - threat);
            },
            async refresh() {},
        };
        match.scenario = {
            villain: enemy,
            mainScheme: scheme,
            schemes: [scheme],
        };

        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            assert.equal(dialog.dialogType, DIALOG_SELECT_CARD);
            assert.ok(dialog.data.cards.some(({id}) =>
                id === discardedCard.id));

            return {selected: [{id: discardedCard.id}]};
        };

        const ability = quantumMagic.abilities[0];
        assert.ok(ability);
        await ability.resolveAbility({match, player});

        assert.ok(player.hand.cards.includes(discardedCard));
        assert.ok(!player.deck.discardPile.includes(discardedCard));
        assert.ok(player.deck.discardPile.includes(otherDiscardedCard));
        assert.equal(dialogs.length, 1);
    });

    test('Pip interrupts player attacks only while in hand when paid', async () => {
        const {catalog, hero, match, player, cardsFactory} =
            await createFixture('adam-warlock-pip');
        const pip = cardsFactory.createGameCardFromConfig(
            getFixedCard(hero, 'Pip el Troll'),
            {owner: player},
        );
        pip.controller = player;
        player.hand.addCard(pip);
        const ability = pip.abilities.find(({workInHand}) => workInHand);
        const abilityConfig = getFixedCard(hero, 'Pip el Troll')
            .params.abilities[0].params;
        const attackedPlayer = {isPlayer: true, id: 'attacked-player'};
        const attackEffect = {selectedTarget: attackedPlayer};
        const attackCard = {id: 'attacking-enemy', isCard: true};
        const energyCard = cardsFactory.createGameCardFromConfig(
            catalog.aspects.find(({_id}) => _id === 'basic-energy').card,
            {owner: player},
        );
        const mentalCard = cardsFactory.createGameCardFromConfig(
            catalog.aspects.find(({_id}) => _id === 'basic-genius').card,
            {owner: player},
        );
        const attackParams = {
            player: attackedPlayer,
            card: attackCard,
            effect: attackEffect,
            triggeredEffect: attackEffect,
        };

        assert.ok(ability);
        assert.equal(ability.trigger, TRIGGER_ENEMY_ATTACKS);
        assert.equal(ability.workInHand, true);
        assert.equal(pip.isInHand, true);
        assert.equal(abilityConfig.trigger, TRIGGER_ENEMY_ATTACKS);
        assert.equal(abilityConfig.workInHand, true);
        assert.deepEqual(abilityConfig.while, {
            'ability.card.isInHand': true,
        });
        assert.deepEqual(abilityConfig.arrow.params.resources, [
            RESOURCE_ENERGY,
            RESOURCE_MENTAL,
        ]);
        assert.equal(ability.effect.getCard({
            ability: {card: attackCard},
            card: attackCard,
        }), pip);
        assert.equal(await ability.canTrigger(attackParams), false);
        player.hand.addCard(energyCard);
        assert.equal(await ability.canTrigger(attackParams), false);
        player.hand.addCard(mentalCard);
        assert.equal(await ability.canTrigger(attackParams), true);
        assert.equal(await ability.canTrigger({
            player: attackedPlayer,
            triggeredEffect: {selectedTarget: {isPlayer: false}},
        }), false);
        assert.equal(ability.effect.getController({
            match,
            player,
            triggeredEffect: {selectedTarget: attackedPlayer},
        }), attackedPlayer);

        player.hand.discardHand(pip, {preserveTriggers: true});
        player.gameZone.addToGameZone(pip);
        await pip.initTriggers({match, player});

        assert.ok(player.gameZone.cards.includes(pip));
        assert.equal(pip.isInHand, false);
        assert.equal(await ability.canTrigger(attackParams), false);
    });

    test('a basic discard still resolves Combat Magic and triggers its responses', async () => {
        const {
            catalog,
            hero,
            match,
            player,
            superhero,
            cardsFactory,
        } = await createFixture('adam-warlock-combat-magic-basic-discard');
        const basicResource = catalog.aspects.find(({_id}) =>
            _id === 'basic-genius').card;
        const discardedCard = cardsFactory.createGameCardFromConfig(
            basicResource,
            {owner: player},
        );
        const drawnCard = cardsFactory.createGameCardFromConfig(
            basicResource,
            {owner: player},
        );
        const remainingCard = cardsFactory.createGameCardFromConfig(
            basicResource,
            {owner: player},
        );
        player.hand.addCard(discardedCard);
        player.deck.addToDeck([drawnCard, remainingCard]);

        const cloak = await addInPlayCard(
            cardsFactory,
            player,
            match,
            getFixedCard(hero, 'Capa de Warlock'),
        );
        await addInPlayCard(
            cardsFactory,
            player,
            match,
            getFixedCard(hero, 'Sentidos místicos'),
        );
        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            if (dialog.dialogType === DIALOG_DISCARD_HAND) {
                return {selected: [{id: discardedCard.id}]};
            }
            if (dialog.dialogType === DIALOG_USE_CARD) {
                return {selected: {id: dialog.data.cards[0].id}};
            }
            if (dialog.dialogType === DIALOG_LIST) {
                return {selected: {id: dialog.data.options[0].id}};
            }

            throw new Error(`Unexpected dialog: ${dialog.dialogType}`);
        };

        const combatMagic = superhero.sides[1].abilities.find(({name}) =>
            name === 'Magia de combate');
        assert.ok(combatMagic);
        superhero.exhaust();
        await combatMagic.resolveAbility({match, player});

        assert.equal(combatMagic.resolved, true);
        assert.ok(player.deck.discardPile.includes(discardedCard));
        assert.ok(player.hand.cards.includes(drawnCard));
        assert.equal(superhero.exhausted, false);
        assert.equal(cloak.exhausted, true);
        assert.ok(dialogs.some(({dialogType}) =>
            dialogType === DIALOG_DISCARD_HAND));
    });

    test('Combat Magic resolves the matching effect for every discarded aspect', async t => {
        const aspectCards = [
            {
                classification: CLASSIFICATION_AGGRESSION,
                id: 'aggression-gancho',
            },
            {
                classification: CLASSIFICATION_JUSTICE,
                id: 'justice-intuicion-heroica',
            },
            {
                classification: CLASSIFICATION_LEADERSHIP,
                id: 'leadership-inspiracion',
            },
            {
                classification: CLASSIFICATION_PROTECTION,
                id: 'protection-contragolpe',
            },
        ];

        for (const {classification, id} of aspectCards) {
            await t.test(classification, async () => {
                const {
                    catalog,
                    hero,
                    match,
                    player,
                    superhero,
                    cardsFactory,
                } = await createFixture(
                    `adam-warlock-combat-magic-${classification}`,
                );
                const refreshEvents = [];
                match.mc.mcSocket.send = (...args) => refreshEvents.push(args);
                const aspectCard = catalog.aspects.find(({_id}) => _id === id);
                assert.ok(aspectCard, `Missing test card: ${id}`);
                const discardedCard = cardsFactory.createGameCardFromConfig(
                    aspectCard.card,
                    {owner: player},
                );
                assert.equal(
                    discardedCard.card.classification,
                    classification,
                );
                player.hand.addCard(discardedCard);
                const deckCardConfig = catalog.aspects.find(({_id}) =>
                    _id === 'basic-genius').card;
                const deckCard = cardsFactory.createGameCardFromConfig(
                    deckCardConfig,
                    {owner: player},
                );
                player.deck.addToDeck([deckCard]);

                const enemy = {
                    damage: 0,
                    isCharacter: true,
                    isEnemy: true,
                    isInPlay: true,
                    canBeAttacked() {
                        return true;
                    },
                    async getLife() {
                        return 20 - this.damage;
                    },
                    placeDamage(damage) {
                        this.damage += damage;
                    },
                    removeTough() {},
                    async refresh() {},
                };
                const scheme = {
                    isInPlay: true,
                    isMainScheme: true,
                    isScheme: true,
                    threat: 5,
                    canRemoveThreat() {
                        return this.threat > 0;
                    },
                    removeThreat(threat) {
                        this.threat = Math.max(0, this.threat - threat);
                    },
                    async refresh() {},
                };
                match.scenario = {
                    villain: enemy,
                    mainScheme: scheme,
                    schemes: [scheme],
                };

                let ally;
                if (classification === CLASSIFICATION_PROTECTION) {
                    ally = await addInPlayCard(
                        cardsFactory,
                        player,
                        match,
                        getFixedCard(hero, 'Pip el Troll'),
                    );
                    await ally.placeDamage(1);
                }

                match.openDialog = async dialog => {
                    if (dialog.dialogType === DIALOG_DISCARD_HAND) {
                        return {selected: [{id: discardedCard.id}]};
                    }
                    if (dialog.dialogType === DIALOG_LIST) {
                        return {
                            selected: {id: dialog.data.options[0].id},
                        };
                    }

                    throw new Error(`Unexpected dialog: ${dialog.dialogType}`);
                };

                const combatMagic = superhero.sides[1].abilities.find(
                    ({name}) => name === 'Magia de combate',
                );
                assert.ok(combatMagic);
                await combatMagic.resolveAbility({match, player});

                assert.equal(combatMagic.resolved, true);
                assert.ok(player.deck.discardPile.includes(discardedCard));
                if (classification === CLASSIFICATION_AGGRESSION) {
                    assert.equal(enemy.damage, 2);
                } else if (classification === CLASSIFICATION_JUSTICE) {
                    assert.equal(scheme.threat, 3);
                } else if (classification === CLASSIFICATION_LEADERSHIP) {
                    const heroSide = superhero.currentSide;
                    assert.equal(
                        await heroSide.getThwartValue({match, player}),
                        2,
                    );
                    assert.equal(
                        await heroSide.getAttackValue({match, player}),
                        2,
                    );
                    assert.equal(
                        await superhero.getDefenseValue({match, player}),
                        3,
                    );
                    const heroRefresh = refreshEvents.filter(([
                        _matchName,
                        event,
                        card,
                    ]) =>
                        event === REFRESH_EVENTS.card &&
                        card.parentId === superhero.id
                    ).at(-1)?.[2];
                    assert.equal(heroRefresh?.defense, 3);

                    const [lasting] = match.lasting;
                    assert.ok(lasting);
                    assert.equal(lasting.cleanups.length, 3);

                    const canFlip = player.canFlip;
                    const previousRound = Engine.currentRound;
                    player.canFlip = async () => true;
                    const flip = sideIndex => new FlipEffect({
                        match,
                        selectedTarget: superhero,
                        sideIndex,
                        target: TARGET_YOUR_SUPERHERO,
                    }).runEffect({match, player});

                    try {
                        await flip(0);
                        assert.equal(superhero.isAlterEgo, true);

                        match.phase = PHASE_VILLAIN;
                        match.playing = true;
                        match.persist = async () => {};
                        match.refresh = async () => {};
                        const round = new PlayRoundEffect({match});
                        round.villainPhase.runEffect = async () => {};
                        round.endLimit = async () => {};

                        await round.runEffect({player});

                        assert.equal(
                            await heroSide.getThwartValue({match, player}),
                            1,
                        );
                        assert.equal(
                            await heroSide.getAttackValue({match, player}),
                            1,
                        );
                        assert.equal(
                            await heroSide.getDefenseValue({match, player}),
                            2,
                        );
                        assert.equal(match.lasting.length, 0);

                        await flip(1);
                        assert.equal(superhero.isHero, true);
                        assert.equal(
                            await superhero.getThwartValue({match, player}),
                            1,
                        );
                        assert.equal(
                            await superhero.getAttackValue({match, player}),
                            1,
                        );
                        assert.equal(
                            await superhero.getDefenseValue({match, player}),
                            2,
                        );

                        const expiredHeroRefresh = refreshEvents.filter(([
                            _matchName,
                            event,
                            card,
                        ]) =>
                            event === REFRESH_EVENTS.card &&
                            card.parentId === superhero.id
                        ).at(-1)?.[2];
                        assert.equal(expiredHeroRefresh?.thwart, 1);
                        assert.equal(expiredHeroRefresh?.attack, 1);
                        assert.equal(expiredHeroRefresh?.defense, 2);
                    } finally {
                        player.canFlip = canFlip;
                        Engine.currentRound = previousRound;
                    }
                } else {
                    assert.equal(ally.damage, 0);
                }
            });
        }
    });

    test('Karmic Beam and Cosmic Awareness apply their extra amounts from discarded aspects', async () => {
        const {hero} = await createFixture('adam-warlock-aspect-events');
        const getChainedEffects = name => getFixedCard(hero, name)
            .params.abilities[0].params.effect.params.effect.params.effects;
        const beamEffects = getChainedEffects('Rayo kármico');
        const awarenessEffects = getChainedEffects('Conciencia cósmica');

        assert.equal(beamEffects[0].params.damage, 4);
        assert.equal(beamEffects[1].params.count, 4);
        assert.equal(beamEffects[1].params.upTo, true);
        assert.deepEqual(beamEffects[2].params.additionalDamageCalc, {
            target: 'effects.1.cards',
            formula: CALC_DIFFERENT_ASPECTS,
        });
        assert.equal(awarenessEffects[0].params.threat, 3);
        assert.equal(awarenessEffects[1].params.count, 4);
        assert.equal(awarenessEffects[1].params.upTo, true);
        assert.deepEqual(awarenessEffects[2].params.additionalThreatCalc, {
            target: 'effects.1.cards',
            formula: CALC_DIFFERENT_ASPECTS,
        });
    });

    test('Cosmic Awareness counts aspects on the cards it discards', async () => {
        const {catalog, hero, match, player, cardsFactory} =
            await createFixture('adam-warlock-cosmic-awareness-aspects');
        const getAspectCard = name => {
            const entry = catalog.aspects.find(({card}) =>
                card.params.name === name);
            assert.ok(entry, `Missing aspect card: ${name}`);

            return entry.card;
        };
        const discardedCards = [
            'Preservación',
            'Hechizo de convocación',
            'Determinación',
        ].map(name => getAspectCard(name))
            .concat(getFixedCard(hero, 'Magia cuántica'))
            .map(config => cardsFactory.createGameCardFromConfig(
                config,
                {owner: player},
            ));
        const remainingDeckCard = cardsFactory.createGameCardFromConfig(
            catalog.aspects.find(({_id}) => _id === 'basic-genius').card,
            {owner: player},
        );
        player.deck.addToDeck([...discardedCards, remainingDeckCard]);

        const scheme = {
            isInPlay: true,
            isMainScheme: true,
            isScheme: true,
            threat: 20,
            canRemoveThreat() {
                return this.threat > 0;
            },
            removeThreat(threat) {
                this.threat = Math.max(0, this.threat - threat);
            },
            async refresh() {},
        };
        match.scenario = {
            mainScheme: scheme,
            schemes: [scheme],
        };

        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            if (dialog.dialogType === DIALOG_SELECT_NUMBER) {
                return {value: 4};
            }
            if (dialog.dialogType === DIALOG_REVEAL_CARDS) {
                return {};
            }

            throw new Error(`Unexpected dialog: ${dialog.dialogType}`);
        };

        const cosmicAwareness = cardsFactory.createGameCardFromConfig(
            getFixedCard(hero, 'Conciencia cósmica'),
            {owner: player},
        );
        await cosmicAwareness.abilities[0].resolveAbility({match, player});

        const numberDialog = dialogs.find(dialog =>
            dialog.dialogType === DIALOG_SELECT_NUMBER);
        assert.equal(numberDialog?.data.min, 1);
        assert.equal(scheme.threat, 14);
        assert.ok(discardedCards.every(card =>
            player.deck.discardPile.includes(card)));
    });

    test('Soul World responds when Adam Warlock empties his deck', async () => {
        const {
            catalog,
            hero,
            match,
            player,
            cardsFactory,
        } = await createFixture('adam-warlock-soul-world');
        const soulWorld = await addInPlayCard(
            cardsFactory,
            player,
            match,
            getFixedCard(hero, 'Mundo del alma'),
        );
        const resource = catalog.aspects.find(({_id}) =>
            _id === 'basic-genius').card;
        const finalCard = cardsFactory.createGameCardFromConfig(
            resource,
            {owner: player},
        );
        player.deck.addToDeck([finalCard]);
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_USE_CARD) {
                return {selected: {id: dialog.data.cards[0].id}};
            }
            if (dialog.dialogType === DIALOG_LIST) {
                return {selected: {id: dialog.data.options[0].id}};
            }

            throw new Error(`Unexpected dialog: ${dialog.dialogType}`);
        };

        assert.deepEqual(await player.deck.draw(1), [finalCard]);
        assert.equal(soulWorld.counters, 1);

        const [trigger] = soulWorld.triggers[TRIGGER_YOUR_DECK_EMPTY][
            PRIORITY_RESPONSE
        ];
        const otherPlayer = {isPlayer: true, id: 'other-player'};
        assert.equal(await trigger.canTrigger({effect: {}, player}), true);
        assert.equal(Boolean(await trigger.canTrigger({
            effect: {},
            player: otherPlayer,
        })), false);
    });

    test('Soul World spends one counter to heal all damage in alter-ego form', async () => {
        const {hero, match, player, superhero, cardsFactory} =
            await createFixture('adam-warlock-soul-world-heal');
        const soulWorld = await addInPlayCard(
            cardsFactory,
            player,
            match,
            getFixedCard(hero, 'Mundo del alma'),
        );
        soulWorld.placeCounters(1);
        superhero.selectedSide = 0;
        superhero.damage = 4;

        const action = soulWorld.abilities.find(({abilityType}) =>
            abilityType === ABILITY_ALTEREGO_ACTION);
        assert.ok(action);
        await action.resolveAbility({match, player});

        assert.equal(soulWorld.counters, 0);
        assert.equal(soulWorld.exhausted, true);
        assert.equal(superhero.damage, 0);
    });

    test('Cosmic Safeguard only interrupts a treachery revealed by Adam Warlock’s controller', async () => {
        const {catalog, hero, match, player, cardsFactory} =
            await createFixture('adam-warlock-cosmic-safeguard');
        match.drawEncounterCards = async () => [];
        match.refresh = async () => {};
        const otherHero = catalog.heroes.find(({_id}) => _id !== hero._id);
        const otherSuperhero = new MatchFactory(match).createSuperhero({
            ...otherHero.config,
            cards: [],
            precon: [],
            nemesis: [],
        });
        otherSuperhero.selectedSide = 1;
        otherSuperhero.refresh = async () => {};
        const otherPlayer = match.createPlayer({
            name: 'Other player',
            superhero: otherSuperhero,
        });
        otherPlayer.initPlayer();
        await otherSuperhero.initTriggers({match, player: otherPlayer});
        const safeguard = await addInPlayCard(
            cardsFactory,
            player,
            match,
            getFixedCard(hero, 'Salvaguardia cósmica'),
        );
        const [trigger] = safeguard.triggers[TRIGGER_TREACHERY_REVEAL][
            PRIORITY_FORCED_INTERRUPT
        ];
        const treachery = {
            hasUncancellableAbilities: false,
            isEncounterCard: true,
            isTreachery: true,
            async discard() {
                this.discarded = true;
            },
        };
        const revealEffect = new RevealEncounterEffect({
            match,
            selectedTarget: treachery,
        });
        const adamRevealParams = revealEffect.getTriggersParams({player});
        const otherRevealParams =
            revealEffect.getTriggersParams({player: otherPlayer});

        safeguard.controller = otherPlayer;
        assert.equal(await trigger.canTrigger({
            ...adamRevealParams,
            player: otherPlayer,
        }), true);
        assert.equal(await trigger.canTrigger({
            ...otherRevealParams,
            player: otherPlayer,
        }), false);

        safeguard.controller = player;
        await trigger.runTrigger({
            ...adamRevealParams,
            player,
        });

        assert.equal(revealEffect.canceled, CANCEL_ENCOUNTER_REVEAL);
        assert.equal(await trigger.canTrigger({
            ...adamRevealParams,
            player,
        }), false);
        assert.equal(treachery.discarded, true);
        assert.equal(player.gameZone.cards.includes(safeguard), false);
    });

    test('cosmic entity player events stay hidden in the encounter deck', async () => {
        const {catalog, match, player, cardsFactory} =
            await createFixture('adam-warlock-cosmic-entity-backs');
        const scenario = await createScenarioFixture({
            catalog,
            match,
            player,
        });
        const cosmicEventIds = [
            'aggression-el-intermediador',
            'justice-tribunal-viviente',
            'leadership-eternidad',
            'protection-el-jardinero',
        ];

        for (const id of cosmicEventIds) {
            const card = createPlayerCard(
                catalog,
                cardsFactory,
                id,
                player,
            );
            await moveCardToEncounterDeck({
                card,
                match,
                player,
                scenario,
            });

            const deck = scenario.deck.toObj({player});
            assert.equal(card.isPlayerCardInEncounterDeck, true, id);
            assert.equal(card.isEncounterCard, true, id);
            assert.equal(deck.topCardIsPlayerCard, true, id);
            assert.deepEqual(deck.cards[0], {faceDown: true}, id);
            assert.equal(JSON.stringify(deck).includes(card.name), false, id);
        }
    });

    test('playing a cosmic entity adds it to the encounter deck, not the owner discard', async () => {
        const {catalog, match, player, cardsFactory} =
            await createFixture('adam-warlock-play-cosmic-entity');
        const scenario = await createScenarioFixture({
            catalog,
            match,
            player,
        });
        const card = createPlayerCard(
            catalog,
            cardsFactory,
            'aggression-el-intermediador',
            player,
        );
        player.hand.addCard(card);
        const playEffect = new PlayCardEffect({
            abilityType: ABILITY_ACTION,
            card,
            ignoreResourceCost: true,
            match,
        });

        await playEffect.runEffect({match, player});

        assert.equal(scenario.deck.cards.includes(card), true);
        assert.equal(card.isPlayerCardInEncounterDeck, true);
        assert.equal(player.hand.cards.includes(card), false);
        assert.equal(player.deck.discardPile.includes(card), false);
    });

    test('cosmic entity events use encounter discard for boosts and owner discard otherwise', async () => {
        const {catalog, match, player, cardsFactory} =
            await createFixture('adam-warlock-cosmic-entity-discard');
        const scenario = await createScenarioFixture({
            catalog,
            match,
            player,
        });
        const boostCard = createPlayerCard(
            catalog,
            cardsFactory,
            'aggression-el-intermediador',
            player,
        );
        await moveCardToEncounterDeck({
            card: boostCard,
            match,
            player,
            scenario,
        });
        scenario.deck.addToDeck([{
            id: 'encounter-filler',
            isEncounterCard: true,
            toObj() {
                return {id: this.id};
            },
        }]);
        player.deck.addToDeck([
            createPlayerCard(catalog, cardsFactory, 'basic-martinex', player),
        ]);

        const boostEffect = new ResolveBoostEffect({
            card: boostCard,
            enemyActivation: {boostCards: [boostCard]},
            match,
        });
        boostEffect.showBoostDialog = async () => {};
        await boostEffect.prepare({match, player});

        assert.equal(boostEffect.boostValue, 0);
        await boostCard.discard({asBoost: true});
        assert.equal(scenario.deck.discardPile.includes(boostCard), true);
        assert.equal(player.deck.discardPile.includes(boostCard), false);
        assert.equal(boostCard.isPlayerCardInEncounterDeck, true);

        const discardedCard = createPlayerCard(
            catalog,
            cardsFactory,
            'leadership-eternidad',
            player,
        );
        await moveCardToEncounterDeck({
            card: discardedCard,
            match,
            player,
            scenario,
        });
        const discardEffect = new DiscardFromDeckEffect({
            count: 1,
            match,
            selectedTarget: scenario.deck,
            showDialog: false,
        });
        await discardEffect.runEffect({match, player});

        assert.deepEqual(discardEffect.cards, [discardedCard]);
        assert.equal(scenario.deck.discardPile.includes(discardedCard), false);
        assert.equal(player.deck.discardPile.includes(discardedCard), true);
        assert.equal(discardedCard.isPlayerCardInEncounterDeck, false);
    });

    test('cosmic entity events resolve uncancellable reveal abilities and remove themselves', async () => {
        const cosmicEventIds = [
            'aggression-el-intermediador',
            'justice-tribunal-viviente',
            'leadership-eternidad',
            'protection-el-jardinero',
        ];

        for (const id of cosmicEventIds) {
            const {catalog, match, player, superhero, cardsFactory} =
                await createFixture(`adam-warlock-reveals-${id}`);
            const scenario = await createScenarioFixture({
                catalog,
                match,
                player,
            });
            const card = createPlayerCard(
                catalog,
                cardsFactory,
                id,
                player,
            );
            if (id === 'leadership-eternidad') {
                player.deck.addToDeck([
                    createPlayerCard(
                        catalog,
                        cardsFactory,
                        'basic-martinex',
                        player,
                    ),
                ]);
            }
            if (id === 'protection-el-jardinero') {
                superhero.currentSide.damage = 2;
            }
            await moveCardToEncounterDeck({
                card,
                match,
                player,
                scenario,
            });

            const reveal = new RevealEncounterEffect({
                fromEncounterDeck: true,
                match,
                selectedTarget: card,
            });
            reveal.openPublicDialog = async () => {};
            const cancelEffect = new CancelEncounterEffect({match});

            assert.equal(card.hasUncancellableAbilities, true, id);
            assert.equal(await cancelEffect.canRun({effect: reveal}), false, id);
            const villainDamage = scenario.villain.damage;
            const schemeThreat = scenario.mainScheme.threat;
            const handSize = player.hand.cards.length;

            await reveal.runEffect({match, player});

            if (id === 'aggression-el-intermediador') {
                assert.equal(scenario.villain.damage, villainDamage + 2);
            } else if (id === 'justice-tribunal-viviente') {
                assert.equal(scenario.mainScheme.threat, schemeThreat - 2);
            } else if (id === 'leadership-eternidad') {
                assert.equal(player.hand.cards.length, handSize + 1);
            } else {
                assert.equal(superhero.currentSide.damage, 0);
            }

            assert.equal(match.removedCards.includes(card), true, id);
            assert.equal(scenario.deck.cards.includes(card), false, id);
            assert.equal(player.deck.discardPile.includes(card), false, id);
            assert.equal(card.isPlayerCardInEncounterDeck, false, id);
            assert.equal(card.isResolvingFromEncounterDeck, false, id);
        }
    });
});
