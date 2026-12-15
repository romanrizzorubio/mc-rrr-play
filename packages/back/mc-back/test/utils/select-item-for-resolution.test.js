import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {DIALOG_SELECT_CARD} from 'mc-shared';
import {selectItemForResolution} from '../../src/utils/select-item-for-resolution.js';

describe('selectItemForResolution', () => {
    test('keeps the card dialog and counter labels when more than five cards are selectable', async () => {
        const items = Array.from({length: 6}, (_, index) => ({
            id: `card-${index}`,
            name: `Card ${index}`,
            counters: index,
        }));
        let dialog;

        const selected = await selectItemForResolution({
            items,
            openDialog: async options => {
                dialog = options;

                return {selected: [{id: items[5].id}]};
            },
            targetPlayer: {},
            title: 'Elige una carta',
            getCard: item => item,
            getText: item => item.name,
            showCounters: true,
        });

        assert.equal(dialog.dialogType, DIALOG_SELECT_CARD);
        assert.equal(dialog.data.showCounters, true);
        assert.strictEqual(selected, items[5]);
    });
});
