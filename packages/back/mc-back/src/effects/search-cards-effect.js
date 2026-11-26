import {
    ABILITY_ALTEREGO_RESPONSE,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_RESPONSE,
    ABILITY_RESPONSE,
    DIALOG_SELECT_CARD,
    PLACE_ASIDE_MATCH,
    PLACE_DECK,
    PLACE_DISCARD_PILE,
    PLACE_ENCOUNTER_DECK_CARDS,
    PLACE_ENCOUNTER_DISCARD,
    PLACE_HAND,
    PLACE_IN_PLAY,
    PLACE_OUTSIDE_NEMESIS,
    TARGET_ALL_PLAYERS,
    TARGET_YOU,
} from 'mc-shared';
import {canPlayCard} from '../utils/card-play-utils.js';
import {EFFECT_RESOLUTION_CONTEXT} from '../utils/effect-resolution-context.js';
import {checkFilter} from '../utils/filter-utils.js';
import {
    REFERENCE_PRIORITY_COUNT,
    REFERENCE_PRIORITY_SOURCE_CARD,
    getAssociatedSet,
    getReferenceCardType,
    getReferencePriority,
} from '../utils/referential-ability-utils.js';

import {Effect} from './effect.js';
import {ShuffleDeckEffect} from './shuffle-deck-effect.js';

export class SearchCardsEffect extends Effect {
    static isVoluntaryAbility(ability) {
        const {abilityType} = ability || {};
        if (abilityType === ABILITY_FORCED_INTERRUPT ||
            abilityType === ABILITY_FORCED_RESPONSE) {
            return false;
        }

        return Boolean(
            ability?.isAction ||
            ability?.isBasic ||
            ability?.isOptionAbility ||
            ability?.isResource ||
            ability?.isInterrupt ||
            [
                ABILITY_ALTEREGO_RESPONSE,
                ABILITY_HERO_RESPONSE,
                ABILITY_RESPONSE,
            ].includes(abilityType)
        );
    }
    constructor({
        locations = [], // ['discardPile', 'deck', 'hand']
        players = TARGET_YOU,
        filter = {},
        title = 'Elige una carta',
        count = 1,
        topCount,
        upTo = false,
        firstMatch = false,
        reverseLocations = [],
        requireMatch = false,
        distinctNames = false,
        showCancel,
        onlyPlayable = false,
    }) {
        super(arguments[0]);
        this.locations = locations;
        this.playersTarget = players;
        this.filter = filter;
        this.title = title;
        this.count = count;
        this.topCount = topCount;
        this.upTo = upTo;
        this.firstMatch = firstMatch;
        this.reverseLocations = reverseLocations;
        this.requireMatch = requireMatch;
        this.distinctNames = distinctNames;
        this.showCancel = showCancel;
        this.onlyPlayable = onlyPlayable;
        this.searchedDecks = new Map();
    }

    getShowCancel(params) {
        if (this.showCancel === false) {
            return false;
        }

        const ability = params.ability ?? this.ability;
        if (ability) {
            return SearchCardsEffect.isVoluntaryAbility(ability);
        }

        return Boolean(this.showCancel || this.isCost || params.isCost);
    }

