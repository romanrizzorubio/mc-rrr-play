import {ValidTarget} from '../targets/valid-target.js';
import {GetMaxRestrictedEffect} from '../effects/get-max-restricted-effect.js';

export function getRestrictedCards(player) {
    return player.gameZone.cards.filter(card => card.restricted);
}

export async function getRestrictedLimit(player, match, candidateCard) {
    const restrictedCards = getRestrictedCards(player);
    if (candidateCard?.restricted && !restrictedCards.includes(candidateCard)) {
        restrictedCards.push(candidateCard);
    }

    const effect = new GetMaxRestrictedEffect({match, restrictedCards});
    await effect.runEffect({match, player});

    return effect.maxRestricted;
}

export async function enforceRestrictedLimit(
    player,
    match,
    selectedCardId,
    discardCard = card => card.discard()
) {
    const validTarget = new ValidTarget({match});

    while (getRestrictedCards(player).length >
        await getRestrictedLimit(player, match)) {
        const restrictedCards = getRestrictedCards(player);
        const selectedCard = selectedCardId !== undefined ?
            restrictedCards.find(card => card.id === selectedCardId) :
            undefined;
        selectedCardId = undefined;

        const cardToDiscard = selectedCard || await validTarget.selectFrom(
            restrictedCards,
            {
                player,
                dialogTitle: 'Elige una carta restringida para descartar',
            }
        );
        if (!cardToDiscard) {
            throw new Error('Debe elegirse una carta restringida para descartar.');
        }

        await discardCard(cardToDiscard);
    }
}
