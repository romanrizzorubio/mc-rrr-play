import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    PLACE_IN_PLAY,
    TARGET_ALL_CARDS,
    TARGET_ALL_CHARACTERS,
    TARGET_ALL_UPGRADES_YOU_CONTROL,
    TARGET_BY_TITLE,
    TARGET_PARENT,
    TARGET_UPGRADE_YOU_CONTROL,
    TARGET_YOU,
} from 'mc-shared';
import {SimultaneousEffect} from '../../src/effects/simultaneous-effect.js';
import {Effect} from '../../src/effects/effect.js';
import {getEffectTargetEntries} from '../../src/utils/effect-targets.js';

const createCard = (id, {
    isEncounterCard = false,
    name = 'Spiderwoman',
    set = 'Spiderwoman',
} = {}) => ({
    abilities: [],
    id,
    isEncounterCard,
    isInPlay: true,
    isPlayerCard: !isEncounterCard,
    name,
    set,
});

const createSourceCard = () => {
    const superhero = createCard('spiderwoman-hero');
    const sourceCard = createCard('planeo-controlado', {
        name: 'Planeo controlado',
    });
    sourceCard.owner = {superhero};

    return sourceCard;
};

describe('Referential ability targets', () => {
    test('keeps all matches from the highest available reference tier', () => {
        const sourceCard = createSourceCard();
        const spiderwoman = createCard('spiderwoman');
        const secondSpiderwoman = createCard('second-spiderwoman');
        const unrelatedSpiderwoman = createCard('unrelated-spiderwoman', {
            set: 'aggression',
        });
        const spidergirl = createCard('spidergirl', {name: 'Spidergirl'});
        const encounterSpiderwoman = createCard('encounter-spiderwoman', {
            isEncounterCard: true,
            set: 'Standard',
        });
        const match = {
            enemies: [encounterSpiderwoman],
            friends: [
                spiderwoman,
                secondSpiderwoman,
                unrelatedSpiderwoman,
                spidergirl,
            ],
            players: [],
        };
        const effect = new Effect({
            ability: {card: sourceCard},
            condition: {name: 'Spiderwoman'},
            match,
            target: TARGET_ALL_CHARACTERS,
        });

        assert.deepEqual(effect.getValidTarget({match, player: {}}), [
            spiderwoman,
            secondSpiderwoman,
        ]);
    });

    test('falls back to the source card category when no associated-set match exists', () => {
        const sourceCard = createSourceCard();
        const playerSpiderwoman = createCard('player-spiderwoman', {
            set: 'basic',
        });
        const encounterSpiderwoman = createCard('encounter-spiderwoman', {
            isEncounterCard: true,
            set: 'Standard',
        });
        const match = {
            enemies: [encounterSpiderwoman],
            friends: [playerSpiderwoman],
            players: [],
        };
        const effect = new Effect({
            ability: {card: sourceCard},
            condition: {name: 'Spiderwoman'},
            match,
            target: TARGET_ALL_CHARACTERS,
        });

        assert.deepEqual(effect.getValidTarget({match, player: {}}), [
            playerSpiderwoman,
        ]);
    });

    test('the source card outranks cards from its associated set', () => {
        const sourceCard = createCard('spiderwoman', {
            name: 'Spiderwoman',
        });
        sourceCard.owner = {superhero: createCard('spiderwoman-hero')};
        const sameSetCard = createCard('same-set-spiderwoman');
        const effect = new Effect({
            ability: {card: sourceCard},
            condition: {name: 'Spiderwoman'},
            match: {},
            target: TARGET_ALL_CARDS,
        });

        assert.deepEqual(effect.getValidTarget({
            cards: [sameSetCard, sourceCard],
            match: {},
            player: {},
        }), [sourceCard]);
    });

    test('TARGET_BY_TITLE applies referential priority across scenario zones', () => {
        const sourceCard = createCard('ship-command-source', {
            isEncounterCard: true,
            name: 'Órdenes de la nave',
            set: 'ship-command',
        });
        const actor = {id: 'actor'};
        const otherPlayer = {id: 'other-player'};
        const localMilano = createCard('local-milano', {
            isEncounterCard: true,
            name: 'Milano',
            set: 'Standard',
        });
        localMilano.card = {name: 'Milano', set: 'Standard'};
        const localZone = {
            cards: [localMilano],
            players: [actor],
        };
        const remoteMilano = createCard('remote-milano', {
            isEncounterCard: true,
            name: 'Milano',
            set: 'ship-command',
        });
        remoteMilano.card = {name: 'Milano', set: 'ship-command'};
        const sharedMilano = createCard('shared-milano', {
            isEncounterCard: true,
            name: 'Milano',
            set: 'ship-command',
        });
        sharedMilano.card = {name: 'Milano', set: 'ship-command'};
        const remoteZone = {
            cards: [remoteMilano],
            players: [otherPlayer],
        };
        const sharedZone = {cards: [sharedMilano], players: []};
        const scenario = {
            separatePlayAreas: true,
            zones: [localZone, remoteZone, sharedZone],
        };
        actor.scenarioZone = localZone;
        otherPlayer.scenarioZone = remoteZone;
        const match = {
            players: [actor, otherPlayer],
            scenario,
            searchCards(condition, player) {
                const zones = player ?
                    [player.scenarioZone] :
                    scenario.zones;

                return zones.flatMap(zone => zone.cards.filter(card =>
                    card.name === condition.name ||
                    card.card?.name === condition['card.name']));
            },
        };
        const effect = new Effect({
            ability: {card: sourceCard},
            locations: [PLACE_IN_PLAY],
            match,
            target: TARGET_BY_TITLE,
            title: 'Milano',
        });

        assert.deepEqual(effect.getValidTarget({match, player: actor}), [
            remoteMilano,
            sharedMilano,
        ]);

        const preselectedEffect = new Effect({
            ability: {card: sourceCard},
            locations: [PLACE_IN_PLAY],
            match,
            selectedTarget: localMilano,
            target: TARGET_BY_TITLE,
            title: 'Milano',
        });
        assert.deepEqual(
            preselectedEffect.getValidTarget({match, player: actor}),
            []
        );
    });

    test('keeps named controlled upgrade targets scoped to the acting player in separate zones', () => {
        const sourceCard = createCard('spectrum-source', {
            name: 'Estallido gamma',
            set: 'spectrum',
        });
        sourceCard.owner = {
            superhero: createCard('spectrum-hero', {set: 'spectrum'}),
        };
        const gamma = createCard('gamma', {
            name: 'Gamma',
            set: 'spectrum',
        });
        const remoteGamma = createCard('remote-gamma', {
            name: 'Gamma',
            set: 'spectrum',
        });
        const player = {id: 'player', upgrades: [gamma]};
        const otherPlayer = {id: 'other-player', upgrades: [remoteGamma]};
        const localZone = {players: [player]};
        const remoteZone = {players: [otherPlayer]};
        player.scenarioZone = localZone;
        otherPlayer.scenarioZone = remoteZone;
        const match = {
            players: [player, otherPlayer],
            scenario: {
                separatePlayAreas: true,
                zones: [localZone, remoteZone],
            },
        };

        for (const target of [
            TARGET_UPGRADE_YOU_CONTROL,
            TARGET_ALL_UPGRADES_YOU_CONTROL,
        ]) {
            const effect = new Effect({
                ability: {card: sourceCard},
                condition: {name: 'Gamma'},
                match,
                target,
            });

            assert.deepEqual(effect.getValidTarget({match, player}), [gamma]);
        }
    });

    test('selectFrom keeps only targets in the highest reference tier', async () => {
        const sourceCard = createSourceCard();
        const spiderwoman = createCard('spiderwoman');
        const unrelatedSpiderwoman = createCard('unrelated-spiderwoman', {
            set: 'aggression',
        });
        const effect = new Effect({
            ability: {card: sourceCard},
            condition: {name: 'Spiderwoman'},
            match: {},
            target: TARGET_ALL_CHARACTERS,
        });

        const selected = await effect.validTarget.selectFrom(
            [unrelatedSpiderwoman, spiderwoman],
            {match: {}, player: {}},
        );

        assert.strictEqual(selected, spiderwoman);
    });

    test('rejects a preselected target below the highest reference tier', () => {
        const sourceCard = createSourceCard();
        const spiderwoman = createCard('spiderwoman');
        const unrelatedSpiderwoman = createCard('unrelated-spiderwoman', {
            set: 'aggression',
        });
        const match = {
            enemies: [],
            friends: [spiderwoman, unrelatedSpiderwoman],
            players: [],
        };
        const effect = new Effect({
            ability: {card: sourceCard},
            condition: {name: 'Spiderwoman'},
            match,
            target: TARGET_ALL_CHARACTERS,
            selectedTarget: unrelatedSpiderwoman,
        });

        assert.deepEqual(effect.getValidTarget({
            fixedPreselectedTarget: true,
            match,
            player: {},
        }), []);
    });

    test('preserves player targets when a condition name filters cards in hand', () => {
        const sourceCard = createCard('thor-obligation', {
            isEncounterCard: true,
            name: 'La ira de Odín',
            set: 'Thor',
        });
        const player = {
            id: 'thor',
            isPlayer: true,
            isSuperhero: true,
            name: 'Thor',
        };
        const match = {};
        const effect = new Effect({
            ability: {card: sourceCard},
            condition: {name: 'Mjolnir'},
            match,
            target: TARGET_YOU,
        });

        assert.deepEqual(effect.getValidTarget({match, player}), [player]);
    });

    test('resolves TARGET_PARENT through simultaneous child effects', async () => {
        const sourceCard = createSourceCard();
        const spiderwoman = createCard('spiderwoman');
        const captainMarvel = createCard('captain-marvel', {
            name: 'Capitana Marvel',
            set: 'basic',
        });
        const match = {
            enemies: [],
            friends: [spiderwoman, captainMarvel],
            players: [],
        };
        const group = new SimultaneousEffect({
            condition: {name: 'Spiderwoman'},
            effects: [
                new Effect({match, target: TARGET_PARENT}),
                new Effect({match, target: TARGET_PARENT}),
            ],
            match,
            target: TARGET_ALL_CHARACTERS,
        });
        group.ability = {card: sourceCard};

        const entries = await getEffectTargetEntries(group, {
            match,
            player: {},
        });

        assert.deepEqual(entries.map(({targets}) =>
            targets.flat(Infinity)), [
            [spiderwoman],
            [spiderwoman],
            [spiderwoman],
        ]);
        assert.equal(await group.canRun({match, player: {}}), true);
    });

    test('revalidates a preselected TARGET_PARENT against its parent candidates', () => {
        const spiderwoman = createCard('spiderwoman');
        const captainMarvel = createCard('captain-marvel', {
            name: 'Capitana Marvel',
            set: 'basic',
        });
        const effect = new Effect({
            match: {},
            selectedTarget: captainMarvel,
            target: TARGET_PARENT,
        });

        assert.deepEqual(effect.getValidTarget({
            match: {},
            parentTargets: [spiderwoman],
            player: {},
        }), []);
    });
});
