import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {DIALOG_SELECT_NUMBER} from 'mc-shared';
import {DiscardFromDeckEffect} from '../../src/effects/discard-from-deck-effect.js';

const createDeck = cards => ({
    cards: cards.slice(),
    discarded: [],
    async discardTopCards(count) {
        const discarded = this.cards.splice(0, count);
        this.discarded.push(...discarded);

        return discarded;
    },
    refresh() {},
});

describe('DiscardFromDeckEffect upTo', () => {
    test('asks for an amount up to the requested count and discards that many', async () => {
        const cards = [
            {id: 'first'},
            {id: 'second'},
            {id: 'third'},
        ];
        const deck = createDeck(cards);
        const dialogs = [];
        const effect = new DiscardFromDeckEffect({
            count: 4,
            showDialog: false,
            upTo: true,
        });
        effect.openDialog = async dialog => {
            dialogs.push(dialog);

            return {value: 2};
        };

        await effect.execute({player: {deck}});

        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].dialogType, DIALOG_SELECT_NUMBER);
        assert.equal(dialogs[0].data.min, 1);
        assert.equal(dialogs[0].data.max, 3);
        assert.deepEqual(effect.cards, cards.slice(0, 2));
        assert.deepEqual(deck.cards, [cards[2]]);
        assert.deepEqual(deck.discarded, cards.slice(0, 2));
    });

    test('caps a positive selection at the available cards', async () => {
        const cards = [{id: 'first'}, {id: 'second'}];
        const deck = createDeck(cards);
        const effect = new DiscardFromDeckEffect({
            count: 4,
            showDialog: false,
            upTo: true,
        });
        effect.openDialog = async ({data}) => {
            assert.equal(data.min, 1);
            assert.equal(data.max, 2);

            return {value: 1};
        };

        await effect.execute({player: {deck}});

        assert.deepEqual(effect.cards, cards.slice(0, 1));
        assert.deepEqual(deck.cards, cards.slice(1));
        assert.deepEqual(deck.discarded, cards.slice(0, 1));
    });

    test('rejects a selected amount outside the offered range', async () => {
        const deck = createDeck([{id: 'first'}]);
        const effect = new DiscardFromDeckEffect({
            count: 4,
            showDialog: false,
            upTo: true,
        });
        effect.openDialog = async () => ({value: 2});

        await assert.rejects(effect.execute({player: {deck}}), {
            message: 'DiscardFromDeckEffect received an invalid selected discard amount.',
        });
        assert.deepEqual(deck.cards, [{id: 'first'}]);
    });

    test('rejects selecting zero', async () => {
        const cards = [{id: 'first'}];
        const deck = createDeck(cards);
        const effect = new DiscardFromDeckEffect({
            count: 4,
            showDialog: false,
            upTo: true,
        });
        effect.openDialog = async () => ({value: 0});

        await assert.rejects(effect.execute({player: {deck}}), {
            message: 'DiscardFromDeckEffect received an invalid selected discard amount.',
        });
        assert.deepEqual(deck.cards, cards);
        assert.deepEqual(deck.discarded, []);
    });
});
