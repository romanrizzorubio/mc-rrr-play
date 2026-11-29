import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {describe, test} from 'node:test';

import {
    ABILITY_HERO_RESPONSE,
    CARD_TYPE_ALLY,
    CARD_TYPE_EVENT,
    CARD_TYPE_RESOURCE,
    CLASSIFICATION_PROTECTION,
    DIALOG_PAY_COST,
    EFFECT_TOUGH,
    RESOURCE_PHYSICAL,
    TARGET_ALL_CHARACTERS,
    TARGET_SOURCE,
    TRAIT_AVENGER,
    TRAIT_GUARDIAN,
    TRAIT_SKILL,
    TRIGGER_CHARACTER_TAKES_DAMAGE,
} from 'mc-shared';
import {MongoDataStore} from '../../../mc-data/index.js';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {HeroResponseAbility} from '../../src/abilities/response/hero-response-ability.js';
import {EnemyAttackEffect} from '../../src/effects/enemy-attack-effect.js';
import {TakeDamageEffect} from '../../src/effects/take-damage-effect.js';
import {ToughEffect} from '../../src/effects/tough-effect.js';
import {checkCondition} from '../../src/engine/utils.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {
    TriggersFactory
} from '../../src/factory/triggers/triggers-factory.js';
import {Match} from '../../src/model/match/match.js';