    async canRun(params) {
        if (!await super.canRun(params)) {
            return false;
        }

        if (!this.requireMatch) {
            return true;
        }

        return (await this.getOptions(params)).length > 0;
    }
    async getCostPaymentEffects(params) {
        if (this.firstMatch) {
            return [];
        }

        return await this.shouldPromptForPayment(params) ? [this] : [];
    }
    async shouldPromptForPayment(params, session) {
        const excludedCardIds = session?.getExcludedCardIds() || new Set();

        return !this.firstMatch &&
            (await this.getOptions(params, excludedCardIds)).length > 0;
    }
    async markKnownDeckOptions(cards, player) {
        const decks = new Set([
            player?.deck,
            ...(this.match?.players || []).map(targetPlayer => targetPlayer.deck),
            this.match?.scenario?.deck,
        ].filter(Boolean));

        await this.promisesSequential([...decks], async deck => {
            const knownCards = cards.filter(card =>
                Array.isArray(deck.cards) && deck.cards.includes(card));
            if (!knownCards.length) {
                return;
            }
            if (typeof deck.markKnown !== 'function') {
                throw new TypeError('SearchCardsEffect requires decks to track known cards.');
            }

            deck.markKnown(knownCards);
            await deck.refresh();
        });
    }
    getCostPaymentTitle() {
        return this.title;
    }
    async getOptions(params, excludedCardIds = new Set()) {
        return (await this.getOptionsWithLocations(
            params,
            excludedCardIds
        )).options;
    }
    async getOptionsWithLocations(params, excludedCardIds = new Set()) {
        const game = this.match;
        const {player} = params;
        const targetPlayers = this.playersTarget === TARGET_ALL_PLAYERS ?
                game.players :
                [player];
        const options = [];
        const optionsByLocation = new Map();
        const searchedDecks = new Map();
        const addOption = (card, location) => {
            options.push(card);
            if (!optionsByLocation.has(location)) {
                optionsByLocation.set(location, []);
            }
            optionsByLocation.get(location).push(card);
        };
        const referenceCard = typeof this.filter.name === 'string' ?
            this.ability?.card :
            undefined;
        const associatedSet = getAssociatedSet(referenceCard, game);
        const referenceCardType =
            getReferenceCardType(referenceCard);
        const referenceOptions = Array.from(
            {length: REFERENCE_PRIORITY_COUNT},
            () => []
        );
        let foundFirstMatch = false;

        for (const targetPlayer of targetPlayers) {
            for (const location of this.locations) {
                let cards = this.getCardsAtLocation(targetPlayer, location);
                if (location === PLACE_DECK) {
                    searchedDecks.set(targetPlayer.deck, targetPlayer);
                } else if (location === PLACE_ENCOUNTER_DECK_CARDS) {
                    const scenario = this.match.scenario;
                    searchedDecks.set(scenario.deck, scenario);
                }
                if ([PLACE_DECK, PLACE_ENCOUNTER_DECK_CARDS].includes(location) &&
                    this.topCount !== undefined) {
                    if (!Number.isSafeInteger(this.topCount) || this.topCount < 0) {
                        throw new TypeError('SearchCardsEffect topCount must be a non-negative integer.');
                    }
                    cards = cards.slice(0, this.topCount);
                }
                cards = cards.filter(card => !excludedCardIds.has(card.id));
                if (this.firstMatch && this.reverseLocations.includes(location)) {
                    cards = cards.slice().reverse();
                }

                for (const card of cards) {
                    const referencePriority = referenceCard ?
                        getReferencePriority(
                            card,
                            referenceCard,
                            associatedSet,
                            referenceCardType
                        ) :
                        -1;
                    if (referenceCard && referencePriority < 0) {
                        continue;
                    }
                    if (referenceCard && this.firstMatch &&
                        referenceOptions[referencePriority].length) {
                        continue;
                    }
                    if (!await checkFilter(card, this.filter, params)) {
                        continue;
                    }
                    if (this.onlyPlayable &&
                        !await canPlayCard(card, {
                            ...params,
                            player: targetPlayer,
                            checkPlayRestrictions: true,
                        })) {
                        continue;
                    }

                    if (referenceCard) {
                        referenceOptions[referencePriority].push({
                            card,
                            location,
                        });
                        if (this.firstMatch &&
                            referencePriority === REFERENCE_PRIORITY_SOURCE_CARD) {
                            foundFirstMatch = true;
                            break;
                        }
                    } else {
                        addOption(card, location);
                        if (this.firstMatch) {
                            foundFirstMatch = true;
                            break;
                        }
                    }
                }

                if (foundFirstMatch) {
                    break;
                }
            }
            if (foundFirstMatch) {
                break;
            }
        }

        if (referenceCard) {
            const highestPriorityOptions = referenceOptions.find(group =>
                group.length) || [];
            highestPriorityOptions.forEach(({card, location}) =>
                addOption(card, location));
        }

        this.searchedDecks = searchedDecks;
        return {
            options,
            groups: [...optionsByLocation].map(([place, cards]) => ({
                place,
                cards,
            })),
        };
    }
    getCardSelectionData({options, groups}, params) {
        const serializedCards = new Map(options.map(card =>
            [card, card.toObj(params)]));
        const data = {
            title: this.title,
            cards: options.map(card => serializedCards.get(card)),
            count: this.count,
            distinctNames: this.distinctNames,
            upTo: this.upTo,
        };
        if (new Set(this.locations).size > 1) {
            data.groups = groups.map(({place, cards}) => ({
                place,
                cards: cards.map(card => serializedCards.get(card)),
            }));
        }

        return data;
    }
    async preparePayment(params, session) {
        const {options, groups} = await this.getOptionsWithLocations(
            params,
            session.getExcludedCardIds()
        );
        const {player} = params;
        if (options.length === 0) {
            return {
                cards: [],
                generators: [],
                hand: [],
            };
        }

        await this.markKnownDeckOptions(options, player);
        const showCancel = this.getShowCancel(params);
        const response = await this.openDialog({
                dialogType: DIALOG_SELECT_CARD,
                targetPlayer: player,
                showCancel,
                hand: player.hand.cards.map(card => card.toObj(params)),
                data: this.getCardSelectionData({options, groups}, params),
        });
        if (!response) {
                if (!showCancel) {
                    throw new Error('La selección de cartas de búsqueda es obligatoria.');
                }

                return undefined;
        }

        const selected = response.selected || [];
        const selectedCards = selected.map(selectedCard => {
                const card = options.find(candidate => candidate.id === selectedCard.id);
                if (!card) {
                    throw new Error('La selección de cartas de búsqueda no es válida.');
                }

                return card;
        }        );

        if (!showCancel && !this.upTo && !selectedCards.length) {
            throw new Error('La selección de cartas de búsqueda es obligatoria.');
        }

        if (selectedCards.length) {
            this.setSelectedCards(params, selectedCards);
        }

        return {
                cards: selectedCards,
                generators: [],
                hand: [],
                reservedCards: selectedCards.filter(card =>
                    player.hand.cards.includes(card) ||
                    session.getExcludedCardIds().has(card.id)),
        };
    }

