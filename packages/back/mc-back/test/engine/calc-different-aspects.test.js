import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    CALC_DIFFERENT_ASPECTS,
    CLASSIFICATION_AGGRESSION,
    CLASSIFICATION_BASIC,
    CLASSIFICATION_JUSTICE,
    CLASSIFICATION_LEADERSHIP,
    CLASSIFICATION_POOL,
    CLASSIFICATION_PROTECTION,
} from 'mc-shared';
import {Calc} from '../../src/engine/calc.js';

describe('CALC_DIFFERENT_ASPECTS', () => {
    test('counts only distinct Aggression, Justice, Leadership, and Protection cards', () => {
        const calc = new Calc({
            formula: CALC_DIFFERENT_ASPECTS,
            target: 'effects.0.cards',
        });

        assert.equal(calc.calculate({
            effects: [{
                cards: [
                    {classification: CLASSIFICATION_AGGRESSION},
                    {classification: [
                        CLASSIFICATION_AGGRESSION,
                        CLASSIFICATION_JUSTICE,
                    ]},
                    {classification: CLASSIFICATION_LEADERSHIP},
                    {classification: CLASSIFICATION_PROTECTION},
                    {classification: CLASSIFICATION_POOL},
                    {classification: CLASSIFICATION_BASIC},
                ],
            }],
        }), 4);
    });

    test('counts aspects on runtime game cards', () => {
        const calc = new Calc({
            formula: CALC_DIFFERENT_ASPECTS,
            target: 'effects.0.cards',
        });

        assert.equal(calc.calculate({
            effects: [{
                cards: [
                    {card: {classification: CLASSIFICATION_AGGRESSION}},
                    {card: {classification: [
                        CLASSIFICATION_AGGRESSION,
                        CLASSIFICATION_JUSTICE,
                    ]}},
                    {card: {classification: CLASSIFICATION_LEADERSHIP}},
                    {card: {classification: CLASSIFICATION_POOL}},
                    {card: {classification: CLASSIFICATION_BASIC}},
                ],
            }],
        }), 3);
    });

    test('rejects missing lists and malformed card classifications', () => {
        const calc = new Calc({
            formula: CALC_DIFFERENT_ASPECTS,
            target: 'cards',
        });

        assert.throws(() => calc.calculate({}), {
            message: 'CALC_DIFFERENT_ASPECTS requiere que "cards" resuelva a una lista.',
        });
        assert.throws(() => calc.calculate({cards: [{}]}), {
            message: 'CALC_DIFFERENT_ASPECTS requiere cartas con clasificación en "cards".',
        });
    });
});
