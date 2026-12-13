import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {CARD_TYPE_ALLY} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';

describe('Kaluu Leadership Ally', () => {
    test('is marked as a unique ally', async () => {
        const {aspects} = await loadCatalog();
        const kaluu = aspects.find(({_id}) => _id === 'leadership-kaluu');

        assert.ok(kaluu);
        assert.equal(kaluu.card.type, CARD_TYPE_ALLY);
        assert.equal(kaluu.card.params.name, 'Kaluu');
        assert.equal(kaluu.card.params.unique, true);
    });
});
