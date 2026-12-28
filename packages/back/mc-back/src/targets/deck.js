import {
    TARGET_ALL_DECKS,
    TARGET_ANY_DECK,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENCOUNTER_DECK_CARDS,
    TARGET_ENCOUNTER_DISCARD,
    TARGET_PLAYER_EXTRA_DECK,
    TARGET_PLAYER_EXTRA_DECK_DISCARD,
    TARGET_PLAYER_DISCARD,
    TARGET_ANY_PLAYER,
    TARGET_PLAYER_DECK,
    TARGET_TOP_CARD,
} from 'mc-shared';
import {filterTargetsByCondition} from '../utils/target-condition-utils.js';
import {getPlayersFor} from '../utils/match-zone-utils.js';

const getPlayerExtraDeck = ({player, effect, targetEffect}) => {
    const target = targetEffect || effect;
    const deckId = target?.deckId;
    if (!player || typeof deckId !== 'string') {
        return undefined;
    }

    return typeof player.getExtraDeck === 'function' ?
        player.getExtraDeck(deckId) :
        player.extraDecks?.[deckId];
};

export const deckAndDeckTargets = {
    [TARGET_ALL_DECKS]: ({match, condition}) => filterTargetsByCondition([
        match.scenario?.deck,
        ...match.players.map(player => player.deck),
    ].filter(Boolean), condition),
    [TARGET_ANY_DECK]: params =>
        deckAndDeckTargets[TARGET_ALL_DECKS](params),
    [TARGET_ENCOUNTER_DECK]: ({match}) => [match.scenario.deck],
    [TARGET_ENCOUNTER_DECK_CARDS]: ({condition, match}) =>
        filterTargetsByCondition(match.scenario.deck.cards, condition),
    [TARGET_ENCOUNTER_DISCARD]: ({condition, match}) =>
        filterTargetsByCondition(match.scenario.deck.discardPile, condition),
    [TARGET_PLAYER_DISCARD]: ({condition, player}) => {
        if (!player || !player.deck) {
            return [];
        }

        return filterTargetsByCondition(
            player.deck.discardPile,
            condition
        );
    },
    [TARGET_PLAYER_DECK]: ({player}) =>
        player?.deck ? [player.deck] : [],
    [TARGET_PLAYER_EXTRA_DECK]: params => {
        const deck = getPlayerExtraDeck(params);
        const target = params.targetEffect || params.effect;

        if (target?.position === TARGET_TOP_CARD) {
            return filterTargetsByCondition(
                deck?.cards?.length ? [deck.cards[0]] : [],
                params.condition
            );
        }

        return filterTargetsByCondition(deck ? [deck] : [], params.condition);
    },
    [TARGET_PLAYER_EXTRA_DECK_DISCARD]: params => {
        const deck = getPlayerExtraDeck(params);

        return filterTargetsByCondition(
            deck?.discardPile || [],
            params.condition
        );
    },
    [TARGET_ANY_PLAYER]: ({match, player, condition}) =>
        filterTargetsByCondition(getPlayersFor(match, player), condition),
};
