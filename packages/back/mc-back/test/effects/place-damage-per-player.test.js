import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {PlaceDamageEffect} from '../../src/effects/place-damage-effect.js';

describe('PlaceDamageEffect per-player damage', () => {
    test('scales a per-player amount before placing damage', async () => {
        const target = {
            damage: 0,
            placeDamage(amount) {
                this.damage += amount;
            },
            async refresh() {},
        };
        const effect = new PlaceDamageEffect({
            match: {numPlayers: 2},
            selectedTarget: target,
            damage: [6, true],
        });

        await effect.execute({});

        assert.equal(target.damage, 12);
        assert.equal(effect.placedDamage, 12);
    });
});
