import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {describe, test} from 'node:test';

import {
    ABILITY_HERO_ACTION,
    CARD_TYPE_ALLY,
    CARD_TYPE_EVENT,
    CARD_TYPE_RESOURCE,
    CARD_TYPE_SUPPORT,
    CLASSIFICATION_BASIC,
    CLASSIFICATION_LEADERSHIP,
    DIALOG_PAY_COST,
    PRIORITY_CONSTANT,
    RESOURCE_ENERGY,
    RESOURCE_PHYSICAL,
    TARGET_EFFECT,
    TARGET_PHASE,
    TARGET_ROUND,
    TRAIT_GUARDIAN,
    TRIGGER_END_PLAY_CARD,
    TRIGGER_PHASE_ENDS,
    TRIGGER_PLAY_CARD,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {LastingEffect} from '../../src/effects/lasting-effect.js';
import {ModifyCostEffect} from '../../src/effects/modify-cost-effect.js';
import {PlayCardEffect} from '../../src/effects/play-card-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Deck} from '../../src/model/match/deck.js';
import {Match} from '../../src/model/match/match.js';
import {PlayerZone} from '../../src/model/match/player-zone.js';

describe('Bienvenido a bordo', () => {
    const cardId = 'leadership-bienvenido-a-bordo';

    const createGame = async () => {
        const catalog = await loadCatalog();
        const definition = catalog.aspects.find(({_id}) => _id === cardId);
        assert.ok(definition);

        const match = new Match({
            mc: {mcSocket: {send() {}}},
            name: 'bienvenido-a-bordo',
        });
        match.skipDiscardOrderDialog = true;
        match.scenario = {gameZone: {cards: []}};

        const factory = new MatchFactory(match);
        let nextIndex = 0;
        const createPlayer = (name, heroId, initial = false) => {
            const hero = catalog.heroes.find(({_id}) => _id === heroId);
            assert.ok(hero, `Missing hero: ${heroId}`);

            const player = match.createPlayer({
                name,
                superhero: factory.createSuperhero(hero.config),
                initial,
            });
            player.superhero.selectedSide = 1;
            player.gameZone = new PlayerZone({owner: player});
            player.deck = new Deck({owner: player, isPlayerDeck: true});
            player.deck.cards.push({});
            player.deck.refresh = async () => {};
            player.gameZone.refresh = async () => {};
            player.hand.refresh = async () => {};

            return player;
        };
        const createCard = (player, config) => {
            const card = factory.cardsFactory.createGameCardFromConfig(
                config,
                {index: ++nextIndex, owner: player},
            );
            card.refresh = async () => {};

            return card;
        };

        const actor = createPlayer('Drax', 'drax', true);
        const other = createPlayer('Gamora', 'gamora');
        const event = createCard(actor, definition.card);
        actor.hand.addCard(event);

        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            assert.equal(dialog.dialogType, DIALOG_PAY_COST);
            const handCards = dialog.data.cards.hand
                .filter(({resources}) => resources.includes(RESOURCE_PHYSICAL))
                .slice(0, dialog.data.cost);
            assert.equal(handCards.length, dialog.data.cost);

            return {
                paid: {
                    hand: handCards,
                    generators: [],
                },
                resources: Array(dialog.data.cost).fill(RESOURCE_PHYSICAL),
            };
        };

        const activate = async (card = event, player = actor) => {
            const [ability] = card.abilities;
            const params = {match, player, card};
            const prepared = await ability.prepareToResolve(params);
            assert.equal(prepared.canRun, true);
            await ability.resolveAbility({
                ...params,
                preselectedTarget: prepared.preselectedTarget,
            });

            return ability;
        };
        const playCard = async (player, type, cost) => {
            const isAlly = type === CARD_TYPE_ALLY;
            const card = createCard(player, {
                type,
                params: {
                    name: `Carta ${nextIndex}`,
                    set: CLASSIFICATION_BASIC,
                    classification: CLASSIFICATION_BASIC,
                    cost,
                    resources: [],
                    ...(isAlly ? {
                        attack: 1,
                        attackConsequential: 1,
                        thwart: 1,
                        thwartConsequential: 1,
                        hitPoints: 2,
                    } : {}),
                },
            });
            player.hand.cards.push(card);

            for (let index = 0; index < cost; index++) {
                player.hand.cards.push(createCard(player, {
                    type: CARD_TYPE_RESOURCE,
                    params: {
                        name: `Recurso ${nextIndex}`,
                        resources: [RESOURCE_PHYSICAL],
                    },
                }));
            }

            const effect = new PlayCardEffect({card, match});
            await effect.runEffect({match, player, card});

            return effect;
        };

        return {
            activate,
            actor,
            catalog,
            createCard,
            createPlayer,
            definition,
            dialogs,
            factory,
            match,
            other,
            playCard,
        };
    };

    test('is a shared Leadership Event with its printed cost, resource, restriction, and global maximum', async () => {
        const {catalog, definition} = await createGame();

        assert.equal(definition.aspect, CLASSIFICATION_LEADERSHIP);
        assert.equal(definition.order, 20027);
        assert.equal(definition.card.type, CARD_TYPE_EVENT);
        assert.equal(definition.card.params.name, 'Bienvenido a bordo');
        assert.equal(
            definition.card.params.image,
            'aspect/leadership/events/20027.png',
        );
        await access(new URL(
            `../../../../../packages/front/mc-static/src/assets/images/cards/${definition.card.params.image}`,
            import.meta.url,
        ));
        assert.equal(definition.card.params.cost, 0);
        assert.deepEqual(definition.card.params.resources, [RESOURCE_ENERGY]);
        assert.equal(
            definition.card.params.classification,
            CLASSIFICATION_LEADERSHIP,
        );
        assert.deepEqual(definition.card.params.paramsToPlay, {
            'superhero.traits': TRAIT_GUARDIAN,
        });

        const [ability] = definition.card.params.abilities;
        assert.equal(ability.type, ABILITY_HERO_ACTION);
        assert.deepEqual(ability.params.maximum, {
            count: 1,
            target: TARGET_ROUND,
        });
        assert.deepEqual(
            catalog.heroes.flatMap(({config}) =>
                (config.precon ?? []).flatMap(({cardRefs = []}) =>
                    cardRefs.map(({id}) => id)
                )
            ).includes(definition._id),
            false,
        );
    }    );

    test('limits all copies to one use per round across players', async () => {
        const {activate, createCard, definition, match, other} =
            await createGame();
        const otherCopy = createCard(other, definition.card);
        other.hand.addCard(otherCopy);
        const [otherAbility] = otherCopy.abilities;
        const params = {match, player: other, card: otherCopy};

        assert.equal((await otherAbility.prepareToResolve(params)).canRun, true);
        await activate();
        assert.equal((await otherAbility.prepareToResolve(params)).canRun, false);
    });

    test('requires the effective Guardian trait to play', async () => {
        const {createCard, createPlayer, definition, actor} =
            await createGame();
        const guardianCard = createCard(actor, definition.card);

        assert.ok(actor.superhero.traits.includes(TRAIT_GUARDIAN));
        assert.equal(
            await guardianCard.canPlay({
                abilityType: ABILITY_HERO_ACTION,
                player: actor,
            }),
            true,
        );

        const otherPlayer = createPlayer('Thor', 'thor');
        const restrictedCard = createCard(otherPlayer, definition.card);

        assert.equal(otherPlayer.superhero.traits.includes(TRAIT_GUARDIAN), false);
        assert.equal(
            await restrictedCard.canPlay({
                abilityType: ABILITY_HERO_ACTION,
                player: otherPlayer,
            }),
            false,
        );

        otherPlayer.superhero.getEffectiveTraits = async () => [TRAIT_GUARDIAN];
        assert.equal(
            await restrictedCard.canPlay({
                abilityType: ABILITY_HERO_ACTION,
                player: otherPlayer,
            }),
            true,
        );
    });

    test(
        'reduces the first Ally played by any player this phase, and no other card',
        async () => {
            const {activate, actor, dialogs, match, other, playCard} =
                await createGame();
            const ability = await activate();

            assert.ok(ability.effect instanceof LastingEffect);
            assert.ok(ability.effect.effect instanceof ModifyCostEffect);
            assert.equal(
                ability.effect.until.includes(TRIGGER_END_PLAY_CARD),
                true,
            );
            assert.equal(
                ability.effect.until.includes(TRIGGER_PHASE_ENDS),
                true,
            );
            assert.equal(ability.effect.triggerType, TRIGGER_PLAY_CARD);
            assert.deepEqual(ability.effect.limit, {
                count: 1,
                target: TARGET_PHASE,
            });
            assert.deepEqual(ability.effect.effect.target, TARGET_EFFECT);
            assert.equal(ability.effect.effect.count, -2);
            assert.equal(match.lasting.length, 1);

            const support = await playCard(actor, CARD_TYPE_SUPPORT, 0);
            assert.equal(support.played, true);
            assert.equal(support.modifyCost, 0);
            assert.equal(match.lasting.length, 1);

            const discountedAlly = await playCard(other, CARD_TYPE_ALLY, 3);
            assert.equal(discountedAlly.played, true);
            assert.equal(discountedAlly.modifyCost, -2);
            assert.equal(discountedAlly.resourcesPaid.length, 1);
            assert.equal(match.lasting.length, 0);

            const nextAlly = await playCard(actor, CARD_TYPE_ALLY, 2);
            assert.equal(nextAlly.played, true);
            assert.equal(nextAlly.modifyCost, 0);
            assert.equal(nextAlly.resourcesPaid.length, 2);
            assert.deepEqual(
                dialogs.map(({data}) => data.cost),
                [1, 2],
            );
        },
    );

    test('expires at the phase end if no Ally is played', async () => {
        const {activate, actor, match, playCard} = await createGame();
        await activate();

        await actor.superhero.trigger(
            PRIORITY_CONSTANT,
            [TRIGGER_PHASE_ENDS],
            {match, player: actor, effect: {}},
        );

        assert.equal(match.lasting.length, 0);
        const ally = await playCard(actor, CARD_TYPE_ALLY, 2);
        assert.equal(ally.modifyCost, 0);
        assert.equal(ally.resourcesPaid.length, 2);
    });
});