    getCardsAtLocation(player, location) {
        if (location === PLACE_ASIDE_MATCH) {
            return this.match.scenario.apart;
        } else if (location === PLACE_OUTSIDE_NEMESIS) {
            return player.superhero.nemesis;
        } else if (location === PLACE_DISCARD_PILE) {
            return player.deck.discardPile;
        } else if (location === PLACE_DECK) {
            return player.deck.cards;
        } else if (location === PLACE_HAND) {
            return player.hand.cards;
        } else if (location === PLACE_IN_PLAY) {
            return player.gameZone?.cards || [];
        } else if (location === PLACE_ENCOUNTER_DECK_CARDS) {
            return this.match.scenario.deck.cards;
        } else if (location === PLACE_ENCOUNTER_DISCARD) {
            return this.match.scenario.deck.discardPile;
        }

        return [];
    }

    async shuffleSearchedDecks(params) {
        if (this.searchedDecks.size === 0) {
            return;
        }
        if (!this.match) {
            throw new TypeError('SearchCardsEffect requires match context to shuffle searched decks.');
        }

        const searchedDecks = [...this.searchedDecks];
        for (const [deck] of searchedDecks) {
            if (!deck || typeof deck.shuffle !== 'function' ||
                typeof deck.refresh !== 'function') {
                throw new TypeError('SearchCardsEffect requires searched decks to support shuffling and refreshing.');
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
            match: this.match,
            selectedTarget: target,
        });
        await shuffleEffect.execute(params);
        await deck.refresh();
    }

    async execute(params) {
        const {player} = params;
        const {costPaymentSession} = params;

        this.setSelectedCards(params, []);

        if (this.firstMatch) {
            params.card = undefined;
        }
        
        const hasStagedPayment = costPaymentSession?.hasPayment(this) || false;
        const isPreparedWithoutPayment =
            costPaymentSession?.isPrepared(this) && !hasStagedPayment;

        if (isPreparedWithoutPayment) {
            return;
        }

        const {options, groups} = await this.getOptionsWithLocations(params);
        if (options.length === 0 && !hasStagedPayment) {
            await this.shuffleSearchedDecks(params);
            return;
        }

        if (this.firstMatch) {
            params.selectedCards = options;
            params.selectedCard = options[0];
            params.card = options[0];
            await this.shuffleSearchedDecks(params);
            return;
        }

        if (!hasStagedPayment) {
            await this.markKnownDeckOptions(options, player);
        }
        const showCancel = this.getShowCancel(params);
        const response = hasStagedPayment ?
            undefined :
            await this.openDialog({
                dialogType: DIALOG_SELECT_CARD,
                targetPlayer: player,
                showCancel,
                hand: player.hand.cards.map(card => card.toObj(params)),
                data: this.getCardSelectionData({options, groups}, params),
            });
        if (!hasStagedPayment && !response) {
            if (showCancel) {
                this.paymentCancelled = true;
                await this.shuffleSearchedDecks(params);
                return;
            }

            throw new Error('La selección de cartas de búsqueda es obligatoria.');
        }

        const selected = hasStagedPayment ?
            costPaymentSession.getPayment(this).cards :
            response?.selected;
        if (!showCancel && !this.upTo && !selected?.length) {
            throw new Error('La selección de cartas de búsqueda es obligatoria.');
        }
        if (showCancel && !this.upTo && !selected?.length) {
            this.paymentCancelled = true;
            await this.shuffleSearchedDecks(params);
            return;
        }
        if (selected && selected[0]) {
            // Guardamos el resultado en params para efectos encadenados
            params.selectedCards = selected.map(card =>
                typeof card === 'string' ?
                    options.find(candidate => candidate.id === card) :
                    options.find(candidate => candidate.id === card.id) || card);
            this.setSelectedCards(params, params.selectedCards);
            params.card = params.selectedCard;
        }
        await this.shuffleSearchedDecks(params);
    }
    setSelectedCards(params, selectedCards) {
        params.selectedCards = selectedCards;
        if (this.distinctNames) {
            const selectedNames = new Set();
            params.selectedCards = params.selectedCards.filter(card => {
                if (!card || selectedNames.has(card.name)) {
                    return false;
                }

                selectedNames.add(card.name);
                return true;
            });
        }
        params.selectedCard = params.selectedCards[0];
    }
}
