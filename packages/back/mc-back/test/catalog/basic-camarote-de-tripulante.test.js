import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {describe, test} from 'node:test';

import {
    ABILITY_ALTEREGO_ACTION,
    CARD_TYPE_RESOURCE,
    CARD_TYPE_SUPPORT,
    CLASSIFICATION_BASIC,
    DIALOG_PAY_COST,
    DIALOG_SELECT_TARGET,
    EFFECT_EXHAUST,
    EFFECT_HEAL,
    RESOURCE_MENTAL,
    TARGET_ANY_ALTEREGO,
    TARGET_ANY_PLAYER,
    TARGET_PLAYER,
    TARGET_THIS,
    TRAIT_LOCATION,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {PlayCardEffect} from '../../src/effects/play-card-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Deck} from '../../src/model/match/deck.js';
import {Match} from '../../src/model/match/match.js';
import {PlayerZone} from '../../src/model/match/player-zone.js';

describe('Camarote de tripulante', () => {
    test('is a basic support in the collection and absent from every precon', async () => {
        const catalog = await loadCatalog();
        const record = catalog.aspects.find(({_id}) =>
            _id === 'basic-camarote-de-tripulante');

        assert.ok(record);
        assert.equal(record.classification, CLASSIFICATION_BASIC);
        assert.equal(record.card.type, CARD_TYPE_SUPPORT);
        assert.deepEqual(record.card.params, {
            name: 'Camarote de tripulante',
            set: CLASSIFICATION_BASIC,
            image: 'aspect/basic/supports/20029.png',
            traits: [TRAIT_LOCATION],
            cost: 1,
            resources: [RESOURCE_MENTAL],
            classification: CLASSIFICATION_BASIC,
            controllerTarget: TARGET_ANY_PLAYER,
            maximum: {
                count: 1,
                target: TARGET_PLAYER,
            },
            abilities: [
                {
                    type: ABILITY_ALTEREGO_ACTION,
                    params: {
                        arrow: {
                            type: EFFECT_EXHAUST,
                            params: {target: TARGET_THIS},
                        },
                        effect: {
                            type: EFFECT_HEAL,
                            params: {
                                target: TARGET_ANY_ALTEREGO,
                                damage: 1,
                            },
                        },
                    },
                },
            ],
        });
        await access(new URL(
            `../../../../front/mc-static/src/assets/images/cards/${record.card.params.image}`,
            import.meta.url,
        ));
        assert.ok(catalog.heroes.every(({config}) =>
            !(config.precon || []).some(({cardRefs = []}) =>
                cardRefs.some(({id}) => id === record._id))));
    });

    test('plays under any player, limits one copy per player, and heals a chosen Alter Ego', async () => {
        const catalog = await loadCatalog();
        const record = catalog.aspects.find(({_id}) =>
            _id === 'basic-camarote-de-tripulante');
        assert.ok(record);

        const match = new Match({
            mc: {mcSocket: {send() {}}},
            name: 'camarote-de-tripulante',
        });
        match.skipDiscardOrderDialog = true;
        match.scenario = {gameZone: {cards: []}};
        const factory = new MatchFactory(match);
        let nextIndex = 0;
        const createPlayer = (name, heroId, selectedSide, initial = false) => {
            const hero = catalog.heroes.find(({_id}) => _id === heroId);
            assert.ok(hero);
            const superhero = factory.createSuperhero({
                ...hero.config,
                cards: [],
                precon: [],
            });
            superhero.selectedSide = selectedSide;
            const player = match.createPlayer({name, superhero, initial});
            player.gameZone = new PlayerZone({owner: player});
            player.gameZone.refresh = async () => {};
            player.hand.refresh = async () => {};
            player.refresh = async () => {};
            player.deck = new Deck({owner: player, isPlayerDeck: true});
            player.deck.cards.push({});
            player.deck.refresh = async () => {};

            return player;
        };
        const owner = createPlayer('Propietario', 'scarlet-witch', 1, true);
        const controller = createPlayer('Controlador', 'hawkeye', 0);
        const otherAlterEgo = createPlayer('Otro alter ego', 'captain-america', 0);
        const createCard = (player, config) => {
            const card = factory.cardsFactory.createGameCardFromConfig(
                config,
                {index: ++nextIndex, owner: player},
            );
            card.refresh = async () => {};

            return card;
        };

        const crewQuarters = createCard(owner, record.card);
        const resource = createCard(owner, {
            type: CARD_TYPE_RESOURCE,
            params: {
                name: 'Recurso mental de prueba',
                set: CLASSIFICATION_BASIC,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_BASIC,
            },
        });
        owner.hand.addCards([crewQuarters, resource]);

        let selectedTargetId = controller.id;
        const targetSelections = [];
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_SELECT_TARGET) {
                const selected = dialog.data.cards.find(({id}) =>
                    id === selectedTargetId);
                assert.ok(selected);
                targetSelections.push(dialog.data.cards.map(({id}) => id));

                return {selected};
            }

            assert.equal(dialog.dialogType, DIALOG_PAY_COST);
            const selectedResource = dialog.data.cards.hand.find(({id}) =>
                id === resource.id);
            assert.ok(selectedResource);

            return {
                paid: {
                    generators: [],
                    hand: [selectedResource],
                },
                resources: [RESOURCE_MENTAL],
            };
        };

        const playEffect = new PlayCardEffect({
            card: crewQuarters,
            match,
        });
        await playEffect.runEffect({card: crewQuarters, match, player: owner});

        assert.equal(playEffect.played, true);
        assert.equal(crewQuarters.owner, owner);
        assert.equal(crewQuarters.controller, controller);
        assert.ok(controller.gameZone.inPlayCards.includes(crewQuarters));
        assert.equal(targetSelections[0].length, 3);

        const secondCopy = createCard(owner, record.card);
        owner.hand.addCards([secondCopy]);
        const secondPlay = new PlayCardEffect({card: secondCopy, match});
        const availableControllers = await secondPlay.getValidTarget({
            card: secondCopy,
            match,
            player: owner,
        });
        assert.ok(availableControllers.includes(owner));
        assert.ok(availableControllers.includes(otherAlterEgo));
        assert.equal(availableControllers.includes(controller), false);

        owner.placeDamage(1);
        controller.placeDamage(1);
        otherAlterEgo.placeDamage(1);
        const [ability] = crewQuarters.abilities;
        const abilityParams = {
            card: crewQuarters,
            match,
            player: controller,
        };
        assert.equal(ability.abilityType, ABILITY_ALTEREGO_ACTION);
        assert.equal(ability.effect.effectType, EFFECT_HEAL);
        assert.equal(typeof ability.effect.canRun, 'function');
        assert.equal(await ability.canRun(abilityParams), true);

        const eligibleAlterEgos = await ability.effect.getValidTarget({
            ...abilityParams,
            ability,
        });
        assert.deepEqual(eligibleAlterEgos, [controller, otherAlterEgo]);

        controller.superhero.selectedSide = 1;
        assert.equal(await ability.canRun(abilityParams), false);
        controller.superhero.selectedSide = 0;

        selectedTargetId = otherAlterEgo.id;
        await controller.resolveAbility(crewQuarters.id, 0);

        assert.deepEqual(
            targetSelections[1].sort(),
            eligibleAlterEgos.map(({id}) => id).sort(),
        );
        assert.equal(crewQuarters.exhausted, true);
        assert.equal(owner.damage, 1);
        assert.equal(controller.damage, 1);
        assert.equal(otherAlterEgo.damage, 0);
        assert.equal(ability.resolved, true);
    });
});
