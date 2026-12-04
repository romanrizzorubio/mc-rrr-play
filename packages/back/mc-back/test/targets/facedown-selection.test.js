import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {TARGET_ALL_CARDS} from 'mc-shared';
import {Effect} from '../../src/effects/effect.js';
import {StunEffect} from '../../src/effects/stun-effect.js';
import {ToughEffect} from '../../src/effects/tough-effect.js';
import {FaceDown} from '../../src/model/match/facedown.js';
import {ValidTarget} from '../../src/targets/valid-target.js';

const createFaceDownCards = count => Array.from({length: count}, (_, index) =>
    new FaceDown({
        attached: {},
        card: {
            id: `hidden-card-${index}`,
            isEncounterCard: false,
            isPlayerCard: true,
            owner: {name: 'Player'},
        },
    }));

describe('Up-to target selection', () => {
    test('resolves distinct facedown cards and enforces its maximum', async () => {
        const faceDownCards = createFaceDownCards(4);
        const serialized = faceDownCards.map(card => card.toObj());
        const selectedIds = [
            serialized[0].id,
            serialized[2].id,
            serialized[3].id,
        ];
        let selectionDialog;
        const validTarget = new ValidTarget({
            match: {
                async openDialog(dialog) {
                    selectionDialog = dialog;
                    return {
                        selected: selectedIds.map(id => ({id})),
                    };
                },
            },
        });

        const selected = await validTarget.selectTarget({
            cards: faceDownCards,
            player: {},
            selectCount: 3,
            selectUpTo: true,
            target: TARGET_ALL_CARDS,
        });

        assert.equal(new Set(serialized.map(card => card.id)).size, 4);
        assert.equal(serialized.some(card => card.id.startsWith('hidden-card-')), false);
        assert.equal(serialized.some(card =>
            Object.hasOwn(card, 'name') || Object.hasOwn(card, 'image')), false);
        assert.deepEqual(selected, [
            faceDownCards[0],
            faceDownCards[2],
            faceDownCards[3],
        ]);
        assert.equal(selectionDialog.data.count, 3);
        assert.equal(selectionDialog.data.minCount, 1);
    });

    test('rejects an empty up-to selection', async () => {
        const faceDownCards = createFaceDownCards(2);
        let selectionDialog;
        const validTarget = new ValidTarget({
            match: {
                async openDialog(dialog) {
                    selectionDialog = dialog;
                    return {selected: []};
                },
            },
        });

        await assert.rejects(
            validTarget.selectTarget({
                cards: faceDownCards,
                player: {},
                selectCount: 3,
                selectUpTo: true,
                target: TARGET_ALL_CARDS,
            }),
            /La selección múltiple de objetivos no es válida/
        );
        assert.equal(selectionDialog.data.minCount, 1);
    });

    test('rejects more results than its configured maximum', async () => {
        const faceDownCards = createFaceDownCards(4);
        const validTarget = new ValidTarget({
            match: {
                async openDialog({data}) {
                    return {selected: data.cards};
                },
            },
        });

        await assert.rejects(
            validTarget.selectTarget({
                cards: faceDownCards,
                player: {},
                selectCount: 3,
                selectUpTo: true,
                target: TARGET_ALL_CARDS,
            }),
            /La selección múltiple de objetivos no es válida/
        );
    });

    test('does not allow up-to effects to run when no target can be selected', async () => {
        const match = {enemies: [], friends: [], inPlayCards: [], players: []};
        const params = {cards: [], match, player: {}};

        for (const EffectType of [Effect, StunEffect, ToughEffect]) {
            const effect = new EffectType({
                match,
                selectCount: 2,
                selectUpTo: true,
                target: TARGET_ALL_CARDS,
            });

            assert.equal(await effect.canRun(params), false);
        }
    });

    test('does not allow up-to effects with a zero maximum to run', async () => {
        const match = {enemies: [], friends: [], inPlayCards: [], players: []};
        const card = {abilities: [], id: 'card'};
        const effect = new Effect({
            match,
            selectCount: 0,
            selectUpTo: true,
            target: TARGET_ALL_CARDS,
        });

        assert.equal(await effect.canRun({
            cards: [card],
            match,
            player: {},
        }), false);
    });
});