describe('Ignorar las heridas', () => {
    const createContext = async () => {
        const catalog = await loadCatalog();
        const definition = catalog.aspects.find(({_id}) =>
            _id === 'protection-ignorar-las-heridas');
        const drax = catalog.heroes.find(({_id}) => _id === 'drax');
        const rhino = catalog.scenarios.find(({_id}) => _id === 'rhino');
        const match = new Match({
            mc: {mcSocket: {send() {}}},
            name: 'protection-ignorar-las-heridas',
        });
        match.openDialog = async dialog => ({
            selected: dialog.data?.cards?.[0] ??
                dialog.data?.options?.[0] ??
                {id: '0'},
        });
        match.persist = async () => {};
        match.refresh = async () => {};

        const factory = new MatchFactory(match);
        const superhero = factory.createSuperhero({
            ...drax.config,
            cards: [],
            precon: [],
            nemesis: [],
            obligation: undefined,
        });
        superhero.selectedSide = 1;
        const player = match.createPlayer({
            name: 'Drax',
            superhero,
            initial: true,
        });
        player.initPlayer();
        match.currentPlayer = player;
        match.scenario = await factory.createScenario({
            ...rhino.config,
            sets: [],
            defaultSets: [],
            cards: [],
        });
        await match.scenario.initScenario([], false);
        match.phase = 'hero';
        match.playing = true;

        const ally = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Aliado de prueba',
                traits: [TRAIT_AVENGER],
                cost: 1,
                hitPoints: 2,
                attack: 1,
                thwart: 1,
            },
        }, {owner: player});
        ally.refresh = async () => {};
        player.addToGameZone(ally);

        const event = factory.cardsFactory.createGameCardFromConfig(
            definition.card,
            {owner: player},
        );
        event.refresh = async () => {};
        player.hand.addCard(event);
        const resource = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_RESOURCE,
            params: {
                name: 'Recurso físico de prueba',
                resources: [RESOURCE_PHYSICAL],
            },
        }, {owner: player});
        player.hand.addCard(resource);
        match.openDialog = async dialog => {
            if (dialog.dialogType === DIALOG_PAY_COST) {
                return {
                    paid: {
                        generators: [],
                        hand: [{id: resource.id}],
                    },
                    resources: [RESOURCE_PHYSICAL],
                };
            }

            return {
                selected: dialog.data?.cards?.[0] ??
                    dialog.data?.options?.[0] ??
                    {id: '0'},
            };
        };

        return {ally, catalog, definition, event, factory, match, player};
    };

    test('is in the Protection collection, has its image, and is absent from every precon', async () => {
        const catalog = await loadCatalog();
        const definition = catalog.aspects.find(({_id}) =>
            _id === 'protection-ignorar-las-heridas');

        assert.ok(definition);
        assert.equal(definition.aspect, CLASSIFICATION_PROTECTION);
        assert.equal(definition.order, 20028);
        assert.equal(definition.card.type, CARD_TYPE_EVENT);
        assert.equal(definition.card.params.name, 'Ignorar las heridas');
        assert.equal(
            definition.card.params.image,
            'aspect/protection/events/20028.png',
        );
        assert.deepEqual(definition.card.params.traits, [TRAIT_SKILL]);
        assert.equal(definition.card.params.cost, 1);
        assert.deepEqual(
            definition.card.params.resources,
            [RESOURCE_PHYSICAL],
        );
        assert.equal(
            definition.card.params.classification,
            CLASSIFICATION_PROTECTION,
        );
        assert.equal(
            (await stat(new URL(
                `../../../../front/mc-static/src/assets/images/cards/${definition.card.params.image}`,
                import.meta.url,
            ))).isFile(),
            true,
        );

        const preconIds = catalog.heroes.flatMap(({config}) =>
            (config.precon ?? []).flatMap(({cardRefs = []}) =>
                cardRefs.map(({id}) => id),
            ),
        );
        assert.equal(preconIds.includes(definition._id), false);

        const hero = catalog.heroes.find(({_id}) => _id === 'drax');
        const store = new MongoDataStore();
        store.database = {
            collection(name) {
                return {
                    findOne: async () => name === 'heroes' ? hero : null,
                    find: () => ({
                        sort() {
                            return this;
                        },
                        toArray: async () => catalog.aspects,
                    }),
                };
            },
        };
        const deckEditorCatalog = await store.getDeckEditorCatalog('drax');

        assert.ok(deckEditorCatalog.cards.some(({id, name}) =>
            id === definition._id && name === 'Ignorar las heridas',
        ));
    });

    test('gives the damaged Guardian character Tough after an attack', async () => {
        const {ally, definition, event, match, player} = await createContext();
        const [ability] = event.abilities;
        const [abilityConfig] = definition.card.params.abilities;
        const trigger = new TriggersFactory(match).createTrigger({
            ability,
            card: event,
            triggerParams: ability.triggerParams,
            type: ability.trigger,
        });
        const attacker = new EnemyAttackEffect({
            enemy: match.scenario.villain,
            match,
            selectedTarget: player,
        });
        const createDamageEffect = ({
            damage = 1,
            isAttack = true,
            target = ally,
        } = {}) => new TakeDamageEffect({
            ...(isAttack ? {activation: attacker.activation} : {}),
            damage,
            isAttack,
            match,
            selectedTarget: target,
        });
        const getDamageParams = damageEffect =>
            damageEffect.getTriggersParams({match, player});

        assert.equal(abilityConfig.type, ABILITY_HERO_RESPONSE);
        assert.equal(ability.trigger, TRIGGER_CHARACTER_TAKES_DAMAGE);
        assert.deepEqual(ability.triggerParams, {
            target: TARGET_ALL_CHARACTERS,
        });
        assert.deepEqual(ability.condition, {
            'effect.isAttack': true,
            'triggeredTargetCharacter.traits': TRAIT_GUARDIAN,
        });
        assert.ok(ability instanceof HeroResponseAbility);
        assert.ok(ability.effect instanceof ToughEffect);
        assert.equal(ability.effect.effectType, EFFECT_TOUGH);
        assert.equal(ability.effect.target, TARGET_SOURCE);
        assert.equal(ability.effect.source, 'triggeredTargetCharacter');
        assert.equal(typeof ability.effect.canRun, 'function');

        const ordinaryAttack = createDamageEffect();
        assert.equal(await trigger.canTrigger(getDamageParams(ordinaryAttack)), false);

        const traitSource = {isInPlay: true};
        ally.addTraitModifier(traitSource, ability, TRAIT_GUARDIAN, {});
        assert.ok((await ally.getEffectiveTraits({player})).includes(TRAIT_GUARDIAN));

        const nonAttackDamage = createDamageEffect({isAttack: false});
        assert.equal(await trigger.canTrigger(getDamageParams(nonAttackDamage)), false);
        const zeroDamageAttack = createDamageEffect({damage: 0});
        assert.equal(await trigger.canTrigger(getDamageParams(zeroDamageAttack)), false);
        assert.equal(await trigger.canTrigger(getDamageParams(ordinaryAttack)), true);

        await ordinaryAttack.runEffect({match, player});

        assert.equal(ally.damage, 1);
        assert.equal(ally.isTough, true);
        assert.equal(player.hand.cards.includes(event), false);
    });

    test('targets the Guardian superhero when the damage target is a player', async () => {
        const {definition, event, match, player} = await createContext();
        const [ability] = event.abilities;
        const [abilityConfig] = definition.card.params.abilities;
        const superhero = player.superhero.currentSide;
        superhero.refresh = async () => {};
        superhero.extraTraits.push(TRAIT_GUARDIAN);
        const damageEffect = new TakeDamageEffect({
            damage: 1,
            isAttack: true,
            match,
            selectedTarget: player,
        });
        const damageParams = {
            ...damageEffect.getTriggersParams({match, player}),
            triggeredTarget: player,
            triggeredTargetCharacter: superhero,
        };

        assert.equal(
            abilityConfig.params.condition['triggeredTargetCharacter.traits'],
            TRAIT_GUARDIAN,
        );
        assert.equal(damageParams.triggeredTarget, player);
        assert.equal(damageParams.triggeredTargetCharacter, superhero);
        assert.equal(checkCondition(damageParams, ability.condition), true);

        const [target] = ability.effect.getValidTarget(damageParams);

        assert.equal(target, superhero);
        ability.effect.selectedTarget = target;
        ability.effect.execute(damageParams);

        assert.equal(superhero.isTough, true);
    });
});
