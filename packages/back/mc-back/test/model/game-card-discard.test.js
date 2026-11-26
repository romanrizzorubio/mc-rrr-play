import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {GameCard} from '../../src/model/cards/game-card.js';

describe('GameCard discard', () => {
    test('discarding an encounter card refreshes the scenario deck', async () => {
        const encounterDeck = {
            discardPile: [],
            async discard(card) {
                this.discardPile.push(card);
            },
            async refresh() {
                this.refreshed = true;
            },
        };
        const match = {
            scenario: {
                deck: encounterDeck,
                gameZone: {
                    async discard() {},
                },
            },
            triggerCards: {},
        };
        const card = new GameCard({
            card: {
                id: 'encounter-card',
                isEncounterCard: true,
                isPlayerCard: false,
                match,
            },
        });

        await card.discard();

        assert.deepEqual(encounterDeck.discardPile, [card]);
        assert.equal(encounterDeck.refreshed, true);
    });

    test('does not add the same player card to its discard pile twice', async () => {
        const deck = {
            discardPile: [],
            async discard(card) {
                this.discardPile.push(card);
            },
        };
        const card = new GameCard({
            card: {
                id: 'player-card',
                isEncounterCard: false,
                isPlayerCard: true,
            },
            owner: {deck},
        });

        await card.discard();
        await card.discard();

        assert.deepEqual(deck.discardPile, [card]);
    });
});
