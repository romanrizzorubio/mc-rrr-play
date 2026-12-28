import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_HERO_RESPONSE,
    ABILITY_HERO_ACTION,
    CARD_TYPE_ALLY,
    CARD_TYPE_EVENT,
    CARD_TYPE_SUPPORT,
    CLASSIFICATION_BASIC,
    CLASSIFICATION_LEADERSHIP,
    DIALOG_PAY_COST,
    EFFECT_DISCARD_GAME,
    EFFECT_EXHAUST,
    EFFECT_READY,
    EFFECT_SPEND,
    EFFECT_TOUGH,
    RESOURCE_ANY,
    KEYWORD_TOUGHNESS,
    RESOURCE_WILD,
    TARGET_ALL_ALLIES_YOU_CONTROL,
    TARGET_PLAYER,
    TARGET_YOUR_HERO,
    TRAIT_ATTACK,
    TRAIT_AVENGER,
    TRAIT_GROUP,
    TRAIT_MYSTIC,
    TRAIT_VAMPIRE,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {Effect} from '../../src/effects/effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Hand} from '../../src/model/match/hand.js';
import {Player} from '../../src/model/match/player.js';
import {checkConditionWithEffectiveTraits} from '../../src/utils/effective-condition.js';

describe('Spectrum precon cards', () => {
    const newCardIds = [
        'leadership-capitan-america',
        'leadership-power-man',
        'leadership-tigre-blanco',
        'leadership-kaluu',
        'leadership-poderosos-vengadores',
        'leadership-ataque-masivo',
        'leadership-todos-juntos',
        'basic-blade',
        'basic-en-pie-de-guerra',
    ];

    test('registers each supplied card in its shared catalog with the printed traits and type', async () => {
        const {aspects} = await loadCatalog();
        const definitions = new Map(aspects
            .filter(({_id}) => newCardIds.includes(_id))
            .map(definition => [definition._id, definition]));

        assert.equal(definitions.size, newCardIds.length);
        for (const id of newCardIds.slice(0, 7)) {
            assert.equal(
                definitions.get(id).aspect,
                CLASSIFICATION_LEADERSHIP
            );
        }
        for (const id of newCardIds.slice(7)) {
            assert.equal(
                definitions.get(id).classification,
                CLASSIFICATION_BASIC
            );
        }

        assert.equal(
            definitions.get('leadership-capitan-america').card.type,
            CARD_TYPE_ALLY
        );
        assert.equal(
            definitions.get('leadership-power-man').card.type,
            CARD_TYPE_ALLY
        );
        assert.equal(
            definitions.get('leadership-tigre-blanco').card.type,
            CARD_TYPE_ALLY
        );
        assert.equal(
            definitions.get('leadership-kaluu').card.type,
            CARD_TYPE_ALLY
        );
        assert.equal(
            definitions.get('leadership-ataque-masivo').card.type,
            CARD_TYPE_EVENT
        );
        assert.deepEqual(
            definitions.get('leadership-poderosos-vengadores').card.params.traits,
            [TRAIT_GROUP]
        );
        assert.deepEqual(
            definitions.get('leadership-ataque-masivo').card.params.traits,
            [TRAIT_ATTACK]
        );
        assert.deepEqual(
            definitions.get('basic-blade').card.params.traits,
            [TRAIT_AVENGER, TRAIT_VAMPIRE]
        );
    });

    test('uses the printed toughness keyword and correct shared ability conditions', async () => {
        const {aspects} = await loadCatalog();
        const definitions = new Map(aspects
            .filter(({_id}) => newCardIds.includes(_id))
            .map(definition => [definition._id, definition]));
        const captain = definitions.get('leadership-capitan-america')
            .card.params;
        const kaluu = definitions.get('leadership-kaluu')
            .card.params.abilities[0].params;
        const mightyAvengers = definitions.get(
            'leadership-poderosos-vengadores'
        ).card.params;
        const blade = definitions.get('basic-blade').card.params;
        const warReady = definitions.get('basic-en-pie-de-guerra')
            .card.params.abilities[0];

        assert.equal(captain.keywords[KEYWORD_TOUGHNESS], true);
        assert.equal(
            captain.abilities.some(({params}) =>
                params.effect?.type === EFFECT_TOUGH),
            false
        );
        assert.equal(kaluu.trigger, TRIGGER_CARD_ENTER_PLAY);
        assert.equal(Object.hasOwn(kaluu, 'condition'), false);

        assert.deepEqual(mightyAvengers.maximum, {
            count: 1,
            target: TARGET_PLAYER,
            condition: {traits: TRAIT_GROUP},
        });
        for (const ability of mightyAvengers.abilities) {
            assert.deepEqual(
                ability.params.condition,
                {'player.friends': {every: {traits: TRAIT_AVENGER}}}
            );
        }

        for (const ability of blade.abilities) {
            const spendOption = ability.params.effect.params.options.find(
                option => option.type === EFFECT_SPEND
            );
            assert.equal(spendOption.params.excludeGenerators, true);
        }

        assert.equal(warReady.type, ABILITY_HERO_RESPONSE);
        assert.equal(
            warReady.params.trigger,
            TRIGGER_YOUR_SUPERHERO_FLIPS
        );
        assert.equal(warReady.params.arrow.type, EFFECT_DISCARD_GAME);
        assert.equal(warReady.params.effect.type, EFFECT_READY);

        const player = Object.create(Player.prototype);
        const hero = {
            traits: [TRAIT_AVENGER],
            getEffectiveTraits: () => [TRAIT_AVENGER],
        };
        Object.defineProperty(player, 'allies', {
            value: [{
                traits: [TRAIT_AVENGER],
                getEffectiveTraits: () => [TRAIT_AVENGER],
            }],
            writable: true,
        });
        player.superhero = hero;
        assert.equal(await checkConditionWithEffectiveTraits(
            {player},
            mightyAvengers.abilities[0].params.condition
        ), true);
        hero.getEffectiveTraits = () => [];
        assert.equal(await checkConditionWithEffectiveTraits(
            {player},
            mightyAvengers.abilities[0].params.condition
        ), false);
    });

    test('Blade uses the physical resource icon in its spend option', async () => {
        const {aspects} = await loadCatalog();
        const blade = aspects.find(({_id}) =>
            _id === 'basic-blade').card.params;

        for (const ability of blade.abilities) {
            const spendOption = ability.params.effect.params.options.find(
                option => option.type === EFFECT_SPEND
            );

            assert.equal(
                spendOption.params.title,
                'Gasta un recurso [p] de tu mano'
            );
        }
    });

    test('a player maximum for Group applies across cards with different names', async () => {
        const {aspects} = await loadCatalog();
        const mightyAvengers = aspects.find(({_id}) =>
            _id === 'leadership-poderosos-vengadores');
        const match = {
            isUniqueCard: () => false,
            players: [],
            triggerCards: {},
        };
        const factory = new MatchFactory(match);
        const player = {
            gameZone: {inPlayCards: []},
            hand: {cards: []},
            id: 'group-player',
            isPlayer: true,
            match,
        };
        match.players.push(player);
        const mighty = factory.cardsFactory.createGameCardFromConfig(
            mightyAvengers.card,
            {owner: player}
        );
        const otherGroup = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_SUPPORT,
            params: {
                name: 'Otro Grupo',
                set: CLASSIFICATION_LEADERSHIP,
                traits: [TRAIT_GROUP],
                classification: CLASSIFICATION_LEADERSHIP,
            },
        }, {owner: player});
        player.hand.cards = [mighty, otherGroup];

        player.gameZone.inPlayCards = [otherGroup];
        assert.equal(await mighty.canPlay({player}), false);

        player.gameZone.inPlayCards = [mighty];
        assert.equal(await otherGroup.canPlay({player}), false);
    });

    test('Todos juntos generates one wild resource per controlled ally, up to three', async () => {
        const {aspects} = await loadCatalog();
        const definition = aspects.find(({_id}) =>
            _id === 'leadership-todos-juntos');
        const matchFactory = new MatchFactory({
            players: [],
            triggerCards: {},
        });
        const player = {allies: []};
        const card = matchFactory.cardsFactory.createGameCardFromConfig(
            definition.card,
            {owner: player}
        );
        const [resourceAbility] = card.abilities;

        assert.deepEqual(
            resourceAbility.getGeneratedResources({player}),
            []
        );
        player.allies = [{}, {}, {}, {}];
        assert.deepEqual(
            resourceAbility.getGeneratedResources({player}),
            [RESOURCE_WILD, RESOURCE_WILD, RESOURCE_WILD]
        );
    });

    test('Todos juntos can pay for a card using one wild resource per controlled ally', async () => {
        const {aspects} = await loadCatalog();
        const definition = aspects.find(({_id}) =>
            _id === 'leadership-todos-juntos');
        const matchFactory = new MatchFactory({
            players: [],
            triggerCards: {},
        });
        const player = Object.create(Player.prototype);
        player.gameZone = {
            cards: [{isAlly: true}, {isAlly: true}],
        };
        player.getResourceGenerators = async () => [];
        const todosJuntos = matchFactory.cardsFactory.createGameCardFromConfig(
            definition.card,
            {owner: player}
        );
        const otherResource = {
            card: {
                getResources: () => [RESOURCE_WILD],
            },
            id: 'other-resource',
            isPlaying: false,
            isResource: true,
            owner: player,
            toObj: () => ({id: 'other-resource'}),
        };
        const hand = Object.create(Hand.prototype);
        hand.owner = player;
        hand.cards = [todosJuntos, otherResource];
        player.hand = hand;
        let paymentDialog;
        player.openDialog = async dialog => {
            paymentDialog = dialog;
        };

        await player.spendResources(
            [RESOURCE_ANY, RESOURCE_ANY, RESOURCE_ANY],
            {
                cost: 3,
                name: 'Carta de coste 3',
                toObj: () => ({name: 'Carta de coste 3'}),
            },
            new Set(),
            {isCost: true}
        );

        assert.equal(paymentDialog.dialogType, DIALOG_PAY_COST);
        assert.deepEqual(
            paymentDialog.data.cards.hand.find(({id}) =>
                id === todosJuntos.id).resources,
            [RESOURCE_WILD, RESOURCE_WILD]
        );
    });

    test('Ataque masivo selects exactly three allies sharing an effective hero trait', async () => {
        const {aspects} = await loadCatalog();
        const definition = aspects.find(({_id}) =>
            _id === 'leadership-ataque-masivo');
        const match = {
            players: [],
            triggerCards: {},
        };
        const matchFactory = new MatchFactory(match);
        const player = {
            id: 'spectrum-player',
            isHero: true,
            isPlayer: true,
            friends: [],
            allies: [],
        };
        const hero = {
            id: 'spectrum-hero',
            exhausted: false,
            getEffectiveTraits: () => [TRAIT_AVENGER, TRAIT_MYSTIC],
            exhaust() {
                this.exhausted = true;
            },
            async refresh() {},
        };
        player.superhero = {currentSide: hero};
        const makeAlly = (id, traits) => ({
            id,
            controller: player,
            exhausted: false,
            isAlly: true,
            traits,
            exhaust() {
                this.exhausted = true;
            },
            getEffectiveTraits() {
                return this.traits;
            },
            async refresh() {},
            toObj() {
                return {id: this.id};
            },
        });
        player.friends = [
            makeAlly('avenger', [TRAIT_AVENGER]),
            makeAlly('mystic', [TRAIT_MYSTIC]),
            makeAlly('both', [TRAIT_AVENGER, TRAIT_MYSTIC]),
            makeAlly('other', []),
            {
                ...makeAlly('effective-only', []),
                getEffectiveTraits() {
                    return [TRAIT_MYSTIC];
                },
            },
        ];
        player.friends = [hero, ...player.friends];
        player.allies = player.friends.filter(({isAlly}) => isAlly);
        match.players.push(player);
        const card = matchFactory.cardsFactory.createGameCardFromConfig(
            definition.card,
            {owner: player}
        );
        card.controller = player;
        const [ability] = card.abilities;
        const exhaustCost = ability.arrow.cost;
        const damageEffect = ability.effect;
        match.getEnemiesFor = () => [{id: 'villain'}];

        assert.equal(ability.abilityType, ABILITY_HERO_ACTION);
        assert.equal(exhaustCost.effectType, EFFECT_EXHAUST);
        assert.equal(exhaustCost.target, TARGET_ALL_ALLIES_YOU_CONTROL);
        assert.equal(
            exhaustCost.condition.sharedTraitsWith,
            TARGET_YOUR_HERO
        );
        assert.equal(exhaustCost.selectCount, 3);
        assert.equal(
            await damageEffect.canRun({ability, card, match, player}),
            true
        );
        assert.deepEqual(
            (await exhaustCost.getValidTarget({
                ability,
                card,
                match,
                player,
            })).map(({id}) => id),
            ['avenger', 'mystic', 'both', 'effective-only']
        );
        const effectWithSharedTraitCondition = new Effect({
            condition: {sharedTraitsWith: TARGET_YOUR_HERO},
            match,
            target: TARGET_ALL_ALLIES_YOU_CONTROL,
        });
        assert.deepEqual(
            (await effectWithSharedTraitCondition.getValidTarget({
                match,
                player,
            })).map(({id}) => id),
            ['avenger', 'mystic', 'both', 'effective-only']
        );
        assert.equal(await exhaustCost.canRun({ability, card, match, player}), true);

        player.friends = player.friends.filter(({id}) =>
            id !== 'mystic' && id !== 'effective-only');
        player.allies = player.friends.filter(({isAlly}) => isAlly);
        assert.equal(await exhaustCost.canRun({ability, card, match, player}), false);

        player.friends = [
            hero,
            makeAlly('avenger', [TRAIT_AVENGER]),
            makeAlly('mystic', [TRAIT_MYSTIC]),
            makeAlly('both', [TRAIT_AVENGER, TRAIT_MYSTIC]),
            makeAlly('effective-only', []),
        ];
        player.allies = player.friends.filter(({isAlly}) => isAlly);
        const selectedAllyIds = ['avenger', 'mystic', 'both'];
        match.openDialog = async dialog => ({
            selected: dialog.data.cards.filter(({id}) =>
                selectedAllyIds.includes(id)),
        });
        exhaustCost.selectedTarget = await exhaustCost.selectTarget({
            ability,
            card,
            match,
            player,
        });
        await exhaustCost.execute({ability, card, match, player});

        assert.deepEqual(
            exhaustCost.selectedTarget.map(({id}) => id),
            selectedAllyIds
        );
        exhaustCost.selectedTarget.forEach((ally, index) => {
            ally.getAttackValue = async () => index + 1;
        });
        const resolvedDamageParams = await damageEffect.resolveParams({
            ability,
            card,
            match,
            player,
        });
        assert.equal(resolvedDamageParams.damage, 6);
        assert.equal(hero.exhausted, false);
        assert.ok(exhaustCost.selectedTarget.every(({exhausted}) => exhausted));
    });
});
