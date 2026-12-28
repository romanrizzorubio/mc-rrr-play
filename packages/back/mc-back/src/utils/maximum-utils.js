import {TARGET_PLAYER} from 'mc-shared';

import {checkConditionWithEffectiveTraits} from './effective-condition.js';

const getCardDefinition = card =>
    card?.currentSide?.card ?? card?.card ?? card;

const getCardsControlledInPlay = player => {
    const cards = [];
    const pending = [
        ...(player?.gameZone?.inPlayCards ??
            player?.gameZone?.cards ??
            []),
    ];
    const seen = new Set();

    while (pending.length) {
        const card = pending.shift();
        if (!card || seen.has(card)) {
            continue;
        }

        seen.add(card);
        cards.push(card);
        pending.push(...(card.attached ?? []));
    }

    return cards;
};

const hasSamePrintedCard = (card, printedCard) => {
    const definition = getCardDefinition(card);

    return definition?.id === printedCard?.id ||
        card?.sides?.some(side =>
            getCardDefinition(side)?.id === printedCard?.id) ||
        false;
};

const matchesCondition = (card, player, condition) => {
    const context = Object.assign(Object.create(card), {
        card,
        player,
        target: card,
    });

    return checkConditionWithEffectiveTraits(context, condition);
};

export const canPlayCardWithMaximum = async (card, player) => {
    if (!player || player.isPlayer === false) {
        return false;
    }

    const cardDefinition = getCardDefinition(card);
    const maximum = cardDefinition?.maximum;
    const hasPlayerMaximum = maximum?.target === TARGET_PLAYER;
    const cardsInPlay = getCardsControlledInPlay(player);
    const maximumConditions = [
        ...(hasPlayerMaximum && maximum.condition ? [maximum] : []),
        ...cardsInPlay
            .map(existing => getCardDefinition(existing)?.maximum)
            .filter(existingMaximum =>
                existingMaximum?.target === TARGET_PLAYER &&
                existingMaximum.condition),
    ];

    if (!hasPlayerMaximum && !maximumConditions.length) {
        return true;
    }

    if (hasPlayerMaximum &&
        !maximum.condition &&
        (cardsInPlay.some(existing =>
            hasSamePrintedCard(existing, cardDefinition)) ||
            hasSamePrintedCard(
                player.getPrintedCard?.(cardDefinition.id),
                cardDefinition
            ))) {
        return false;
    }

    for (const maximumCondition of maximumConditions) {
        if (!Number.isSafeInteger(maximumCondition.count) ||
            maximumCondition.count < 1) {
            throw new TypeError(
                'A player maximum count must be a positive integer.'
            );
        }
        if (!await matchesCondition(
            card,
            player,
            maximumCondition.condition
        )) {
            continue;
        }

        let matchingCards = 0;
        for (const existing of cardsInPlay) {
            if (await matchesCondition(
                existing,
                player,
                maximumCondition.condition
            )) {
                matchingCards++;
            }
        }
        if (matchingCards >= maximumCondition.count) {
            return false;
        }
    }

    return true;
};
