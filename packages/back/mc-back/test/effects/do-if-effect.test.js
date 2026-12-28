import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {PLACE_IN_PLAY, TARGET_BY_TITLE} from 'mc-shared';
import {DoIfTargetEffect} from '../../src/effects/do-if-target-effect.js';
import {DoIfCardGameEffect} from '../../src/effects/do-if-card-game-effect.js';

describe('conditional effects', () => {
    test('filters title candidates with additional conditions', async () => {
        const cards = [
            {eligible: true, name: 'Mjolnir'},
            {eligible: false, name: 'Mjolnir'},
            {eligible: true, name: 'Thor'},
        ];
        let searchCondition;
        const match = {
            searchCards(condition) {
                searchCondition = condition;

                return cards;
            },
        };
        const effect = new DoIfTargetEffect({
            candidateTarget: TARGET_BY_TITLE,
            condition: {eligible: true},
            locations: [PLACE_IN_PLAY],
            match,
            title: 'Mjolnir',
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
