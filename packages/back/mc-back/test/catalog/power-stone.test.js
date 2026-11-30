import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_FORCED_RESPONSE,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_MINION,
    DIALOG_USE_CARD,
    EFFECT_ATTACH,
    TARGET_ATTACKER,
    TARGET_ATTACHED,
    TARGET_VILLAIN,
    TRAIT_INFINITY_STONE,
    TRIGGER_CHARACTER_TAKES_DAMAGE,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import captainAmerica from '../../../mc-data/seed/catalog/heroes/captain-america.js';
import powerStone from '../../../mc-data/seed/catalog/sets/power-stone.js';
import rhino from '../../../mc-data/seed/catalog/scenarios/rhino.js';
import {Attack} from '../../src/activations/attack.js';
import {DealDamageEffect} from '../../src/effects/deal-damage-effect.js';
import {EngageEffect} from '../../src/effects/engage-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';
import {getVillainFor} from '../../src/utils/match-zone-utils.js';

describe('Gema del poder modular set', () => {
    const createGame = async () => {
        const match = new Match({
            name: 'power-stone-test',
            mc: {mcSocket: {send() {}}},
        });
        match.persist = async () => {};
        match.refresh = async () => {};
        match.openDialog = async dialog => dialog.dialogType === DIALOG_USE_CARD ?
            {selected: dialog.data.cards[0]} :
            {};

        const factory = new MatchFactory(match);
        const player = match.createPlayer({
            name: 'Captain America',
            userId: 'captain-america',
            initial: true,
            superhero: factory.createSuperhero({
                ...captainAmerica.config,
                cards: [],
                precon: [],
                nemesis: [],
                obligation: undefined,
            }),
        });
        await player.initPlayer();
        player.superhero.selectedSide = 1;
        match.currentPlayer = player;
        match.scenario = await factory.createScenario({
            ...rhino.config,
            sets: [],
            defaultSets: [],
            cards: [],
        });
        await match.scenario.initScenario([], false);

        const gem = factory.cardsFactory.createGameCardFromConfig(
            powerStone.config.cards[0].card,
            {owner: match.scenario},
        );
        match.scenario.deck.cards.push(gem);
        await match.resolveSetupDecks();

        return {factory, gem, match, player, villain: getVillainFor(match, player)};
    };

    const dealDamage = async ({
        character,
        damage,
        isAttack = false,
        keywords,
        match,
        player,
        target,
    }) => {
        const effect = new DealDamageEffect({
            character,
            damage,
            isAttack,
            keywords,
            match,
            selectedTarget: target,
        });
        if (isAttack) {
            effect.activation = new Attack({effect});
        }

        await effect.runEffect({match, player});

        return effect;
    };

    test('registers the unique permanent setup card and its printed values', async () => {
        const {sets} = await loadCatalog();
        const set = sets.find(({_id}) => _id === powerStone._id);
        assert.ok(set);

        const entry = set.config.cards[0];
        const {card} = entry;

        assert.equal(set._id, powerStone._id);
        assert.equal(set.config.name, 'Gema del poder');
        assert.equal(entry.count, 1);
        assert.equal(card.type, CARD_TYPE_ATTACHMENT);
        assert.equal(card.params.name, 'Gema del Poder');
        assert.equal(card.params.set, powerStone._id);
        assert.equal(card.params.image, 'sets/power-stone/16149.png');
        assert.equal(card.params.unique, true);
        assert.deepEqual(card.params.traits, [TRAIT_INFINITY_STONE]);
        assert.deepEqual(card.params.keywords, {
            permanent: true,
            setup: true,
        });
        assert.equal(card.params.attack, 1);
        assert.equal(card.params.scheme, 1);
        assert.equal(card.params.attach, TARGET_VILLAIN);
        assert.equal(card.params.boost, 0);

        assert.equal(card.params.abilities.length, 1);
        const [transfer] = card.params.abilities;
        assert.equal(transfer.type, ABILITY_FORCED_RESPONSE);
        assert.equal(transfer.params.trigger, TRIGGER_CHARACTER_TAKES_DAMAGE);
        assert.deepEqual(transfer.params.triggerParams, {
            target: TARGET_ATTACHED,
        });
        assert.deepEqual(transfer.params.condition, [
            {
                'effect.isAttack': true,
                'attack.character.isHero': true,
                triggeredTargetDamage: '>2',
            },
            {
                'effect.isAttack': true,
                'attack.character.isVillain': true,
                triggeredTargetDamage: '>2',
            },
        ]);
        assert.equal(transfer.params.effect.type, EFFECT_ATTACH);
        assert.equal(transfer.params.effect.params.target, TARGET_ATTACKER);
    });

    test('starts on the villain, moves on three attack damage including Overkill, and follows a villain attack back', async () => {
        const {factory, gem, match, player, villain} = await createGame();
        assert.ok(villain);
        for (const ability of gem.abilities) {
            assert.ok(ability.effect);
            assert.equal(Array.isArray(ability.effect), false);
            assert.equal(typeof ability.effect.canRun, 'function');
        }
        assert.strictEqual(gem.attachedTo, villain);
        assert.ok(villain.attached.includes(gem));
        assert.equal(match.scenario.deck.cards.includes(gem), false);

        const villainAttack = await villain.getAttackValue({match, player});
        const villainScheme = await villain.getSchemeValue({match, player});
        assert.equal(villainAttack, villain.card.attack + 1);
        assert.equal(villainScheme, villain.card.scheme + 1);
        gem.printedTextBlank = true;
        assert.equal(await villain.getAttackValue({match, player}), villainAttack);
        assert.equal(await villain.getSchemeValue({match, player}), villainScheme);
        gem.printedTextBlank = false;

        villain.setTough();
        await dealDamage({
            character: player.superhero,
            damage: 3,
            isAttack: true,
            match,
            player,
            target: villain,
        });
        assert.equal(villain.tough, 0);
        assert.strictEqual(gem.attachedTo, villain);

        await dealDamage({
            character: player.superhero,
            damage: 2,
            isAttack: true,
            match,
            player,
            target: villain,
        });
        assert.strictEqual(gem.attachedTo, villain);

        await dealDamage({
            character: player.superhero,
            damage: 3,
            match,
            player,
            target: villain,
        });
        assert.strictEqual(gem.attachedTo, villain);

        const minion = factory.cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_MINION,
            params: {
                name: 'Esbirro de prueba',
                attack: 1,
                scheme: 1,
                hitPoints: 1,
            },
        }, {owner: match.scenario});
        await new EngageEffect({
            card: minion,
            controller: match.scenario,
            match,
            selectedTarget: player,
        }).runEffect({match, player});

        const heroAttack = await player.superhero.getAttackValue({match, player});
        const heroThwart = await player.superhero.getThwartValue({match, player});
        const villainDamageBeforeOverkill = villain.damage;

        await dealDamage({
            character: player.superhero,
            damage: 4,
            isAttack: true,
            keywords: {overkill: true},
            match,
            player,
            target: minion,
        });
        assert.equal(villain.damage, villainDamageBeforeOverkill + 3);
        assert.equal(villain.damage, villainDamageBeforeOverkill + 3);
        assert.strictEqual(gem.attachedTo, player.superhero);
        assert.equal(villain.attached.includes(gem), false);
        assert.ok(player.superhero.attached.includes(gem));
        assert.equal(gem.isInPlay, true);
        assert.equal(await player.superhero.getAttackValue({match, player}), heroAttack + 1);
        assert.equal(await player.superhero.getThwartValue({match, player}), heroThwart + 1);
        gem.printedTextBlank = true;
        assert.equal(await player.superhero.getAttackValue({match, player}), heroAttack + 1);
        assert.equal(await player.superhero.getThwartValue({match, player}), heroThwart + 1);
        gem.printedTextBlank = false;

        await dealDamage({
            character: villain,
            damage: 3,
            isAttack: true,
            match,
            player,
            target: player.superhero,
        });

        assert.strictEqual(gem.attachedTo, villain);
        assert.equal(player.superhero.attached.includes(gem), false);
        assert.ok(villain.attached.includes(gem));
        assert.equal(await player.superhero.getAttackValue({match, player}), heroAttack);
        assert.equal(await player.superhero.getThwartValue({match, player}), heroThwart);
    });
});
