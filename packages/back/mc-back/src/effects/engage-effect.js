import {
    DIALOG_ENCOUNTERS_REVEAL,
    TRIGGER_ENGAGE_HERO,
    TRIGGER_ENGAGE_PLAYER,
    TRIGGER_THIS_ENGAGES,
} from 'mc-shared';

import {PutPlayEffect} from './put-play-effect.js';


export class EngageEffect extends PutPlayEffect {
    constructor({
        checkUniqueAfterEntryInterrupt = false,
        deferEngageTriggers = false,
        cardShownInRevealDialog = false,
    }) {
        super(arguments[0]);

        this.checkUniqueAfterEntryInterrupt = checkUniqueAfterEntryInterrupt;
        this.deferEngageTriggers = deferEngageTriggers;
        this.cardShownInRevealDialog = cardShownInRevealDialog;
        this.didEngage = false;
        this.enteredPlay = false;
        this.uniqueConflict = false;
    }
    getCard(params = {}) {
        return super.getCard(params) ||
            (!this.cardSource && params.card?.isMinion ? params.card : undefined);
    }
    getController(params) {
        const match = params.match ?? this.match;
        const scenario = match?.scenario;
        if (!scenario) {
            throw new TypeError('EngageEffect requires a scenario controller.');
        }

        if (this.controller && super.getController(params) !== scenario) {
            throw new TypeError(
                'EngageEffect minions must be controlled by the scenario.'
            );
        }

        return scenario;
    }
    async canRun(params) {
        this.didEngage = false;
        this.enteredPlay = false;

        const card = this.getCard(params);
        if (card?.isMinion &&
            card.isInPlay &&
            card.engaged === this.selectedTarget) {
            return false;
        }

        return super.canRun(params);
    }
    getTriggersEnds(params) {
        const triggerTypes = this.enteredPlay ?
            super.getTriggersEnds(params) :
            [];
        if (!this.didEngage || !this.getCard(params)?.isMinion) {
            return triggerTypes;
        }

        return this.deferEngageTriggers ?
            triggerTypes :
            triggerTypes.concat([
                TRIGGER_ENGAGE_PLAYER,
                TRIGGER_ENGAGE_HERO,
                TRIGGER_THIS_ENGAGES,
            ]);
    }
    getForcedInterruptTriggersEnds() {
        return this.didEngage && !this.deferEngageTriggers ?
            [TRIGGER_ENGAGE_PLAYER, TRIGGER_THIS_ENGAGES] :
            [];
    }
    isResolved() {
        return this.didEngage && super.isResolved();
    }
    getTriggersParams(params) {
        return {
            ...super.getTriggersParams(params),
            card: this.getCard(params),
        };
    }
    async resolveDeferredEngageTriggers(params) {
        if (!this.deferEngageTriggers ||
            !this.didEngage ||
            !this.resolved) {
            return;
        }

        await this.triggerEnds(
            this.getTriggersParams({
                ...params,
                player: this.selectedTarget,
            }),
            {
                triggerTypes: [
                    TRIGGER_ENGAGE_PLAYER,
                    TRIGGER_ENGAGE_HERO,
                    TRIGGER_THIS_ENGAGES,
                ],
                interruptTriggerTypes: [
                    TRIGGER_ENGAGE_PLAYER,
                    TRIGGER_THIS_ENGAGES,
                ],
                resolveDelayedEffects: false,
            }
        );
    }
    async execute(params) {
        this.didEngage = false;
        this.enteredPlay = false;
        this.uniqueConflict = false;

        const card = this.getCard(params);
        if (!card) {
            return;
        }
        if (!card.isMinion) {
            throw new Error('Only minions can be engaged.');
        }

        const {selectedTarget} = this;
        const wasInPlay = card.isInPlay;
        if (this.checkUniqueAfterEntryInterrupt &&
            !wasInPlay &&
            this.match.isUniqueCard(card)) {
            this.uniqueConflict = true;
            return;
        }

        const controller = this.getController(params);
        if (!selectedTarget || typeof selectedTarget.engage !== 'function') {
            throw new Error('EngageEffect requires a player target.');
        }
        if (wasInPlay && card.engaged === selectedTarget) {
            return;
        }

        await super.execute(params);
        if (!wasInPlay && !card.controller) {
            return;
        }

        const previousPlayer = card.engaged;
        if (previousPlayer) {
            previousPlayer.removeEngaged(card);
        }
        card.controller = controller;
        selectedTarget.engage(card);
        card.engaged = selectedTarget;
        this.didEngage = true;
        this.enteredPlay = !wasInPlay;

        await selectedTarget.refresh();

        if (this.enteredPlay && !this.cardShownInRevealDialog) {
            await this.openPublicDialog({
                dialogType: DIALOG_ENCOUNTERS_REVEAL,
                title: 'Esbirro enfrentado a',
                data: {
                    card: card.toObj(params),
                },
            }, selectedTarget);
        }
    }
}