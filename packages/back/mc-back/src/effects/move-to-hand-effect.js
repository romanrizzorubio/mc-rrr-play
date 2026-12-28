import {EFFECT_CATEGORY_LEAVE_PLAY, TARGET_CARD} from 'mc-shared';
import {path} from '../engine/utils.js';

import {Effect} from './effect.js';


export class MoveToHandEffect extends Effect {
    constructor({
        refreshTarget = true,
        target = TARGET_CARD,
        toOwner = false,
        ...params
    }) {
        super({
            ...params,
            refreshTarget,
            target,
        });
        this.toOwner = toOwner;
    }
    get effectCategories() {
        return [EFFECT_CATEGORY_LEAVE_PLAY];
    }
    async execute(params) {
        const {player} = params;
        const cards = Array.isArray(this.selectedTarget) ?
            this.selectedTarget :
            this.selectedTarget ? [this.selectedTarget] : [];

        if (!cards.length) {
            return;
        }
        const destinations = new Map(cards.map(card => [
            card,
            this.toOwner ? card?.owner : player,
        ]));
        for (const [card, destination] of destinations) {
            if (!card || typeof card !== 'object') {
                throw new TypeError('MoveToHandEffect requires card objects.');
            }
            if (!destination?.hand ||
                typeof destination.hand.addCard !== 'function' ||
                typeof destination.hand.refresh !== 'function') {
                throw new Error('MoveToHandEffect requires each destination player to have a hand.');
            }
        }

        const sourceParams = {
            ...params,
            ability: this.ability,
        };
        const sourceCards = this.source ?
            path(sourceParams, this.source) :
            undefined;
        if (this.source && !Array.isArray(sourceCards)) {
            throw new TypeError('MoveToHandEffect source must resolve to a card array.');
        }
        if (sourceCards &&
            cards.some(card => !sourceCards.includes(card))) {
            throw new Error('MoveToHandEffect target is no longer in its configured source.');
        }
        if (new Set(cards).size !== cards.length) {
            throw new Error('MoveToHandEffect cannot move the same card more than once.');
        }

        const sourcePath = this.source?.split('.');
        const sourceContainer = sourcePath?.length > 1 ?
            path(sourceParams, sourcePath.slice(0, -1).join('.')) :
            undefined;
        const sourceDecks = new Set();

        for (const card of cards) {
            const destination = destinations.get(card);
            const sourceDeck = [card.owner?.deck, player?.deck]
                .find(deck => deck &&
                    (deck.cards.includes(card) || deck.discardPile.includes(card)));

            if (sourceDeck?.cards.includes(card)) {
                if (typeof sourceDeck.removeCardFromDeck === 'function') {
                    sourceDeck.removeCardFromDeck(card);
                } else {
                    await sourceDeck.searchDeck(card);
                }
                sourceDecks.add(sourceDeck);
            } else if (sourceDeck?.discardPile.includes(card)) {
                sourceDeck.searchDiscard(card);
                sourceDecks.add(sourceDeck);
            }

            if (card.isInPlay && card.controller?.isPlayer) {
                await card.remove({effectParams: params});
            }
            if (sourceCards &&
                (sourceContainer instanceof Effect ||
                    typeof sourceContainer?.refresh === 'function')) {
                const sourceIndex = sourceCards.indexOf(card);
                if (sourceIndex > -1) {
                    sourceCards.splice(sourceIndex, 1);
                }
            }

            if (!destination.hand.cards?.includes(card)) {
                destination.hand.addCard(card);
            }
        }

        await this.promisesSequential(
            [...sourceDecks],
            sourceDeck => sourceDeck.checkCycle?.()
        );

        const objectsToRefresh = new Set(sourceDecks);
        if (!(sourceContainer instanceof Effect) &&
            typeof sourceContainer?.refresh === 'function') {
            objectsToRefresh.add(sourceContainer);
        }
        for (const destination of destinations.values()) {
            objectsToRefresh.add(destination.hand);
        }
        await this.promisesSequential(
            [...objectsToRefresh],
            source => source.refresh()
        );
    }
}
