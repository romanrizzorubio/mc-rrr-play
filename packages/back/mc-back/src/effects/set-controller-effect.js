import {Effect} from './effect.js';
import {path} from '../engine/utils.js';
import {schedulePlayerCardLimitEnforcement} from '../utils/enforce-player-card-limits.js';
import {DiscardFromGameEffect} from './discard-from-game-effect.js';

export class SetControllerEffect extends Effect {
    constructor({controller}) {
        super(arguments[0]);

        this.controller = controller;
        this.limitAffectedPlayers = new Set();
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.limitAffectedPlayers = new Set();
    }
    getController(params) {
        const controller = typeof this.controller === 'string' ?
            path({
                ...params,
                match: params.match ?? this.match,
            }, this.controller) :
            this.controller;

        if (!controller?.gameZone?.addToGameZone) {
            throw new TypeError(
                'SetControllerEffect requires a controller with a game zone.'
            );
        }

        return controller;
    }
    filterTarget(target, _params) {
        return Boolean(target?.isCard) &&
            super.filterTarget.apply(this, arguments);
    }
    async execute(params) {
        const card = this.selectedTarget;
        const controller = this.getController(params);

        if (!card || card.controller === controller) {
            return;
        }

        const oldZone = [
            card.scenarioZone,
            card.controller?.gameZone,
        ].find(zone => zone?.cards?.includes(card));
        if (!oldZone) {
            throw new Error(
                `No se encontró la zona de juego actual de "${card.name}".`
            );
        }

        const oldController = card.controller;
        oldZone.remove(card);
        controller.gameZone.addToGameZone(card);
        card.controller = controller;
        card.scenarioZone = controller.scenarioZone;
        await card.initTriggers(params);
        if (oldController?.isPlayer) {
            this.limitAffectedPlayers.add(oldController);
        }
        if (controller.isPlayer) {
            this.limitAffectedPlayers.add(controller);
        }
        await oldZone.refresh();
        await controller.gameZone.refresh();
    }
    async resolvePrepared(effectParams, triggersParams) {
        await super.resolvePrepared(effectParams, triggersParams);

        for (const player of this.limitAffectedPlayers) {
            await schedulePlayerCardLimitEnforcement(
                effectParams,
                player,
                this.match,
                card => DiscardFromGameEffect.discardCardForPlayerLimit(
                    card,
                    this.match,
                    player
                )
            );
        }
    }
}
