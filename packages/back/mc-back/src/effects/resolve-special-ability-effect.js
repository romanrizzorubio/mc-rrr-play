import {
    PLACE_IN_PLAY,
    TARGET_YOU,
} from 'mc-shared';
import {SpecialAbility} from '../abilities/misc/special-ability.js';
import {checkCondition, path} from '../engine/utils.js';
import {selectItemForResolution} from '../utils/select-item-for-resolution.js';

import {Effect} from './effect.js';

const SELECT_SPECIAL_ABILITY_TITLE = '¿Qué capacidad Especial quieres resolver?';

export class ResolveSpecialAbilityEffect extends Effect {
    constructor({
        cards: cardsSource,
        locations = [PLACE_IN_PLAY],
        filter = {},
        resolveAll = false,
        target = TARGET_YOU,
        deckId,
        position,
        selectionTitle = SELECT_SPECIAL_ABILITY_TITLE,
        nextSelectionTitle = selectionTitle,
        showSingleCardDialog = false,
    }) {
        super({...arguments[0], target});
        this.cardsSource = cardsSource;
        this.locations = locations;
        this.filter = filter;
        this.resolveAll = resolveAll;
        this.deckId = deckId;
        this.position = position;
        this.selectionTitle = selectionTitle;
        this.nextSelectionTitle = nextSelectionTitle;
        this.showSingleCardDialog = showSingleCardDialog;
        this.cards = [];
    }

    getCardsToResolve(params) {
        if (this.cardsSource === undefined) {
            return undefined;
        }

        const effectParams = {
            ...params,
            match: params.match ?? this.match,
        };
        const cards = typeof this.cardsSource === 'string' ?
            path(effectParams, this.cardsSource) :
            this.cardsSource;
        if (!Array.isArray(cards)) {
            throw new TypeError(
                'ResolveSpecialAbilityEffect cards must resolve to a card list.'
            );
        }

        return cards.slice();
    }

    async getAvailableAbilities(
        params,
        resolvedCards,
        isLastStep,
        cardsToResolve
    ) {
        const {player} = params;
        const available = [];
        const abilityParams = {
            ...params,
            match: params.match ?? this.match,
            isLastStep,
        };

        const selectedCards = Array.isArray(this.selectedTarget) ?
            this.selectedTarget.filter(card => card?.isCard) :
            this.selectedTarget?.isCard ?
                [this.selectedTarget] :
                undefined;
        const cards = selectedCards ??
            cardsToResolve ??
            this.locations.flatMap(location =>
                location === PLACE_IN_PLAY ?
                    player.gameZone.cards :
                    []
            );

        for (const gameCard of cards) {
            if (resolvedCards.has(gameCard) ||
                (cardsToResolve && !gameCard.isInPlay) ||
                !checkCondition(gameCard.card, this.filter)) {
                continue;
            }

            const ability = gameCard.abilities.find(candidate =>
                candidate instanceof SpecialAbility);
            if (!ability) {
                continue;
            }

            ability.prepareEffect();
            if (await ability.canRun(abilityParams)) {
                available.push({gameCard, ability});
            }
        }

        return available;
    }

    async selectAbility(available, closeOnResponse, player, title) {
        return selectItemForResolution({
            items: available,
            openDialog: dialog => this.openDialog(dialog),
            targetPlayer: player,
            title,
            getCard: ({gameCard}) => gameCard.toObj(),
            getText: ({gameCard}) => gameCard.card.name,
            closeOnResponse,
            showSingleCardDialog: this.showSingleCardDialog,
            invalidSelectionMessage:
                'La selección de la capacidad especial no es válida.',
        });
    }

    async execute(params) {
        const resolvedCards = new Set();
        const cardsToResolve = this.getCardsToResolve(params);
        this.cards = cardsToResolve ?? [];

        while (true) {
            let isLastStep = !this.resolveAll;
            let available = await this.getAvailableAbilities(
                params,
                resolvedCards,
                isLastStep,
                cardsToResolve
            );
            if (available.length === 0) {
                return;
            }

            if (this.resolveAll && available.length === 1) {
                const lastStepAvailable = await this.getAvailableAbilities(
                    params,
                    resolvedCards,
                    true,
                    cardsToResolve
                );
                if (lastStepAvailable.length === 0) {
                    return;
                }
                if (lastStepAvailable.length === 1) {
                    available = lastStepAvailable;
                    isLastStep = true;
                }
            }

            const selected = await this.selectAbility(
                available,
                isLastStep,
                params.player,
                resolvedCards.size === 0 ?
                    this.selectionTitle :
                    this.nextSelectionTitle
            );
            params.selectedCard = selected.gameCard;
            params.selectedCards = [selected.gameCard];

            await selected.ability.resolveAbility({
                ...params,
                isLastStep,
            });
            resolvedCards.add(selected.gameCard);

            if (!this.resolveAll) {
                return;
            }
        }
    }
}
