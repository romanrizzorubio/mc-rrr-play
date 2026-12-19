import {
    DIALOG_ENCOUNTERS_REVEAL,
    PRIORITY_CONSTANT,
    TARGET_FRIENDLY_CHARACTER,
    TARGET_YOU,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_INSTANT,
} from 'mc-shared';

import {DelayedEffect} from './delayed-effect.js';
import {DiscardFromGameEffect} from './discard-from-game-effect.js';
import {Effect} from './effect.js';
import {AttachEffect} from './attach-effect.js';
import {GetMaxAlliesEffect} from './get-max-allies-effect.js';
import {enforceRestrictedLimit} from '../utils/enforce-restricted-limit.js';
import {canPlayCard} from '../utils/card-play-utils.js';
import {checkCondition, path} from '../engine/utils.js';
import {defeatCharacterIfLethal} from '../utils/damage-resolution.js';
import {getAlliesCountingTowardLimit} from '../utils/ally-utils.js';
import {getScenarioZone} from '../utils/match-zone-utils.js';
import {removeCardFromDeck} from '../utils/remove-card-from-deck.js';


export class PutPlayEffect extends Effect {
    constructor({
        card,
        cardSource,
        cardCondition,
        controller,
        selectedTarget,
        maxAllyToDiscardId,
        restrictedCardToDiscardId,
        requirePlayable = false,
        showPutInPlayDialog = false,
        putInPlayDialogTitle = 'Puesto en juego',
    }) {
        super(arguments[0]);

        this.card = card;
        this.cardSource = cardSource;
        this.cardCondition = cardCondition;
        this.controller = controller;
        this.hasExplicitAttachTarget = selectedTarget !== undefined ||
            (Object.hasOwn(arguments[0], 'target') &&
                arguments[0].target !== TARGET_YOU);
        this.maxAllyToDiscardId = maxAllyToDiscardId;
        this.restrictedCardToDiscardId = restrictedCardToDiscardId;
        this.requirePlayable = requirePlayable;
        this.showPutInPlayDialog = showPutInPlayDialog;
        this.putInPlayDialogTitle = putInPlayDialogTitle;
        this.playabilityFailed = false;
    }
    getCard(params = {}) {
        if (this.card) {
            return this.card;
        }

        if (this.cardSource) {
            const sourceCards = path({
                ...params,
                match: params.match ?? this.match,
                ability: this.ability ?? params.ability,
            }, this.cardSource);
            if (sourceCards === undefined || sourceCards === null) {
                return undefined;
            }

            if (Array.isArray(sourceCards)) {
                return sourceCards.find(card =>
                    !this.cardCondition || checkCondition(card, this.cardCondition));
            }

            if (sourceCards && typeof sourceCards === 'object') {
                return !this.cardCondition ||
                    checkCondition(sourceCards, this.cardCondition) ?
                    sourceCards :
                    undefined;
            }

            throw new TypeError(
                'PutPlayEffect cardSource must resolve to a card or card list.'
            );
        }

        return params.selectedCard ??
            (this.selectedTarget?.isCard ? this.selectedTarget : undefined);
    }
    getController(params) {
        if (!this.controller) {
            return params.player;
        }

        if (typeof this.controller === 'string') {
            const controller = path({
                ...params,
                match: params.match ?? this.match,
                ability: this.ability ?? params.ability,
            }, this.controller);
            if (!controller) {
                throw new TypeError(
                    `PutPlayEffect controller path "${this.controller}" did not resolve.`
                );
            }

            return controller;
        }

        return this.controller;
    }
    getCardForEnterPlayTrigger(params = {}) {
        return this.getCard(params);
    }
    async canRun(params) {
        const card = this.getCard(params);
        const deferredCardSource = params.deferredOutputParams?.has(
            this.cardSource
        );
        if ((this.cardSource || this.requirePlayable) &&
            !card &&
            !deferredCardSource) {
            return false;
        }

        if (!this.requirePlayable || !card?.isPlayerCard) {
            return super.canRun(params);
        }

        this.playabilityFailed = false;
        if (!await super.canRun(params)) {
            this.playabilityFailed = true;
            return false;
        }

        this.playabilityFailed = !await canPlayCard(card, {
            ...params,
            player: this.getController(params),
        });

        return !this.playabilityFailed;
    }
    getTriggersEnds(params) {
        if (this.playabilityFailed) {
            return super.getTriggersEnds(params);
        }

        const card = this.getCard(params);
        if (!card) {
            return [];
        }

        const triggers = super.getTriggersEnds(params)
            .concat([TRIGGER_CARD_ENTER_PLAY]);

        return triggers;
    }
    getTriggersInit(params) {
        const triggers = super.getTriggersInit(params);
        const card = this.getCardForEnterPlayTrigger(params);

        if (card && !card.isInPlay) {
            triggers.push(TRIGGER_CARD_ENTER_PLAY);
        }

        return triggers;
    }
    async triggerInit(params) {
        const card = this.getCard(params);

        if (card &&
            !card.isInPlay &&
            card.abilities?.some(ability => ability.workBeforeEnterPlay)) {
            await card.initTriggers(params, {
                workBeforeEnterPlayOnly: true,
            });
        }

        return super.triggerInit(params);
    }
    getTriggersParams(params) {
        return {
            ...super.getTriggersParams(params),
            card: this.getCard(params),
        };
    }
    async execute(params) {
        const card = this.getCard(params);
        const controller = this.getController(params);
        const {selectedTarget} = this;
        this.playabilityFailed = false;

        if (!card) {
            return;
        }

        const isEnteringPlay = !card.isInPlay;
        if (!isEnteringPlay && !params.force) {
            return;
        }

        if (!await this.canPutCardInPlay(card, controller, params)) {
            return;
        }

        await this.resolvePutPlay(
            card,
            controller,
            selectedTarget,
            isEnteringPlay,
            params
        );
        if (isEnteringPlay && card.isInPlay && this.showPutInPlayDialog) {
            const responsiblePlayer = controller?.isPlayer ?
                controller :
                params.player;
            await this.openPublicDialog({
                dialogType: DIALOG_ENCOUNTERS_REVEAL,
                title: this.putInPlayDialogTitle,
                data: {
                    card: card.toObj(params),
                    horizontal: Boolean(card.isMainScheme || card.isSideScheme),
                },
            }, responsiblePlayer);
        }
    }
    async resolvePrepared(effectParams, triggersParams) {
        await super.resolvePrepared(effectParams, triggersParams);

        const card = this.getCard(effectParams);
        if (card?.isCharacter && card.isInPlay) {
            await defeatCharacterIfLethal(card, {
                match: this.match,
                params: effectParams,
            });
        }
    }
    async canPutCardInPlay(card, controller, params) {
        if (this.requirePlayable &&
            card.isPlayerCard &&
            !await canPlayCard(card, {
                ...params,
                player: controller,
            })) {
            this.playabilityFailed = true;
            return false;
        }

        if (card.isPlayerCard && this.match.isUniqueCard(card)) {
            this.playabilityFailed = this.requirePlayable;
            return false;
        }

        return true;
    }
    async resolvePutPlay(card, controller, selectedTarget, isEnteringPlay, params) {
        const gameZone = this.getControllerZone(card, controller, params);
        await this.addToController(
            card,
            controller,
            isEnteringPlay,
            gameZone,
            params
        );
        await card.initTriggers(params);
        this.initializeCardState(card);
        await this.attachCard(card, controller, selectedTarget, params);
        await this.enforceRestrictedCardLimit(card, controller);
        this.initializeSideScheme(card, isEnteringPlay);
        await this.refreshControllerZone(card, controller, gameZone);

        if (card.isAlly) {
            await this.resolveMaxAllies(card, params);
        }

        if (card.triggerInstant) {
            await this.trigger(PRIORITY_CONSTANT, TRIGGER_INSTANT, params);
        }
    }
    getControllerZone(card, controller, params) {
        if (controller && controller === this.match?.scenario) {
            return (card.isMain ? card.scenarioZone : undefined) ??
                getScenarioZone(this.match, params.player);
        }

        return controller?.gameZone;
    }
    async addToController(
        card,
        controller,
        isEnteringPlay,
        gameZone = controller?.gameZone,
        params
    ) {
        if (!controller) {
            return;
        }

        await this.removeFromOwnerHand(card);
        await this.removeFromOwnerDeck(card, params);
        this.removeFromScenarioAside(card);

        if (isEnteringPlay && this.resetsDamageOnEntry(card)) {
            card.damage = 0;
        }

        if (!card.isMinion) {
            gameZone.addToGameZone(card);
        }
        card.controller = controller;
    }
    removeFromScenarioAside(card) {
        const scenario = this.match?.scenario;
        const asideIndex = scenario?.apart?.indexOf(card) ?? -1;
        if (asideIndex >= 0) {
            scenario.apart.splice(asideIndex, 1);
        }

        this.match?.players?.forEach(player => {
            const nemesisIndex = player.superhero?.nemesis?.indexOf(card) ?? -1;
            if (nemesisIndex >= 0) {
                player.superhero.nemesis.splice(nemesisIndex, 1);
            }
        });
    }
    async removeFromOwnerHand(card) {
        const ownerHand = card.owner?.hand;
        if (!ownerHand?.cards?.includes(card)) {
            return;
        }

        ownerHand.discardHand(card);
        await ownerHand.refresh();
    }
    async removeFromOwnerDeck(card, params = {}) {
        const selectedCardDeck = params.selectedCard === card ?
            params.selectedCardDeck :
            undefined;
        const removedFromSelectedDeck = await removeCardFromDeck(
            card,
            selectedCardDeck
        );

        if (!removedFromSelectedDeck &&
            selectedCardDeck &&
            selectedCardDeck !== card.owner?.deck) {
            await removeCardFromDeck(card);
        }
    }
    resetsDamageOnEntry(card) {
        return card.isAlly || card.isMinion || card.isSuperhero || card.isVillain;
    }
    initializeCardState(card) {
        if (card.uses) {
            card.counters = card.uses;
        }

        if (card.toughness) {
            card.setTough();
        }
    }
    async attachCard(card, controller, selectedTarget, params) {
        const printedCard = card.currentSide?.card ?? card.card;
        if (!card.isAttachable || printedCard?.attach === TARGET_YOU) {
            return;
        }

        if (this.hasExplicitAttachTarget && !selectedTarget) {
            return;
        }

        const attachEffect = this.hasExplicitAttachTarget ?
            new AttachEffect({
                card,
                selectedTarget,
                player: controller,
                match: this.match,
            }) :
            printedCard.createAttachEffect(card);
        await attachEffect.runEffect(params);
    }
    async enforceRestrictedCardLimit(card, controller) {
        if (controller?.isPlayer && card.restricted) {
            await enforceRestrictedLimit(
                controller,
                this.match,
                this.restrictedCardToDiscardId
            );
        }
    }
    initializeSideScheme(card, isEnteringPlay) {
        if (card.isSideScheme) {
            card.initScheme();
            if (isEnteringPlay && card.hinder) {
                card.placeThreat(card.hinder);
            }
        }
    }
    async refreshControllerZone(card, controller, gameZone = controller?.gameZone) {
        if (!card.isMinion && !card.attachedTo && gameZone) {
            await gameZone.refresh();
        }
    }
    async resolveMaxAllies(card, params) {
        const {player} = params;
        const getMaxAlliesEffect = new GetMaxAlliesEffect({
            match: this.match,
        });

        await getMaxAlliesEffect.runEffect(params);

        const allies = getAlliesCountingTowardLimit(player.allies);
        if (allies.length <= getMaxAlliesEffect.maxAllies) {
            return;
        }

        const discardFromGameEffect = new DiscardFromGameEffect({
            target: TARGET_FRIENDLY_CHARACTER,
            condition: {
                isAlly: true,
                countsTowardAllyLimit: true,
            },
            match: this.match,
        });
        this.selectAllyToDiscard(allies, discardFromGameEffect);

        const delayedEffectTarget =
            typeof params.effect?.createDelayedEffect === 'function' ?
                params.effect :
                this;
        const delayed = new DelayedEffect({
            selectedTarget: delayedEffectTarget,
            effect: discardFromGameEffect,
            match: this.match,
        });
        await delayed.runEffect({
            ...params,
            card,
        });
    }
    selectAllyToDiscard(allies, discardFromGameEffect) {
        if (this.maxAllyToDiscardId === undefined) {
            return;
        }

        const allyToDiscard = allies.find(ally =>
            ally.id === this.maxAllyToDiscardId);
        if (!allyToDiscard) {
            throw new Error('El aliado seleccionado para descartar ya no está en juego.');
        }
        discardFromGameEffect.selectedTarget = allyToDiscard;
    }
    isResolved() {
        return !this.playabilityFailed;
    }
}