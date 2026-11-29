import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_HERO_ACTION,
    CARD_TYPE_EVENT,
    CARD_TYPE_UPGRADE,
    CLASSIFICATION_AGGRESSION,
    EFFECT_DEAL_DAMAGE,
    EFFECT_EXHAUST,
    LABEL_ATTACK,
    RESOURCE_MENTAL,
    TARGET_ENEMY,
    TARGET_UPGRADE_YOU_CONTROL,
    TRAIT_ATTACK,
    TRAIT_WEAPON,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {DealDamageEffect} from '../../src/effects/deal-damage-effect.js';
import {ExhaustEffect} from '../../src/effects/exhaust-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

describe('Lluvia de balas', () => {
    test('is in the shared Aggression collection and absent from every precon', async () => {
        const {aspects, heroes} = await loadCatalog();
        const cardConfig = aspects.find(({_id}) =>
            _id === 'aggression-lluvia-de-balas');

        assert.ok(cardConfig);
        assert.equal(cardConfig.aspect, CLASSIFICATION_AGGRESSION);
        assert.equal(cardConfig.order, 20026);
        assert.equal(cardConfig.card.type, CARD_TYPE_EVENT);
        assert.equal(cardConfig.card.params.name, 'Lluvia de balas');
        assert.equal(cardConfig.card.params.set, CLASSIFICATION_AGGRESSION);
        assert.equal(
            cardConfig.card.params.image,
            'aspect/aggression/events/20026.png'
        );
        assert.equal(cardConfig.card.params.cost, 2);
        assert.deepEqual(cardConfig.card.params.resources, [RESOURCE_MENTAL]);
        assert.deepEqual(cardConfig.card.params.traits, [TRAIT_ATTACK]);
        assert.equal(
            cardConfig.card.params.classification,
            CLASSIFICATION_AGGRESSION
        );

        const [abilityConfig] = cardConfig.card.params.abilities;
        assert.equal(abilityConfig.type, ABILITY_HERO_ACTION);
        assert.deepEqual(abilityConfig.params.labels, [LABEL_ATTACK]);
        assert.deepEqual(abilityConfig.params.arrow, {
            type: EFFECT_EXHAUST,
            params: {
                target: TARGET_UPGRADE_YOU_CONTROL,
                condition: {traits: TRAIT_WEAPON},
            },
        });
        assert.deepEqual(abilityConfig.params.effect, {
            type: EFFECT_DEAL_DAMAGE,
            params: {
                target: TARGET_ENEMY,
                damage: 5,
            },
        });

        const preconIds = heroes.flatMap(({config}) =>
            config.precon.flatMap(({cardRefs = []}) =>
                cardRefs.map(({id}) => id)
            )
        );
        assert.equal(preconIds.includes(cardConfig._id), false);
    });

    test('exhausts a controlled Weapon and deals 5 attack damage to an enemy', async () => {
        const {aspects, heroes} = await loadCatalog();
        const cardConfig = aspects.find(({_id}) =>
            _id === 'aggression-lluvia-de-balas');
        const heroConfig = heroes.find(({_id}) => _id === 'ant-man');
        const match = new Match({
            mc: {mcSocket: {send() {}}},
            name: 'aggression-lluvia-de-balas',
        });
        const matchFactory = new MatchFactory(match);
        const superhero = matchFactory.createSuperhero({
            ...heroConfig.config,
            cards: [],
            precon: [],
        });
        superhero.selectedSide = 1;
        const player = match.createPlayer({
            name: 'Player 1',
            initial: true,
            superhero,
        });
        player.initPlayer();

        const enemy = {
            id: 'target-enemy',
            damage: 0,
            isEnemy: true,
            isInPlay: true,
            isVillain: true,
            async getLife() {
                return 20 - this.damage;
            },
            placeDamage(damage) {
                this.damage += damage;
            },
            canBeAttacked() {
                return true;
            },
            async refresh() {},
        };
        match.scenario = {
            gameZone: {inPlayCards: []},
            villain: enemy,
        };

        const weapon = matchFactory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_UPGRADE,
            params: {
                name: 'Controlled Weapon',
                traits: [TRAIT_WEAPON],
            },
        }, {owner: player});
        player.addToGameZone(weapon);
        const nonWeaponUpgrade = matchFactory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_UPGRADE,
            params: {name: 'Controlled Upgrade'},
        }, {owner: player});
        player.addToGameZone(nonWeaponUpgrade);

        const event = matchFactory.cardsFactory.createGameCardFromConfig(
            cardConfig.card,
            {owner: player}
        );
        const [ability] = event.abilities;

        assert.ok(ability.arrow.cost instanceof ExhaustEffect);
        assert.equal(ability.arrow.cost.effectType, EFFECT_EXHAUST);
        assert.ok(ability.effect instanceof DealDamageEffect);
        assert.equal(ability.effect.effectType, EFFECT_DEAL_DAMAGE);
        assert.equal(ability.isAttack, true);
        assert.equal(typeof ability.effect.canRun, 'function');

        await ability.resolveAbility({card: event, match, player});

        assert.equal(weapon.exhausted, true);
        assert.equal(nonWeaponUpgrade.exhausted, false);
        assert.equal(enemy.damage, 5);
        assert.equal(ability.effect.dealtDamage, 5);
        assert.equal(ability.effect.isAttack, true);
        assert.equal(await ability.canRun({card: event, match, player}), false);
    });
});
