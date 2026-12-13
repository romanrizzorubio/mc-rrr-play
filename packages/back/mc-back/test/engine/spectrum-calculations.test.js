import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    CALC_ATTACK,
    CALC_STAGE,
    TARGET_VILLAIN,
} from 'mc-shared';
import {Calc} from '../../src/engine/calc.js';

describe('Spectrum precon calculations', () => {
    test('defaults a missing villain stage and caps the draw count', () => {
        const stage = new Calc({
            formula: CALC_STAGE,
            target: TARGET_VILLAIN,
            defaultValue: 1,
            max: 3,
        });

        assert.equal(stage.calculate({match: {villain: {}}}), 1);
        assert.equal(stage.calculate({match: {villain: {stage: 2}}}), 2);
        assert.equal(stage.calculate({match: {villain: {stage: 4}}}), 3);
    });

    test('totals the effective attack values of selected characters', async () => {
        const attack = new Calc({
            formula: CALC_ATTACK,
            target: 'allies',
        });
        const allies = [
            {getAttackValue: async () => 2},
            {getAttackValue: () => 3},
            {getAttackValue: () => 1},
        ];

        assert.equal(await attack.calculate({allies}), 6);
    });
});
