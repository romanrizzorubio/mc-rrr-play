import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_CONSTANT,
    EFFECT_ADD_KEYWORD,
    TARGET_ATTACHED,
    TRIGGER_CHARACTER_GET_RETALIATE,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {Attack} from '../../src/activations/attack.js';
import {ConstantAbility} from '../../src/abilities/misc/constant-ability.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';
import {CharacterGameCard} from '../../src/model/cards/character-game-card.js';

describe('Retaliate granted by attachments', () => {
    test('encounter attachments grant Retaliate through a constant on their host', async () => {
    const {scenarios, sets} = await loadCatalog();
    const attachments = [
        [scenarios, 'taskmaster', 'Escudo del Supervisor'],
        [scenarios, 'nebula', 'Maestría con las armas'],
        [scenarios, 'klaw', 'Cuerpo de sonido sólido'],
        [scenarios, 'red-skull', 'Derechazo de Cráneo Rojo'],
        [sets, 'experimental-weapons', 'Escudo de energía'],
        [sets, 'under-attack', 'Rayos de fuerza'],
    ].map(([catalog, id, name]) => {
        const owner = catalog.find(entry => entry._id === id);
        assert.ok(owner, `Expected ${id} in the catalog.`);
        const entry = owner.config.cards.find(({card}) =>
            card.params.name === name);
        assert.ok(entry, `Expected ${name} in ${id}.`);

        const card = entry.card;
        assert.equal(card.params.keywords?.retaliate, undefined);
        const grant = card.params.abilities.find(({type, params}) =>
            type === ABILITY_CONSTANT &&
            params.effect?.type === EFFECT_ADD_KEYWORD);
        assert.ok(grant, `${name} must grant Retaliate with a constant.`);
        assert.equal(grant.params.trigger, TRIGGER_CHARACTER_GET_RETALIATE);
        assert.deepEqual(grant.params.triggerParams, {
            target: TARGET_ATTACHED,
        });
        assert.deepEqual(grant.params.effect.params, {
            target: TARGET_ATTACHED,
            keyword: {retaliate: 1},
        });

        return card;
    });

    for (const attachmentConfig of attachments) {
        const attacker = {};
        const match = {
            effectsFactory: {
                createEffect({damage, selectedTarget}) {
                    return {
                        damage,
                        selectedTarget,
                        async canRun() {
                            return true;
                        },
                    };
                },
            },
            enemies: [],
            refresh: async () => {},
            triggerCards: {},
        };
        const player = {isPlayer: true};
        match.initialPlayer = player;
        const cardsFactory = new CardsFactory({match});
        const target = new CharacterGameCard({
            card: {
                hitPoints: 10,
                isVillain: true,
                match,
                retaliate: 0,
            },
            owner: {},
        });
        target.getLife = async () => 10;
        target.refresh = async () => {};
        match.enemies.push(target);
        match.villain = target;

        const attachment = cardsFactory.createGameCard({
            card: cardsFactory.createCard(attachmentConfig),
            owner: {},
        });
        target.attached.push(attachment);
        attachment.attachedTo = target;
        attachment.controller = {};

        const grant = attachment.abilities.find(({trigger}) =>
            trigger === TRIGGER_CHARACTER_GET_RETALIATE);
        assert.ok(grant);
        assert.ok(grant instanceof ConstantAbility);
        assert.equal(grant.effect.effectType, EFFECT_ADD_KEYWORD);
        await attachment.initTriggers({match, player});
        assert.equal(await target.getRetaliateValue({player}), 1);

        const attack = new Attack({
            effect: {
                character: attacker,
                match,
                ranged: false,
            },
        });

        assert.equal(attachment.retaliate, 0);
        assert.equal(attachment.attachedTo, target);
        assert.equal(target.retaliate, 1);
        const retaliation = await attack.getRetaliateDamageEffect(
            target,
            {player}
        );
        assert.equal(retaliation.damage, 1);
        assert.equal(retaliation.selectedTarget, attacker);

        attachment.controller = undefined;
        attachment.endTriggers();
        assert.equal(await target.getRetaliateValue({player}), 0);
        assert.equal(target.retaliate, 0);
    }
    });
});
