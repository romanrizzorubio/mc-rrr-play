import {
    PRIORITY_FORCED_INTERRUPT,
    PRIORITY_FORCED_RESPONSE,
    PRIORITY_INTERRUPT,
    EFFECT_CATEGORY_LEAVE_PLAY,
    TRIGGER_ATTACHED_DEFEAT,
    TRIGGER_CHARACTER_DEFEATED,
    TRIGGER_CHARACTER_WOULD_BE_DEFEATED,
    TRIGGER_THIS_DEFEAT,
    TRIGGER_THIS_DEFEAT_MINION,
    TRIGGER_SIDE_SCHEME_DEFEATED,
    TRIGGER_YOU_DEFEAT_MINION,
    TRIGGER_YOU_DEFEAT_SIDE_SCHEME,
    TRIGGER_YOUR_HERO_ATTACK_DEFEAT_ENEMY
} from 'mc-shared';

import {Effect} from './effect.js';

export class DefeatEffect extends Effect {
    constructor() {
        super(arguments[0]);

        this.refreshTarget = false;
        this.prevented = false;
        this.defeated = false;
        this.synchronizedDefeatNotAllowed = false;
        this.defeatedCharacter = undefined;
        this.defeatedCharacterState = undefined;
        this.defeatedController = undefined;
    }
    getValidTarget(params) {
        const scenario = this.match?.scenario ?? params.match?.scenario;
        if (!scenario?.defeatVillainsTogether) {
            return super.getValidTarget(params);
        }

        const {selectedTarget} = this;
        const validTargets = !this.hasExplicitTarget && selectedTarget ?
            [selectedTarget] :
            super.getValidTarget(params);

        const filterVillains = async targets => {
            const villains = [...new Set(targets.flat(Infinity).filter(
                target => target?.isVillain
            ))];
            if (!villains.length) {
                return targets;
            }

            const canDefeatVillains = await Promise.all(villains.map(
                villain => scenario.canDefeatVillain(villain)
            ));
            const allowedVillains = new Set(villains.filter(
                (_villain, index) => canDefeatVillains[index]
            ));
            if (allowedVillains.size === villains.length) {
                return targets;
            }

            const filterTargets = candidates => {
                const filteredTargets = [];
                for (const candidate of candidates) {
                    if (Array.isArray(candidate)) {
                        const filtered = filterTargets(candidate);
                        if (filtered.length) {
                            filteredTargets.push(filtered);
                        }
                    } else if (!candidate?.isVillain ||
                        allowedVillains.has(candidate)) {
                        filteredTargets.push(candidate);
                    }
                }

                return filteredTargets;
            };

            return filterTargets(targets);
        };

        return validTargets && typeof validTargets.then === 'function' ?
            validTargets.then(filterVillains) :
            filterVillains(validTargets);
    }
    async selectTarget(params) {
        const scenario = this.match?.scenario ?? params.match?.scenario;
        if (!scenario?.defeatVillainsTogether) {
            return super.selectTarget(params);
        }

        const {target, selectedTarget, ability} = this;
        const validTargets = await this.getValidTarget(params);
        if (selectedTarget && !this.refreshTarget) {
            return validTargets[0] ?? null;
        }

        return this.validTarget.selectTarget({
            ...params,
            ability,
            source: this.source ?? params.source,
            target,
            selectCount: params.selectCount ?? this.selectCount,
            selectUpTo: this.selectUpTo,
            showCancel: params.showCancel ?? this.showCancel,
            showSingleTargetDialog:
                params.showSingleTargetDialog ??
                this.showSingleTargetDialog,
            ...(params.dialogTitle || this.dialogTitle ? {
                dialogTitle: params.dialogTitle || this.dialogTitle,
            } : {}),
            targetCandidates: validTargets.flat(Infinity),
        });
    }
    get effectCategories() {
        return [EFFECT_CATEGORY_LEAVE_PLAY];
    }
    get isActivation() {
        return false;
    }
    get usesActivationTargetFilter() {
        return false;
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.defeated = false;
        this.synchronizedDefeatNotAllowed = false;
        this.defeatedCharacter = undefined;
        this.defeatedCharacterState = undefined;
        this.defeatedController = undefined;
    }
    checkTrigger() {
        return !this.prevented &&
            !this.synchronizedDefeatNotAllowed &&
            (this.selectedTarget?.isInPlay || this.resolved);
    }
    isResolved() {
        return !this.synchronizedDefeatNotAllowed;
    }
    getTriggersWould() {
        return [TRIGGER_CHARACTER_WOULD_BE_DEFEATED];
    }
    getTriggersInit() {
        return [TRIGGER_ATTACHED_DEFEAT];
    }
    getTriggersEnds() {
        const triggers = super.getTriggersEnds()
            .concat([
                TRIGGER_YOU_DEFEAT_MINION,
                TRIGGER_THIS_DEFEAT_MINION,
                TRIGGER_YOUR_HERO_ATTACK_DEFEAT_ENEMY,
            ]);

        const isSideScheme = this.defeatedCharacterState?.isSideScheme ??
            this.defeatedCharacter?.isSideScheme;

        if (this.defeated && isSideScheme) {
            triggers.push(
                TRIGGER_SIDE_SCHEME_DEFEATED,
                TRIGGER_YOU_DEFEAT_SIDE_SCHEME,
            );
        }

        const isCharacter = this.defeatedCharacterState?.isCharacter ??
            this.defeatedCharacter?.isCharacter;

        return this.defeated && isCharacter ?
            triggers.concat([TRIGGER_CHARACTER_DEFEATED]) :
            triggers;
    }
    getTriggersParams(params) {
        return {
            ...super.getTriggersParams(params),
            card: this.selectedTarget,
            defeatedController: this.defeatedController,
        };
    }
    defeat(params) {
        const {selectedTarget} = this;

        return this.trigger(
            PRIORITY_FORCED_RESPONSE,
            [TRIGGER_THIS_DEFEAT],
            {
                ...params,
                match: this.match,
                effect: this,
                card: selectedTarget,
            }
        );
    }
    async resolvePrepared(effectParams, triggersParams) {
        const victoryDisplayCount = this.match.victoryDisplay?.length || 0;

        await super.resolvePrepared(effectParams, triggersParams);

        if ((this.match.victoryDisplay?.length || 0) > victoryDisplayCount) {
            await this.refreshMatchAfterResolution(effectParams);
        }
    }
    async execute(params) {
        this.defeated = false;
        this.defeatedCharacter = undefined;
        this.defeatedCharacterState = undefined;

        if (this.prevented) {
            return;
        }

        const {selectedTarget} = this;
        const {player} = params;
        const {gameZone} = selectedTarget;
        const scenario = this.match.scenario;
        const synchronizedDefeat = selectedTarget.isVillain &&
            scenario?.isSynchronizedVillainDefeat?.(selectedTarget);

        if (selectedTarget.isVillain) {
            if (synchronizedDefeat &&
                !await scenario.canDefeatVillain(selectedTarget)) {
                this.synchronizedDefeatNotAllowed = true;
                return;
            }
            if (!synchronizedDefeat) {
                await scenario.announceVillainDefeat(selectedTarget, player);
            }
        }
        this.defeatedCharacter = selectedTarget;
        await this.defeat(params);

        await this.trigger(
            PRIORITY_FORCED_INTERRUPT,
            [TRIGGER_THIS_DEFEAT],
            {
                ...params,
                match: this.match,
                effect: this,
                card: selectedTarget,
            }
        );

        this.defeatedController = selectedTarget.controller;
        await this.trigger(
            PRIORITY_INTERRUPT,
            [TRIGGER_THIS_DEFEAT],
            {
                ...params,
                match: this.match,
                effect: this,
                card: selectedTarget,
            }
        );
        if (selectedTarget.isInPlay !== false) {
            this.defeatedCharacterState = {
                type: selectedTarget.type,
                isCharacter: Boolean(selectedTarget.isCharacter),
                isEnemy: Boolean(selectedTarget.isEnemy),
                isMinion: Boolean(selectedTarget.isMinion),
                isSideScheme: Boolean(selectedTarget.isSideScheme),
            };
            await selectedTarget.defeat(player, {
                defeatAnnounced: selectedTarget.isVillain &&
                    !synchronizedDefeat,
                effectParams: params,
            });
        }
        this.defeated = true;

        const scenarioZone = selectedTarget.scenarioZone;
        const currentVillain = scenarioZone ?
            scenarioZone.currentVillain :
            this.match.villain;
        if (selectedTarget.isVillain &&
            currentVillain !== selectedTarget &&
            currentVillain?.name === selectedTarget.name) {
            this.selectedTarget = currentVillain;

            const activation = this._activation;
            const activationTarget = activation?.selectedTarget;

            if (Array.isArray(activationTarget)) {
                const targets = activationTarget.map(target =>
                    target === selectedTarget ? currentVillain : target);
                if (targets.some((target, index) =>
                    target !== activationTarget[index])) {
                    activation.selectedTarget = targets;
                }
            } else if (activationTarget === selectedTarget) {
                activation.selectedTarget = currentVillain;
            }
        }

        if (selectedTarget.isVillain && currentVillain) {
            currentVillain.refresh();
        } else if (selectedTarget.isVillain && scenarioZone) {
            await scenarioZone.refresh();
        } else {
            if (gameZone) {
                await gameZone.refresh();
            }
        }
    }
}