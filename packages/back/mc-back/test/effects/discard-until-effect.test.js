import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    DIALOG_ENCOUNTERS_REVEAL,
    DIALOG_REVEAL_CARDS,
    TARGET_INITIAL_PLAYER,
    TRAIT_MASTERS_OF_EVIL,
} from 'mc-shared';
import {Deck} from '../../src/model/match/deck.js';
import {DiscardUntilEffect} from '../../src/effects/discard-until-effect.js';
import {EngageEffect} from '../../src/effects/engage-effect.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';

describe('discard until and engage effects', () => {
    test('DiscardUntilEffect shows every discarded card in order when configured', async () => {
        const dialogs = [];
        const discardedCard = {
            id: 'discarded-card',
            name: 'Carta descartada',
            toObj() {
                return {id: this.id, name: this.name};
            },
        };
        const selectedCard = {
            id: 'selected-card',
            name: 'Carta coincidente',
            traits: [TRAIT_MASTERS_OF_EVIL],
            toObj() {
                return {id: this.id, name: this.name};
            },
        };
        const deck = new Deck({owner: {match: {}}});
        deck.cards = [discardedCard, selectedCard, {id: 'remaining-card'}];
        deck.refresh = async () => {};

        const effect = new DiscardUntilEffect({
            condition: {traits: [TRAIT_MASTERS_OF_EVIL]},
            selectedTarget: deck,
            showDiscardedCards: true,
        });
        effect.openDialog = async dialog => dialogs.push(dialog);

        await effect.execute({});

        assert.deepEqual(dialogs, [{
            dialogType: DIALOG_REVEAL_CARDS,
            title: 'Cartas descartadas',
            data: {
                cards: [
                    {id: 'discarded-card', name: 'Carta descartada'},
                    {id: 'selected-card', name: 'Carta coincidente'},
                ],
            },
        }]);
    });

    test('DiscardUntilEffect discards through a matching card and returns it for the next effect', async () => {
        const dialogs = [];
        const discardedMinion = {
            isMinion: true,
            traits: ['hydra'],
        };
        const mastersOfEvilMinion = {
            id: 'masters-of-evil-minion',
            isMinion: true,
            name: 'Masters of Evil minion',
            traits: [TRAIT_MASTERS_OF_EVIL],
            toObj() {
                return {id: this.id, name: this.name};
            },
        };
        const remainingCard = {
            isMinion: false,
            traits: [],
        };
        const deck = new Deck({owner: {match: {}}});
        deck.cards = [discardedMinion, mastersOfEvilMinion, remainingCard];
        let refreshCount = 0;
        deck.refresh = async () => {
            refreshCount++;
        };

        const effect = new DiscardUntilEffect({
            condition: {
                isMinion: true,
                traits: [TRAIT_MASTERS_OF_EVIL],
            },
            match: {
                async openDialog(dialog) {
                    dialogs.push(dialog);
                },
            },
            selectedTarget: deck,
        });
        const params = {};

        await effect.execute(params);

        assert.equal(params.selectedCard, mastersOfEvilMinion);
        assert.equal(params.selectedCardDeck, deck);
        assert.equal(effect.selectedCard, mastersOfEvilMinion);
        assert.equal(effect.selectedCardDeck, deck);
        assert.deepEqual(params.discardedCards, [
            discardedMinion,
            mastersOfEvilMinion,
        ]);
        assert.deepEqual(deck.discardPile, [discardedMinion, mastersOfEvilMinion]);
        assert.deepEqual(deck.cards, [remainingCard]);
        assert.deepEqual(dialogs, []);
        assert.equal(refreshCount, 1);
    });

    test('PutPlayEffect removes a cycled selected card from its original deck', async() => {
        const ownerDeck = new Deck({owner: {match: {}}});
        ownerDeck.cards = [];
        ownerDeck.refresh = async() => {};
        const owner = {deck: ownerDeck};
        const selectedCard = {
            id: 'cycled-minion',
            isCard: true,
            isEncounterCard: true,
            isMinion: true,
            isPlayerCard: false,
            isInPlay: false,
            owner,
            async initTriggers() {},
        };
        const otherDiscardedCard = {id: 'discarded-card'};
        const selectedCardDeck = new Deck({owner: {match: {}}});
        selectedCardDeck.cards = [otherDiscardedCard, selectedCard];
        selectedCardDeck.checkCycle = async() => {
            if (!selectedCardDeck.cards.length &&
                selectedCardDeck.discardPile.length) {
                selectedCardDeck.cycle();
            }
        };
        selectedCardDeck.refresh = async() => {};

        const discardUntil = new DiscardUntilEffect({
            condition: {isMinion: true},
            selectedTarget: selectedCardDeck,
        });
        const params = {};
        await discardUntil.execute(params);

        assert.equal(params.selectedCard, selectedCard);
        assert.equal(params.selectedCardDeck, selectedCardDeck);
        assert.ok(selectedCardDeck.cards.includes(selectedCard));

        const player = {gameZone: {}};
        const putPlay = new PutPlayEffect({
            cardSource: 'selectedCard',
            controller: player,
            match: {players: []},
        });
        await putPlay.execute({...params, player});

        assert.equal(selectedCard.controller, player);
        assert.ok(!selectedCardDeck.cards.includes(selectedCard));
        assert.ok(!selectedCardDeck.discardPile.includes(selectedCard));
        assert.ok(!ownerDeck.cards.includes(selectedCard));
        assert.ok(!ownerDeck.discardPile.includes(selectedCard));
    });

    test('DiscardUntilEffect can keep the matching card out of discard while recording it', async () => {
        const discardedCard = {isMinion: false};
        const selectedCard = {
            id: 'selected-minion',
            isMinion: true,
            traits: [TRAIT_MASTERS_OF_EVIL],
        };
        const remainingCard = {isMinion: false};
        const deck = new Deck({owner: {match: {}}});
        deck.cards = [discardedCard, selectedCard, remainingCard];
        deck.refresh = async () => {};
        const effect = new DiscardUntilEffect({
            condition: {
                isMinion: true,
                traits: [TRAIT_MASTERS_OF_EVIL],
            },
            selectedTarget: deck,
            removeFromDiscard: true,
        });
        const params = {};

        await effect.execute(params);

        assert.equal(params.selectedCard, selectedCard);
        assert.deepEqual(params.discardedCards, [discardedCard, selectedCard]);
        assert.deepEqual(deck.discardPile, [discardedCard]);
        assert.deepEqual(deck.cards, [remainingCard]);
    });

    test('DiscardUntilEffect can show only the matching card before it enters play', async () => {
        const dialogs = [];
        const player = {id: 'resolving-player'};
        const environment = {
            id: 'environment',
            isEnvironment: true,
            isInPlay: false,
            toObj() {
                return {id: this.id, name: 'Entorno'};
            },
        };
        const deck = new Deck({owner: {match: {}}});
        deck.cards = [{id: 'discarded'}, environment, {id: 'remaining'}];
        deck.refresh = async () => {};

        const effect = new DiscardUntilEffect({
            condition: {isEnvironment: true},
            match: {
                async openDialog(dialog) {
                    dialogs.push(dialog);
                },
            },
            selectedTarget: deck,
            showSelectedCard: true,
            title: 'Entorno que entra en juego',
        });

        await effect.execute({player});

        assert.deepEqual(dialogs, [{
            dialogType: DIALOG_ENCOUNTERS_REVEAL,
            targetPlayer: player,
            showToAll: true,
            title: 'Entorno que entra en juego',
            data: {
                card: {id: environment.id, name: 'Entorno'},
                horizontal: false,
            },
        }]);
    });

    test('EngageEffect keeps scenario control when engaging a minion to a player', async () => {
        const resolvingPlayer = {};
        const engagedMinions = [];
        const events = [];
        const dialogs = [];
        const initialPlayer = {
            async refresh() {
                events.push('refresh');
            },
            engage(card) {
                events.push('engage');
                engagedMinions.push(card);
            },
        };
        const minion = {
            id: 'minion-from-scenario-discard',
            isMinion: true,
            isInPlay: false,
            isPlayerCard: false,
            name: 'Esbirro',
            async initTriggers() {},
            toObj() {
                return {id: this.id, name: this.name};
            },
            owner: undefined,
        };
        const deck = {
            cards: [],
            discardPile: [minion],
            isScenarioDeck: true,
            async refresh() {},
            searchDiscard(card) {
                this.discardPile.splice(this.discardPile.indexOf(card), 1);
            },
        };
        const scenario = {deck};
        minion.owner = scenario;

        const match = {
            scenario,
            async openDialog(dialog) {
                assert.equal(minion.engaged, initialPlayer);
                assert.deepEqual(engagedMinions, [minion]);
                events.push('dialog');
                dialogs.push(dialog);
            },
        };
        const effect = new EngageEffect({
            card: minion,
            match,
            target: TARGET_INITIAL_PLAYER,
        });
        effect.selectedTarget = initialPlayer;

        await effect.execute({player: resolvingPlayer});

        assert.equal(minion.controller, scenario);
        assert.equal(minion.engaged, initialPlayer);
        assert.deepEqual(engagedMinions, [minion]);
        assert.deepEqual(events, ['engage', 'refresh', 'dialog']);
        assert.deepEqual(dialogs, [{
            dialogType: DIALOG_ENCOUNTERS_REVEAL,
            targetPlayer: initialPlayer,
            showToAll: true,
            title: 'Esbirro enfrentado a',
            data: {
                card: {id: minion.id, name: minion.name},
            },
        }]);
    });
});
