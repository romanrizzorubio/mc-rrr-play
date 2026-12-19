import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {MongoDataStore} from '../index.js';

describe('hero list precon aspect metadata', () => {
    test('returns every selected precon aspect for multi-aspect heroes', async () => {
        const storedHeroes = [
            {
                _id: 'hero-with-precon',
                name: 'Héroe',
                folder: 'hero',
                config: {
                    precon: [
                        {aspect: 'basic'},
                        {aspect: 'leadership'},
                    ],
                },
            },
            {
                _id: 'spiderwoman',
                name: 'Spiderwoman',
                folder: 'spiderwoman',
                config: {
                    deckBuildingRules: {aspectCount: 2},
                    precon: [
                        {classification: 'basic'},
                        {aspect: 'aggression'},
                        {aspect: 'justice'},
                    ],
                },
            },
            {
                _id: 'adam-warlock',
                name: 'Adam Warlock',
                folder: 'adam-warlock',
                config: {
                    deckBuildingRules: {aspectCount: 4},
                    precon: [
                        {aspect: 'aggression'},
                        {aspect: 'justice'},
                        {aspect: 'leadership'},
                        {aspect: 'protection'},
                    ],
                },
            },
            {
                _id: 'hero-without-aspect',
                name: 'Otro héroe',
                config: {
                    precon: [{classification: 'basic'}],
                },
            },
        ];
        let projection;
        const collection = {
            find: (_filter, options) => {
                projection = options.projection;
                return {
                    sort() {
                        return this;
                    },
                    toArray: async () => storedHeroes,
                };
            },
        };
        const store = new MongoDataStore();
        store.database = {collection: () => collection};

        const heroes = await store.getHeroesList();

        assert.deepEqual(projection, {
            _id: 1,
            name: 1,
            folder: 1,
            'config.precon.aspect': 1,
            'config.deckBuildingRules.aspectCount': 1,
        });
        assert.deepEqual(heroes, [
            {
                id: 'hero-with-precon',
                name: 'Héroe',
                folder: 'hero',
                preconAspect: 'leadership',
            },
            {
                id: 'spiderwoman',
                name: 'Spiderwoman',
                folder: 'spiderwoman',
                preconAspect: ['aggression', 'justice'],
            },
            {
                id: 'adam-warlock',
                name: 'Adam Warlock',
                folder: 'adam-warlock',
                preconAspect: [
                    'aggression',
                    'justice',
                    'leadership',
                    'protection',
                ],
            },
            {
                id: 'hero-without-aspect',
                name: 'Otro héroe',
            },
        ]);
    });
});
