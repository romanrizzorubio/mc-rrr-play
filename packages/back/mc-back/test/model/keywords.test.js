import assert from 'node:assert/strict';
import {describe, test} from 'node:test';
import {
    KEYWORD_FORM,
    KEYWORD_HINT,
    KEYWORD_INCITE,
    KEYWORD_RETALIATE,
    KEYWORD_USES,
} from 'mc-shared';

import {AddKeywordEffect} from '../../src/effects/add-keyword-effect.js';
import {Keywords} from '../../src/model/commons/keywords.js';

describe('keywords', () => {
    test('form keyword requires a non-empty identity name string', () => {
        const keywords = new Keywords({
            [KEYWORD_FORM]: 'energy',
        });

        assert.equal(keywords.form, 'energy');
        assert.equal(new Keywords().form, undefined);
        assert.throws(() => new Keywords({
            [KEYWORD_FORM]: true,
        }), /non-empty identity name string/);
        assert.throws(() => new Keywords({
            [KEYWORD_FORM]: false,
        }), /non-empty identity name string/);
        assert.throws(() => new Keywords({
            [KEYWORD_FORM]: '  ',
        }), /non-empty identity name string/);
    });

    test('numeric keyword values support per-player scaling consistently', () => {
        const match = {numPlayers: 3};
        const keywords = new Keywords({
            [KEYWORD_HINT]: [2, true],
            [KEYWORD_INCITE]: [1, true],
            match,
            [KEYWORD_RETALIATE]: [1, true],
            [KEYWORD_USES]: [2, true],
        });

        assert.equal(keywords.hint, 6);
        assert.equal(keywords.incite, 3);
        assert.equal(keywords.retaliate, 3);
        assert.equal(keywords.uses, 6);

        match.numPlayers = 2;
        assert.equal(keywords.incite, 2);
        assert.equal(keywords.uses, 4);
    });

    test('numeric keyword values without per-player scaling remain unchanged', () => {
        const keywords = new Keywords({
            match: {numPlayers: 4},
            [KEYWORD_INCITE]: [2, false],
            [KEYWORD_RETALIATE]: 1,
            [KEYWORD_USES]: 3,
        });

        assert.equal(keywords.incite, 2);
        assert.equal(keywords.retaliate, 1);
        assert.equal(keywords.uses, 3);
    });

    test('numeric keyword values support fixed and per-player amounts', () => {
        const match = {numPlayers: 2};
        const keywords = new Keywords({
            match,
            [KEYWORD_USES]: {fixed: 1, perPlayer: 1},
        });

        assert.equal(keywords.uses, 3);

        match.numPlayers = 1;
        assert.equal(keywords.uses, 2);
    });

    test('AddKeywordEffect resolves per-player values for numeric keyword modifiers', async () => {
        const match = {numPlayers: 3};
        const source = {isInPlay: true};
        const target = {
            isCard: true,
            async refresh() {},
            addKeywordModifier(_source, _ability, keyword) {
                this.modifiedKeywords = keyword;
            },
        };
        const ability = {card: source};
        const effect = new AddKeywordEffect({
            ability,
            keyword: {
                [KEYWORD_INCITE]: [1, true],
                [KEYWORD_RETALIATE]: [2, true],
            },
            match,
            selectedTarget: target,
        });

        await effect.execute({});

        assert.deepEqual(target.modifiedKeywords, {
            [KEYWORD_INCITE]: 3,
            [KEYWORD_RETALIATE]: 6,
        });
    });

    test('per-player numeric keywords require a valid match player count', () => {
        const keywords = new Keywords({[KEYWORD_USES]: [2, true]});

        assert.throws(() => keywords.uses, /valid player count/);
    });
});
