import {EFFECT_CATEGORY_LEAVE_PLAY} from 'mc-shared';

import {Effect} from './effect.js';

export class ReturnHandEffect extends Effect {
    constructor({toOwner = false, ...params}) {
        super(params);

        this.toOwner = toOwner;
    }
    get effectCategories() {
        return [EFFECT_CATEGORY_LEAVE_PLAY];
    }
    async execute(params) {
        const {selectedTarget} = this;
        const player = this.toOwner ?
            selectedTarget.owner :
            selectedTarget.controller || selectedTarget.owner;
        if (!player?.hand) {
            throw new TypeError('ReturnHandEffect requires a card with an owner.');
        }

        if (selectedTarget.isInPlay) {
            await selectedTarget.remove({effectParams: params});
            await player.gameZone.refresh();
        } else {
            const deck = selectedTarget.owner?.deck;
            let removedFromDeck = false;

            if (deck?.discardPile.includes(selectedTarget)) {
                deck.searchDiscard(selectedTarget);
                removedFromDeck = true;
            } else if (deck?.cards.includes(selectedTarget)) {
                deck.removeCardFromDeck(selectedTarget);
                removedFromDeck = true;
            }

            if (removedFromDeck) {
                await deck.checkCycle?.();
                await deck.refresh();
            }
        }

        if (!player.hand.cards.includes(selectedTarget)) {
            player.hand.addCards([selectedTarget]);
        }

        await player.hand.refresh();
        await selectedTarget.refresh();
    }
}
