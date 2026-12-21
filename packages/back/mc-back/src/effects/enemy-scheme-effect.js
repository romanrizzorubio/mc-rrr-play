import {
    STATUS_CONFUSED,
    TARGET_MAIN_SCHEME,
    TRIGGER_CHARACTER_SCHEMES,
} from 'mc-shared';

import {Calc} from '../engine/calc.js';
import {
    getMainSchemeFor,
    getScenarioZoneForCard,
} from '../utils/match-zone-utils.js';
import {EnemyActivationEffect} from './enemy-activation-effect.js';
import {PlaceThreatEffect} from './place-threat-effect.js';

export class EnemySchemeEffect extends EnemyActivationEffect {
    constructor(params = {}) {
        const villainZone = params.match?.scenario?.sharedScenarioTracks &&
            params.enemy?.isVillain ?
            getScenarioZoneForCard(params.match, params.enemy) :
            undefined;
        const selectedTarget = params.selectedTarget ??
            villainZone?.currentScheme?.currentSide;

        super({
            ...params,
            ...(selectedTarget ? {selectedTarget} : {}),
            isScheme: true,
            target: params.target ?? TARGET_MAIN_SCHEME,
        });

        this.schemeModifierCalc = params.schemeModifierCalc;
        this.schemeModifier = params.schemeModifier ?? 0;
        if (!Number.isFinite(this.schemeModifier)) {
            throw new TypeError(
                'EnemySchemeEffect schemeModifier must be a finite number.'
            );
        }
        this.modifyScheme = 0;
        this._schemeModifierResolved = false;
        this.preventThreat = 0;
        this.threatPlaced = 0;
    }
    resetForResolution() {
        super.resetForResolution();
        this.modifyScheme = 0;
        this._schemeModifierResolved = false;
        this.preventThreat = 0;
        this.threatPlaced = 0;
    }
    getSchemePlayer(params = {}) {
        const character = this.character;
        const engagedPlayer = character?.isMinion &&
            character.engaged?.isPlayer ?
            character.engaged :
            undefined;
        const player = engagedPlayer ??
            (params.player?.isPlayer ? params.player : undefined) ??
            this.match?.initialPlayer ??
            params.player;

        if (!player) {
            throw new TypeError(
                'EnemySchemeEffect requires a player for scheme resolution.'
            );
        }

        return player;
    }
    canRun(params) {
        const scheme = this.selectedTarget ??
            getMainSchemeFor(this.match, this.getSchemePlayer(params));
        return scheme?.completed ? false : super.canRun(params);
    }
    filterTarget(card, params) {
        return card.canScheme?.() !== false &&
            super.filterTarget(card, params);
    }
    canContinueActivation() {
        const scheme = this.selectedTarget ??
            getMainSchemeFor(this.match, this.player);
        if (scheme?.completed && !this.threatPlaced) {
            this.activationInterrupted = true;
            return false;
        }
        return super.canContinueActivation();
    }
    resolveParams(params = {}) {
        return {
            ...params,
            player: this.getSchemePlayer(params),
        };
    }
    getTargetDialog({player} = {}) {
        const schemePlayer = this.getSchemePlayer({player});
        const target = schemePlayer?.superhero?.currentSide;

        if (!target) {
            throw new TypeError(
                'EnemySchemeEffect requires a player with a superhero side for its activation dialog.'
            );
        }

        return target;
    }
    getTriggersParams(params) {
        return {
            ...super.getTriggersParams(params),
            player: this.getSchemePlayer(params),
        };
    }
    getBoostTarget(params = {}) {
        return this.getSchemePlayer(params);
    }
    getTriggersEnds(params) {
        const triggers = super.getTriggersEnds(params);

        return this.character?.isCharacter ?
            triggers.concat([TRIGGER_CHARACTER_SCHEMES]) :
            triggers;
    }
    async resolveStatus(params) {
        await this.showActivationSkippedDialog(
            STATUS_CONFUSED,
            `${this.character.name} estaba confundido y no ejecuta el plan.`,
            params,
        );

        return super.resolveStatus(params);
    }
    async getSchemeValue(params) {
        const {character} = this;
        const schemeParams = this.resolveParams(params);

        if (this.schemeModifierCalc && !this._schemeModifierResolved) {
            const modifier = await new Calc(this.schemeModifierCalc).calculate({
                ...schemeParams,
                match: schemeParams.match ?? this.match,
                effect: this,
            });
            if (!Number.isFinite(modifier)) {
                throw new TypeError(
                    'EnemySchemeEffect requires a finite scheme modifier.'
                );
            }

            this.modifyScheme += modifier;
            this._schemeModifierResolved = true;
        }

        return await character.getSchemeValue(schemeParams) +
            this.modifyScheme +
            this.schemeModifier;
    }
    async getActivationCharacterData(params) {
        const schemeParams = this.resolveParams(params);
        const scheme = await this.getSchemeValue(schemeParams);

        return this.getCharacterDialogData(
            this.character,
            schemeParams,
            {scheme}
        );
    }
    getTitleDialog() {
        const {character} = this;

        return `${character.name} ejecuta el Plan`;
    }
    getDialogEmphasizedStat() {
        return 'scheme';
    }
    async execute(params) {
        const schemeParams = this.resolveParams(params);
        const {preventThreat} = this;

        await this.dealBoostCards(schemeParams);
        if (!this.canContinueActivation()) {
            return;
        }
        await this.showBoostCards();
        if (!this.canContinueActivation()) {
            return;
        }
        const boost = await this.resolveBoostCards(schemeParams);
        if (!this.canContinueActivation()) {
            return;
        }
        const schValue = await this.getSchemeValue(schemeParams);
        if (!this.canContinueActivation()) {
            return;
        }
        let threat = schValue + boost - preventThreat;
        if (threat < 0) {
            threat = 0;
        }

        const placeThreatEffect = new PlaceThreatEffect({
            threat,
            isScheme: true,
            match: this.match,
            selectedTarget: this.selectedTarget,
            activation: this.activation,
            ability: this.ability,
        });

        await placeThreatEffect.runEffect(schemeParams);
        this.threatPlaced = placeThreatEffect.resolved ?
            placeThreatEffect.threat :
            0;
    }
}