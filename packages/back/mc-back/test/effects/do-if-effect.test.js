import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {TARGET_CONDITION_CARD} from 'mc-shared';
import {DoIfTargetEffect} from '../../src/effects/do-if-target-effect.js';
import {DoIfCardGameEffect} from '../../src/effects/do-if-card-game-effect.js';

describe('conditional effects', () => {
    test('passes its condition to candidate target resolution', async () => {
        const cards = [
            {name: 'Mjolnir'},
            {name: 'Thor'},
        ];
        let searchCondition;
        const match = {
            searchCards(condition) {
                searchCondition = condition;

                return cards;
            },
        };
        const effect = new DoIfTargetEffect({
            candidateTarget: TARGET_CONDITION_CARD,
            condition: {name: 'Mjolnir'},
            match,
        });

        assert.deepEqual(await effect.getMatchingTargets({}), [cards[0]]);
        assert.deepEqual(searchCondition, {name: 'Mjolnir'});
    });

    test('a missing matching branch resolves without blocking the effect', async () => {
        let effectNotRuns = 0;
        const effectNot = {
            getEffectProperty() {
                return 'secondary';
            },
            setEffectProperty() {},
            async runEffect() {
                effectNotRuns++;
            },
        };
        const effect = new DoIfCardGameEffect({
            condition: {name: 'M.O.D.O.K.'},
            effectNot,
            match: {
                searchCard() {
                    return {name: 'M.O.D.O.K.'};
                },
            },
        });

        assert.equal(effect.getEffectProperty('title', {}), undefined);
        effect.setEffectProperty('title', 'primary', {});
        await effect.execute({});

        assert.equal(effectNotRuns, 0);
    });
});
