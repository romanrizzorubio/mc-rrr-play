import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_ACTION,
    CALC_PRINTED_RESOURCES,
    CARD_TYPE_ALLY,
    DIALOG_DISCARD_HAND,
    EFFECT_DEAL_DAMAGE,
    EFFECT_EXHAUST,
    EFFECT_SELECT_DISCARD_CARD,
    EFFECT_SIMULTANEOUS,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    TARGET_THIS,
    TARGET_YOU,
    TRAIT_AVENGER,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {Calc} from '../../src/engine/calc.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';

describe('Kate Bishop Leadership Ally', () => {
    test('is a unique Avenger Ally included once in Hawkeye’s precon', async () => {
        const {aspects, heroes} = await loadCatalog();
        const kateBishop = aspects.find(({_id}) =>
            _id === 'leadership-ojo-de-halcon-kate-bishop');
        const hawkeye = heroes.find(({_id}) => _id === 'hawkeye');

        assert.ok(kateBishop);
        assert.ok(hawkeye);
        assert.equal(kateBishop.aspect, 'leadership');
        assert.equal(kateBishop.card.type, CARD_TYPE_ALLY);
        assert.equal(kateBishop.card.params.name, 'Ojo de Halcón');
        assert.equal(kateBishop.card.params.subtitle, 'Kate Bishop');
        assert.equal(kateBishop.card.params.image, 'aspect/leadership/allies/04011.png');
        assert.deepEqual(kateBishop.card.params.traits, [TRAIT_AVENGER]);
        assert.equal(kateBishop.card.params.unique, true);
        assert.equal(kateBishop.card.params.cost, 2);
        assert.deepEqual(kateBishop.card.params.resources, [RESOURCE_PHYSICAL]);
        assert.equal(kateBishop.card.params.attack, 2);
        assert.equal(kateBishop.card.params.attackConsequential, 1);
        assert.equal(kateBishop.card.params.thwart, 1);
        assert.equal(kateBishop.card.params.thwartConsequential, 1);
        assert.equal(kateBishop.card.params.hitPoints, 2);
        assert.equal(kateBishop.card.params.abilities[0].type, ABILITY_ACTION);

        const reference = hawkeye.config.precon
            .find(({aspect}) => aspect === 'leadership')
            .cardRefs.find(({id}) => id === kateBishop._id);
        assert.deepEqual(reference, {id: kateBishop._id, count: 1});
    });

    async function createKateGame({cardsInHand, selectedCardName}) {
        const {aspects, heroes} = await loadCatalog();
        const kateBishop = aspects.find(({_id}) =>
            _id === 'leadership-ojo-de-halcon-kate-bishop');
        const leadershipPower = aspects.find(({_id}) =>
            _id === 'leadership-el-poder-del-liderazgo');
        const todosJuntos = aspects.find(({_id}) =>
            _id === 'leadership-todos-juntos');
        const rocketRacoon = heroes.find(({_id}) =>
            _id === 'rocket-racoon');
        const reuseParts = rocketRacoon?.config.cards.find(({card}) =>
            card.params.name === 'Reutilizar piezas')?.card;

        assert.ok(kateBishop);
        assert.ok(leadershipPower);
        assert.ok(todosJuntos);
        assert.ok(reuseParts);

        const enemy = {
            abilities: [],
            damage: 0,
            hitPoints: 10,
            id: 'test-enemy',
            isEnemy: true,
            isMinion: true,
            name: 'Test enemy',
            async getLife() {
                return this.hitPoints - this.damage;
            },
            canBeAttacked() {
                return true;
            },
            placeDamage(damage) {
                this.damage += damage;
            },
            async refresh() {},
        };
        const player = {
            isPlayer: true,
            gameZone: {
                cards: [],
                async refresh() {},
            },
            hand: {
                cards: [],
                async discardHand(card) {
                    this.cards = this.cards.filter(candidate => candidate !== card);
                },
                async refresh() {},
            },
            deck: {
                discardPile: [],
                async discard(card) {
                    this.discardPile.push(card);
                },
                async refresh() {},
            },
        };
        const match = {
            enemies: [enemy],
            triggerCards: {},
        };
        const cardsFactory = new CardsFactory({match});
        match.effectsFactory = cardsFactory.abilitiesFactory.effectsFactory;

        const ally = cardsFactory.createGameCardFromConfig(
            kateBishop.card,
            {owner: player}
        );
        ally.controller = player;
        ally.refresh = async () => {};
        player.gameZone.cards.push(ally);

        const cards = {
            todosJuntos: cardsFactory.createGameCardFromConfig(
                todosJuntos.card,
                {owner: player}
            ),
            singleResource: cardsFactory.createGameCardFromConfig(
                leadershipPower.card,
                {owner: player}
            ),
            doubleResource: cardsFactory.createGameCardFromConfig(
                reuseParts,
                {owner: player}
            ),
        };
        player.hand.cards.push(...cardsInHand.map(name => cards[name]));
        const selectedCard = cards[selectedCardName];
        match.openDialog = async ({dialogType, data}) => {
            assert.ok(selectedCard, 'No discard dialog is expected');
            assert.equal(dialogType, DIALOG_DISCARD_HAND);
            assert.equal(data.count, 1);
            assert.deepEqual(
                data.cards.map(({id}) => id),
                [cards.singleResource.id, cards.doubleResource.id]
            );

            return {
                selected: [{id: selectedCard.id}],
            };
        };

        const ability = ally.abilities.find(({arrow}) =>
            arrow?.cost?.effectType === EFFECT_SIMULTANEOUS);
        assert.ok(ability);

        return {ability, ally, cards, enemy, match, player};
    }

    test('treats Todos juntos as zero printed icons and excludes it as a target', async () => {
        const {ability, ally, cards, match, player} = await createKateGame({
            cardsInHand: ['todosJuntos'],
        });

        assert.deepEqual(
            cards.todosJuntos.card.getPrintedResources(),
            []
        );
        assert.equal(await new Calc({
            target: 'cards',
            formula: CALC_PRINTED_RESOURCES,
        }).calculate({cards: [cards.todosJuntos]}), 0);
        assert.equal(await ability.canRun({match, player, card: ally}), false);
    });

    test('counts one printed icon and excludes cards with no printed resources', async () => {
        const {ability, ally, cards, enemy, match, player} =
            await createKateGame({
                cardsInHand: [
                    'todosJuntos',
                    'singleResource',
                    'doubleResource',
                ],
                selectedCardName: 'singleResource',
            });

        assert.ok(ability);
        assert.equal(ability.name, 'Descarta una carta para infligir daño');
        assert.equal(ability.effect.effectType, EFFECT_DEAL_DAMAGE);
        assert.equal(ability.effect.isAttack, false);
        assert.equal(
            ability.effect.paramsCalc.formula,
            CALC_PRINTED_RESOURCES
        );
        assert.equal(ability.effect.paramsCalc.target,
            'effect.ability.arrow.cost.effects.1.cards');
        assert.equal(ability.arrow.cost.effectType, EFFECT_SIMULTANEOUS);
        assert.deepEqual(
            ability.arrow.cost.effects.map(effect => effect.effectType),
            [EFFECT_EXHAUST, EFFECT_SELECT_DISCARD_CARD]
        );
        assert.equal(ability.arrow.cost.effects[0].target, TARGET_THIS);
        assert.equal(ability.arrow.cost.effects[1].target, TARGET_YOU);
        assert.equal(typeof ability.effect.canRun, 'function');
        assert.deepEqual(
            cards.todosJuntos.card.getPrintedResources(),
            []
        );
        assert.deepEqual(
            cards.singleResource.card.getPrintedResources(),
            [RESOURCE_WILD]
        );
        assert.deepEqual(
            cards.doubleResource.card.getPrintedResources(),
            [RESOURCE_MENTAL, RESOURCE_WILD]
        );

        assert.equal(await ability.canRun({match, player, card: ally}), true);
        await ability.resolveAbility({match, player, card: ally});

        assert.equal(ally.exhausted, true);
        assert.deepEqual(
            player.hand.cards,
            [cards.todosJuntos, cards.doubleResource]
        );
        assert.deepEqual(player.deck.discardPile, [cards.singleResource]);
        assert.equal(enemy.damage, 1);
        assert.equal(ally.damage, 0);
    });

    test('counts both printed icons on a double-resource card', async () => {
        const {ability, ally, cards, enemy, match, player} =
            await createKateGame({
                cardsInHand: [
                    'todosJuntos',
                    'singleResource',
                    'doubleResource',
                ],
                selectedCardName: 'doubleResource',
            });

        assert.equal(await ability.canRun({match, player, card: ally}), true);
        await ability.resolveAbility({match, player, card: ally});

        assert.equal(enemy.damage, 2);
        assert.deepEqual(
            player.hand.cards,
            [cards.todosJuntos, cards.singleResource]
        );
        assert.deepEqual(player.deck.discardPile, [cards.doubleResource]);
    });
});
