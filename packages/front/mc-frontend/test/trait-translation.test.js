import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    TRAIT_ACCUSER_CORPS,
    TRAIT_AVENGER,
    TRAIT_ELDER_OF_THE_UNIVERSE,
    TRAIT_GENIUS,
    TRAIT_HEROFORHIRE,
    TRAIT_ILLUSION,
    TRAIT_PERSONA,
    TRAIT_SCIENTIST,
    TRAIT_SUPERPOWER,
    TRAIT_SYMBIOTE,
} from 'mc-shared';
import {translateTrait} from '../src/utils/traits.js';

describe('trait translations', () => {
    test('translates the Accuser Corps trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_ACCUSER_CORPS), 'Cuerpo de acusadores');
    });

    test('translates the Avenger trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_AVENGER), 'Vengador');
    });

    test('translates the Elder of the Universe trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_ELDER_OF_THE_UNIVERSE), 'Primigenio');
    });

    test('translates the Genius trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_GENIUS), 'Genio');
    });

    test('translates the Illusion trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_ILLUSION), 'Ilusión');
    });

    test('translates the Persona trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_PERSONA), 'Individuo');
    });

    test('translates the Hero for Hire trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_HEROFORHIRE), 'Héroe de alquiler');
    });

    test('translates the Scientist trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_SCIENTIST), 'Científico');
    });

    test('translates the Superpower trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_SUPERPOWER), 'Superpoder');
    });

    test('translates the Symbiote trait to Spanish', () => {
        assert.equal(translateTrait(TRAIT_SYMBIOTE), 'Simbionte');
    });

    test('preserves unknown trait labels', () => {
        assert.equal(translateTrait('custom trait'), 'custom trait');
    });
});
