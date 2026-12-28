import {
    DIALOG_SELECT_PLACES,
    PLACE_DECK,
    PLACE_ENCOUNTER_DECK_CARDS,
} from 'mc-shared';
import {checkCondition, path} from '../engine/utils.js';
import {EFFECT_RESOLUTION_CONTEXT} from '../utils/effect-resolution-context.js';
import {ValidTarget} from '../targets/valid-target.js';
import {
    removeFromPlace,
    SET_ASIDE_PLACES,
} from '../utils/card-place-utils.js';

import {Effect} from './effect.js';
import {RevealEncounterEffect} from './reveal-encounter-effect.js';
import {ShuffleDeckEffect} from './shuffle-deck-effect.js';

export class SearchCardAndRevealEffect extends Effect {
    constructor({
        condition,
        excludeNames,
        places,
        revealAll = false,
    }) {
        super(arguments[0]);
        this.condition = condition;
        this.excludeNames = excludeNames === undefined ?
            [] :
            Array.isArray(excludeNames) ? excludeNames : [excludeNames];
        if (!this.excludeNames.length ||
            !this.excludeNames.every(excludePath =>
                typeof excludePath === 'string' &&
                excludePath.length > 0)) {
            if (excludeNames !== undefined) {
                throw new TypeError(
                    'SearchCardAndRevealEffect excludeNames must be a path or a list of paths.'
                );
            }
        }
        this.places = places;
        this.revealAll = revealAll;

        this.cards = [];
        this.hasEnteredGame = false;
        this.hasResolvedCard = false;
        this.location = undefined;
        this.searchedDecks = new Map();
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.cards = [];
        this.hasEnteredGame = false;
        this.hasResolvedCard = false;
        this.location = undefined;
        this.searchedDecks.clear();
    }
    getExcludedNames(params) {
        return new Set(this.excludeNames.flatMap(excludePath => {
            const values = path(params, excludePath);

            return Array.isArray(values) ?
                values.flat(Infinity) :
                values === undefined ? [] : [values];
        }).filter(name => typeof name === 'string'));
    }
    checkCondition(card, _player, excludedNames) {
        const {condition} = this;

        return !excludedNames.has(card.name) &&
            checkCondition(card, condition);
    }
    removeRevealed(place, cards, player) {
        const remove = removeFromPlace.get(place);

        if (!remove) {
            throw new Error(`Unsupported card search place: ${place}`);
        }

        const deck = remove(this, cards, player);

        return deck?.checkCycle?.();
    }
    search(place, player, params = {}) {
        const excludedNames = this.getExcludedNames(params);
        const validTarget = new ValidTarget({
            match: this.match,
            filter: card =>
                this.checkCondition(card, player, excludedNames),
        });

        return validTarget.getValidTarget({
            target: place,
            player,
        });
    }
    trackSearchedDeck(place, player, params) {
        if (place !== PLACE_DECK &&
            place !== PLACE_ENCOUNTER_DECK_CARDS) {
            return;
        }

        const match = params.match ?? this.match;
        const target = place === PLACE_DECK ? player : match?.scenario;
        if (!target) {
            throw new TypeError(
                'SearchCardAndRevealEffect requires match context to shuffle searched decks.'
            );
        }

        const deck = target.deck;
        if (!deck) {
            throw new TypeError(
                'SearchCardAndRevealEffect requires a deck for the searched location.'
            );
        }

        this.searchedDecks.set(deck, target);
    }
    async shuffleSearchedDecks(params) {
        const searchedDecks = [...this.searchedDecks];
        for (const [deck] of searchedDecks) {
            if (!deck || typeof deck.shuffle !== 'function' ||
                typeof deck.refresh !== 'function') {
                throw new TypeError(
                    'SearchCardAndRevealEffect requires searched decks to support shuffling and refreshing.'
                );
            }
        }

        const resolutionContext = params[EFFECT_RESOLUTION_CONTEXT];
        if (resolutionContext) {
            for (const [deck, target] of searchedDecks) {
                resolutionContext.afterResolution.set(deck, () =>
                    this.shuffleSearchedDeck(deck, target, params));
            }

            return;
        }

        for (const [deck, target] of searchedDecks) {
            await this.shuffleSearchedDeck(deck, target, params);
        }
    }
    async shuffleSearchedDeck(deck, target, params) {
        const shuffleEffect = new ShuffleDeckEffect({
            match: params.match ?? this.match,
            selectedTarget: target,
        });
        await shuffleEffect.execute(params);
        await deck.refresh();
    }
    isFullResolved() {
        return this.hasResolvedCard;
    }
    async reveal(card, params, place) {
        const revealEncounterEffect = new RevealEncounterEffect({
            selectedTarget: card,
            match: this.match,
            fromEncounterDeck: place === PLACE_ENCOUNTER_DECK_CARDS,
        });

        await revealEncounterEffect.runEffect({
            ...params,
            preventSurge: true,
        });
        this.location = place;
        this.hasResolvedCard = true;
        this.cards.push(card);
        if (SET_ASIDE_PLACES.has(place)) {
            this.hasEnteredGame = true;
        }
    }
    async execute(params) {
        const {player} = params;
        const {places, revealAll} = this;

        this.hasEnteredGame = false;
        this.hasResolvedCard = false;
        this.searchedDecks.clear();
        if (revealAll) {
            const cards = [];
            for (const place of places) {
                this.trackSearchedDeck(place, player, params);
                const searched = this.search(place, player, params);

                await this.removeRevealed(place, searched, player);
                cards.push(...searched.map(card => ({card, place})));
            }

            await this.promisesSequential(cards, async ({card, place}) => {
                await this.reveal(card, params, place);
            });
        } else {
            const seenNames = new Set();
            const cardPlaces = places.reduce((ret, place) => {
                this.trackSearchedDeck(place, player, params);
                const cardsPlace = this.search(place, player, params);
                const distinctNames = cardsPlace.filter(card => {
                    if (typeof card.name !== 'string' || !card.name) {
                        return true;
                    }
                    if (seenNames.has(card.name)) {
                        return false;
                    }

                    seenNames.add(card.name);

                    return true;
                });

                if (distinctNames.length) {
                    ret[place] = distinctNames;
                }

                return ret;
            }, {});

            const keys = Object.keys(cardPlaces);

            if (keys.length) {
                let place, card;
                if (keys.length === 1 && cardPlaces[keys[0]].length === 1) {
                    place = keys[0];
                    card = cardPlaces[place][0];
                } else {
                    const response = await this.openDialog({
                        dialogType: DIALOG_SELECT_PLACES,
                        targetPlayer: params.player,
                        title: this.title || 'Elige tu objetivo',
                        data: {
                            places: keys.reduce((ret, place) => {
                                ret[place] = cardPlaces[place]
                                    .map(card => card.toObj(arguments[0]));

                                return ret;
                            }, {}),
                        },
                    });
                    const selection = response?.selected;

                    if (!selection?.place || !selection.card?.id) {
                        throw new Error(
                            'La selección de la carta de Encuentro no es válida.',
                        );
                    }

                    place = selection.place;
                    const cardsAtPlace = cardPlaces[place];
                    if (!cardsAtPlace) {
                        throw new Error(
                            'La ubicación seleccionada para la carta de Encuentro no es válida.',
                        );
                    }

                    card = cardsAtPlace.find(_card =>
                        _card.id === selection.card.id);
                    if (!card) {
                        throw new Error(
                            'La carta seleccionada para mostrar no está disponible.',
                        );
                    }
                }

                await this.removeRevealed(place, [card], player);
                await this.reveal(card, params, place);
            }
        }

        await this.shuffleSearchedDecks(params);
    }
}