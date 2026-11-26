import {GetMaxAlliesEffect} from '../effects/get-max-allies-effect.js';
import {ValidTarget} from '../targets/valid-target.js';
import {getAlliesCountingTowardLimit} from './ally-utils.js';
import {EFFECT_RESOLUTION_CONTEXT} from './effect-resolution-context.js';
import {
    enforceRestrictedLimit,
    getRestrictedCards,
    getRestrictedLimit,
} from './enforce-restricted-limit.js';

function getPlayerAllies(player) {
    return Array.isArray(player.allies) ?
        player.allies :
        player.gameZone.cards.filter(card => card.isAlly);
}

export async function getMaxAllies(player, match) {
    const effect = new GetMaxAlliesEffect({match});
    await effect.runEffect({match, player});

    return effect.maxAllies;
}

export async function enforceAllyLimit(
    player,
    match,
    discardCard,
    selectedAllyId
) {
    if (typeof discardCard !== 'function') {
        throw new TypeError('Ally-limit enforcement requires a discard function.');
    }

    const validTarget = new ValidTarget({match});
    while (true) {
        const allies = getAlliesCountingTowardLimit(getPlayerAllies(player));
        const maxAllies = await getMaxAllies(player, match);
        if (allies.length <= maxAllies) {
            return;
        }

        const selectedAlly = selectedAllyId === undefined ?
            undefined :
            allies.find(ally => ally.id === selectedAllyId);
        selectedAllyId = undefined;

        const allyToDiscard = selectedAlly || await validTarget.selectFrom(
            allies,
            {
                player,
                dialogTitle: 'Elige un aliado para descartar',
            }
        );
        if (!allyToDiscard) {
            throw new Error('Debe elegirse un aliado para descartar.');
        }

        await discardCard(allyToDiscard);
    }
}

export async function enforcePlayerCardLimits(player, match, discardCard) {
    if (typeof discardCard !== 'function') {
        throw new TypeError(
            'Player card-limit enforcement requires a discard function.'
        );
    }

    while (true) {
        await enforceRestrictedLimit(
            player,
            match,
            undefined,
            discardCard
        );
        await enforceAllyLimit(player, match, discardCard);

        const restrictedLimit = await getRestrictedLimit(player, match);
        const maxAllies = await getMaxAllies(player, match);
        if (getRestrictedCards(player).length <= restrictedLimit &&
            getAlliesCountingTowardLimit(getPlayerAllies(player)).length <= maxAllies) {
            return;
        }
    }
}

export async function schedulePlayerCardLimitEnforcement(
    params,
    player,
    match,
    discardCard
) {
    if (!player?.isPlayer ||
        !Array.isArray(player.gameZone?.cards)) {
        return;
    }

    const enforce = () =>
        enforcePlayerCardLimits(player, match, discardCard);
    const resolutionContext = params?.[EFFECT_RESOLUTION_CONTEXT];
    if (resolutionContext) {
        resolutionContext.afterResolution.set(player, enforce);
        return;
    }

    await enforce();
}
