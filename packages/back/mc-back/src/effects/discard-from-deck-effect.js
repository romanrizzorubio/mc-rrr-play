import {
    DIALOG_REVEAL_CARDS,
    DIALOG_SELECT_NUMBER,
    TARGET_ALL_PLAYERS,
    TARGET_ANY_DECK,
} from 'mc-shared';
import {path} from '../engine/utils.js';

import {Effect} from './effect.js';

export class DiscardFromDeckEffect extends Effect {
    constructor({
        count = 1,
        players,
        deckId,
        showDialog = true,
        upTo = false,
        cards: cardsSource,
    }) {
        super(arguments[0]);

        this.count = count;
        this.playersTarget = players;
        this.deckId = deckId;
        this.showDialog = showDialog;
        this.upTo = upTo;
        this.cardsSource = cardsSource;
        this.cards = [];
    }
    getTargetSelectionMode() {
        return this.target === TARGET_ANY_DECK ? 'deck' : undefined;
    }
    filterTarget(deck, params) {
        if (this.target === TARGET_ANY_DECK &&
            deck !== this.match?.scenario?.deck &&
            deck?.isPlayerDeck !== true) {
            return false;
        }

        return super.filterTarget(deck, params);
    }
    getCardsToDiscard(params) {
        if (this.cardsSource === undefined) {
            return undefined;
        }

        const source = typeof this.cardsSource === 'string' ?
            path(params, this.cardsSource) :
            this.cardsSource;
        if (!Array.isArray(source)) {
            throw new TypeError('DiscardFromDeckEffect cards must resolve to a card list.');
        }

        return source.slice();
    }

    async canRun(params) {
        if (!await super.canRun(params)) {
            return false;
        }
        if (!this.isCost || this.upTo) {
            return true;
        }

        const deck = typeof this.selectedTarget?.discardTopCards === 'function' ?
            this.selectedTarget :
            params.player?.deck;
        if (!Array.isArray(deck?.cards)) {
            throw new TypeError(
                'DiscardFromDeckEffect cost requires a player deck.'
            );
        }

        const count = this.paramsCalc ?
            await this.calculate(params) :
            this.calcPerPlayer(this.count);
        if (!Number.isSafeInteger(count) || count < 0) {
            throw new TypeError(
                'DiscardFromDeckEffect cost count must be a non-negative integer.'
            );
        }

        return deck.cards.length >= count;
    }

    resetResolutionData() {
        super.resetResolutionData();
        this.cards = [];
    }

    async execute(params) {
        const {count, playersTarget} = this;
        this.cards = [];
        const players = playersTarget === TARGET_ALL_PLAYERS ?
            this.getAllPlayers() :
            [params.player];

        for (const player of players) {
            const deck = typeof this.selectedTarget?.discardTopCards === 'function' ?
                this.selectedTarget :
                player.deck;
            const discardCount = this.paramsCalc ?
                await this.calculate({...params, player}) :
                this.calcPerPlayer(count);
            const selectedCards = this.getCardsToDiscard(params);
            let cards;
            if (selectedCards === undefined) {
                let countToDiscard = discardCount;
                if (this.upTo) {
                    if (!Number.isSafeInteger(discardCount) ||
                        discardCount < 0) {
                        throw new TypeError(
                            'DiscardFromDeckEffect upTo count must be a non-negative integer.'
                        );
                    }

                    const maxCount = Math.min(discardCount, deck.cards.length);
                    countToDiscard = 0;
                    if (maxCount > 0) {
                        const response = await this.openDialog({
                            dialogType: DIALOG_SELECT_NUMBER,
                            targetPlayer: player,
                            title: this.title ||
                                this.ability?.card?.name ||
                                'Elige cuántas cartas descartar',
                            subtitle: `Puedes descartar hasta ${maxCount} cartas de la parte superior de tu mazo.`,
                            data: {
                                label: 'Cartas a descartar',
                                min: 1,
                                max: maxCount,
                                step: 1,
                            },
                        });
                        countToDiscard = response?.value;
                        if (!Number.isSafeInteger(countToDiscard) ||
                            countToDiscard < 1 ||
                            countToDiscard > maxCount) {
                            throw new Error(
                                'DiscardFromDeckEffect received an invalid selected discard amount.'
                            );
                        }
                    }
                }

                cards = countToDiscard > 0 ?
                    await deck.discardTopCards(countToDiscard) :
                    [];
            } else {
                if (new Set(selectedCards).size !== selectedCards.length ||
                    selectedCards.some(card => !deck.cards.includes(card))) {
                    throw new Error(
                        'DiscardFromDeckEffect cards must be unique cards in the selected deck.'
                    );
                }

                selectedCards.forEach(card => deck.removeCardFromDeck(card));
                if (selectedCards.length > 0) {
                    await deck.discard(selectedCards);
                }
                cards = selectedCards;
            }

            this.cards = this.cards.concat(cards);
            if (cards.length > 0 && this.showDialog) {
                const sourceCardName = this.ability?.card?.name;
                const subtitle = [
                    sourceCardName ?
                        `Se descartan por ${sourceCardName}.` :
                        undefined,
                    'En el orden en que se descartarán, desde la carta superior.',
                ].filter(Boolean).join(' ');
                await this.openDialog({
                    dialogType: DIALOG_REVEAL_CARDS,
                    title: 'Cartas que se van a descartar',
                    subtitle,
                    data: {
                        cards: cards.map(card => card.toObj({...params, player})),
                    },
                });
            }

            deck.refresh();
        }
    }
    getAllPlayers() {
        const {players, initialPlayer} = this.match;
        const initialPlayerIndex = players.indexOf(initialPlayer);

        if (initialPlayerIndex < 0) {
            throw new Error('No se pudo determinar al primer jugador para descartar cartas.');
        }

        return players.slice(initialPlayerIndex)
            .concat(players.slice(0, initialPlayerIndex));
    }
}
