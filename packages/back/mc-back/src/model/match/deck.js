import {
    PRIORITY_FORCED_RESPONSE,
    PRIORITY_RESPONSE,
    TRIGGER_PLAYER_DECK_CYCLED,
    TRIGGER_YOUR_DECK_EMPTY,
} from 'mc-shared';
import {CycleEffect} from '../../effects/cycle-effect.js';
import {Engine} from '../../engine/engine.js';
import {checkCondition, path} from '../../engine/utils.js';

export class Deck extends Engine {
    constructor({
        owner,
        isPlayerDeck = false,
        isPlayerExtraDeck = false,
        isScenarioDeck = false,
        isScenarioExtraDeck = false,
        id,
        name,
        hasDiscard = true,
        discardTarget,
        collectCondition,
        topCardFaceUp = false,
    }) {
        super();

        this.owner = owner;
        this.isPlayerDeck = isPlayerDeck;
        this.isPlayerExtraDeck = isPlayerExtraDeck;
        this.isScenarioDeck = isScenarioDeck;
        this.isScenarioExtraDeck = isScenarioExtraDeck;
        this.id = id ?? (
            isScenarioDeck ?
                'scenario-deck' :
                isPlayerDeck && (owner?.id ?? owner?.name) ?
                    `player-deck-${owner.id ?? owner.name}` :
                    undefined
        );
        this.deckName = name;
        this.hasDiscard = hasDiscard;
        this.discardTarget = discardTarget;
        this.collectCondition = collectCondition;
        this.topCardFaceUp = topCardFaceUp;

        this.cards = [];
        this.discardPile = [];
        this.knownCards = [];
        this.emptyEventResolved = true;
    }
    get match() {
        return path(this, 'owner.match');
    }
    get name() {
        const {deckName, owner} = this;

        return deckName || owner.name;
    }
    get objectToRefresh() {
        return 'deck';
    }
    addToDeck(cards) {
        this.cards = this.cards.concat(cards);
        if (cards.length) {
            this.emptyEventResolved = false;
        }
    }
    async checkCycle() {
        if (this.cards.length) {
            this.emptyEventResolved = false;

            return;
        }

        if (this.isPlayerDeck &&
            !this.emptyEventResolved &&
            this.match) {
            this.emptyEventResolved = true;
            const params = {
                effect: {},
                player: this.owner,
            };

            await this.trigger(
                PRIORITY_FORCED_RESPONSE,
                TRIGGER_YOUR_DECK_EMPTY,
                params
            );
            await this.trigger(
                PRIORITY_RESPONSE,
                TRIGGER_YOUR_DECK_EMPTY,
                params
            );
        }

        if (!this.cards.length && this.discardPile.length) {
            const cycleEffect = new CycleEffect({
                selectedTarget: this,
                match: this.match,
            });

            return cycleEffect.runEffect({});
        }
    }
    async cycle() {
        const cards = this.discardPile.splice(0, this.discardPile.length);
        this.addToDeck(cards);

        await this.shuffle();

        if (cards.length && this.isPlayerDeck && this.match) {
            const params = {
                effect: {},
                player: this.owner,
            };

            await this.trigger(
                PRIORITY_FORCED_RESPONSE,
                TRIGGER_PLAYER_DECK_CYCLED,
                params
            );
            await this.trigger(
                PRIORITY_RESPONSE,
                TRIGGER_PLAYER_DECK_CYCLED,
                params
            );
        }
    }
    async discard(card, {asBoost = false, checkCycle = true} = {}) {
        if (this.discardTarget) {
            await this.discardTarget.discard(card, {asBoost, checkCycle});
            return;
        }

        const cards = Array.isArray(card) ? card : [card];
        const playerCardsToReturn = this.isScenarioDeck && !asBoost ?
            cards.filter(card => card?.isPlayerCardInEncounterDeck) :
            [];
        const playerCardsToReturnSet = new Set(playerCardsToReturn);
        const encounterCards = cards.filter(card =>
            !playerCardsToReturnSet.has(card));

        this.discardPile = this.discardPile.concat(encounterCards);
        if (cards.length) {
            this.knownCards = this.knownCards.filter(card =>
                !cards.includes(card));
        }

        for (const playerCard of playerCardsToReturn) {
            playerCard.inEncounterDeck = false;
            playerCard.isResolvingFromEncounterDeck = false;
            if (!playerCard.owner?.deck) {
                throw new Error(
                    `No se pudo encontrar el mazo propietario para "${playerCard.name}".`
                );
            }
            await playerCard.owner.deck.discard(playerCard);
        }

        if (checkCycle) {
            await this.checkCycle();
        }
    }
    async discardTopCards(count) {
        const discarded = this.cards.splice(0, count);

        await this.discard(discarded);

        return discarded;
    }
    async discardUntil(condition, removeFromDiscard = false, discardedCards) {
        const {cards} = this;
        const cardsToDiscard = [];

        if (discardedCards !== undefined && !Array.isArray(discardedCards)) {
            throw new TypeError('Deck.discardUntil discardedCards must be an array.');
        }

        let found;

        while(cards.length) {
            const card = cards.shift();

            if (checkCondition(card, condition)) {
                found = card;

                if (!removeFromDiscard) {
                    cardsToDiscard.push(card);
                }
                discardedCards?.push(card);

                break;
            } else {
                cardsToDiscard.push(card);
                discardedCards?.push(card);
            }
        }

        if (cardsToDiscard.length) {
            await this.discard(cardsToDiscard, {checkCycle: false});
        }
        await this.checkCycle();

        return found;
    }
    async draw(count = 1) {
        let cards = this.cards.splice(0, count);

        await this.checkCycle();

        if (cards.length < count && this.cards.length) {
            cards = cards.concat(await this.draw(count - cards.length));

            await this.checkCycle();
        }

        return cards;
    }
    getDiscardTop() {
        return this.discardPile.at(-1);
    }
    initDeck(cards) {
        this.cards = cards;
        this.emptyEventResolved = !cards.length;

        this.cards.forEach(card => {
            if (!card.owner) {
                card.owner = this.owner;
            }
        });

        this.shuffle();
    }
    isInDeck(condition) {
        return this.cards.filter((element) => condition(element));
    }
    isInDiscard(condition) {
        return this.discardPile.filter((element) => condition(element));
    }
    markKnown(cards) {
        if (!Array.isArray(cards)) {
            throw new TypeError('Deck.markKnown requires an array of cards.');
        }

        const knownCards = new Set(this.knownCards || []);
        cards.forEach(card => {
            if (this.cards.includes(card)) {
                knownCards.add(card);
            }
        });
        this.knownCards = [...knownCards];
    }
    forgetKnown(cards) {
        if (!Array.isArray(cards)) {
            throw new TypeError('Deck.forgetKnown requires an array of cards.');
        }

        const forgottenCards = new Set(cards);
        this.knownCards = this.knownCards.filter(card =>
            !forgottenCards.has(card));
    }
    removeCardFromDeck(card) {
        const index = this.cards.indexOf(card);
        if (index > -1) {
            this.cards.splice(index, 1);
            this.knownCards = this.knownCards.filter(knownCard => knownCard !== card);

            return true;
        }

        return false;
    }
    async searchDeck(card) {
        const index = this.cards.indexOf(card);
        if (index > -1) {
            this.cards.splice(index, 1);
            await this.checkCycle();
        }
    }
    searchDiscard(card) {
        const index = this.discardPile.indexOf(card);
        if (index > -1) {
            this.discardPile.splice(index, 1);
        }
    }
    async shuffle() {
        this.cards.sort(() => Math.random() - 0.5);
        this.cards.sort(() => Math.random() - 0.5);
        this.cards.sort(() => Math.random() - 0.5);
        this.cards.sort(() => Math.random() - 0.5);
        this.cards.sort(() => Math.random() - 0.5);
        this.knownCards = [];
    }
    toTargetObj() {
        const {
            owner,
            name,
            id,
            isPlayerDeck,
            isPlayerExtraDeck,
            isScenarioDeck,
            isScenarioExtraDeck,
        } = this;

        return {
            name,
            ...(id ? {id} : {}),
            ...(owner?.name ? {ownerName: owner.name} : {}),
            isPlayerDeck,
            isPlayerExtraDeck,
            isScenarioDeck,
            isScenarioExtraDeck,
            cardCount: this.cards.length,
        };
    }
    toObj() {
        const {
            owner,
            cards,
            discardPile,
            name,
            id,
            hasDiscard,
            isPlayerDeck,
            isPlayerExtraDeck,
            isScenarioDeck,
            isScenarioExtraDeck,
            topCardFaceUp,
        } = this;
        const knownCards = new Set(this.knownCards || []);
        const params = arguments[0];
        const serializedCards = cards.map((card, index) => {
            const isVisible = knownCards.has(card) ||
                topCardFaceUp && index === 0;

            return this.isScenarioDeck && !isVisible ?
                {faceDown: true} :
                card.toObj(params);
        });

        return {
            name,
            ...(id ? {id} : {}),
            ...(owner?.name ? {ownerName: owner.name} : {}),
            hasDiscard,
            isPlayerDeck,
            isPlayerExtraDeck,
            isScenarioDeck,
            isScenarioExtraDeck,
            topCardFaceUp,
            ...(isScenarioDeck ? {
                topCardIsPlayerCard:
                    cards[0]?.isPlayerCardInEncounterDeck === true,
            } : {}),
            cards: serializedCards,
            ...(topCardFaceUp && cards[0] ? {
                topCard: cards[0].toObj(params),
            } : {}),
            ...(hasDiscard ? {
                discard: discardPile.map(card => card.toObj(params)),
            } : {}),
            knownCards: cards
                .filter(card => knownCards.has(card))
                .map(card => card.toObj(params)),
        };
    }
}