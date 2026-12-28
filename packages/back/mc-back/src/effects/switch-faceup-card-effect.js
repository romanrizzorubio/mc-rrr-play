import {TARGET_ALL_UPGRADES_YOU_CONTROL} from 'mc-shared';
import {ValidTarget} from '../targets/valid-target.js';

import {Effect} from './effect.js';
import {FlipEffect} from './flip-effect.js';

export class SwitchFaceupCardEffect extends Effect {
    constructor({
        activeCondition,
        activeTarget = TARGET_ALL_UPGRADES_YOU_CONTROL,
        deferTriggers = false,
    }) {
        super(arguments[0]);

        if (!activeCondition ||
            typeof activeCondition !== 'object' ||
            Array.isArray(activeCondition)) {
            throw new TypeError(
                'SwitchFaceupCardEffect requires an activeCondition object.'
            );
        }

        this.activeCondition = activeCondition;
        this.activeTarget = activeTarget;
        this.deferTriggers = deferTriggers;
        this.activeValidTarget = new ValidTarget({
            condition: activeCondition,
            effect: this,
            match: this.match,
        });
    }
    async flipCard(card, sideIndex, params, identityChange = false) {
        const side = card.sides?.[sideIndex];
        if (!side) {
            throw new TypeError(
                'SwitchFaceupCardEffect targets must have a facedown and faceup side.'
            );
        }

        const effect = new FlipEffect({
            ability: this.ability,
            deferTriggers: this.deferTriggers,
            identityChange,
            match: this.match,
            selectedTarget: card,
            selectedFormTarget: side,
        });
        await effect.runEffect({
            ...params,
            match: this.match ?? params.match,
        });
    }
    getActiveTargets(params) {
        const match = this.match ?? params.match;

        return this.activeValidTarget.getValidTarget({
            ...params,
            ability: this.ability,
            effect: this,
            match,
            target: this.activeTarget,
        });
    }
    async canRun(params) {
        if (!await super.canRun(params)) {
            return false;
        }

        const targets = (await this.getValidTarget(params))
            .flat(Infinity)
            .filter(Boolean);
        const selectedTargets = this.selectedTarget === undefined ||
            this.selectedTarget === null ?
            undefined :
            (Array.isArray(this.selectedTarget) ?
                this.selectedTarget.flat(Infinity) :
                [this.selectedTarget]).filter(Boolean);
        const targetSelections = selectedTargets === undefined ?
            targets.map(target => [target]) :
            [selectedTargets];
        const activeTargets = (await this.getActiveTargets(params))
            .flat(Infinity)
            .filter(Boolean);

        for (const selection of targetSelections) {
            const selectedTargetsSet = new Set(selection);
            const targetsToFlip = [
                ...selection.map(target => ({target, sideIndex: 1})),
                ...activeTargets.filter(target =>
                    !selectedTargetsSet.has(target))
                    .map(target => ({target, sideIndex: 0})),
            ];
            let canSwitch = true;

            for (const {target, sideIndex} of targetsToFlip) {
                if (!await FlipEffect.canFlipTarget(
                    target,
                    params,
                    sideIndex
                )) {
                    canSwitch = false;
                    break;
                }
            }

            if (canSwitch) {
                return true;
            }
        }

        return false;
    }
    async execute(params) {
        const targets = (Array.isArray(this.selectedTarget) ?
            this.selectedTarget.flat(Infinity) :
            [this.selectedTarget]).filter(Boolean);
        const selectedTargets = new Set(targets);
        const activeTargets = await this.getActiveTargets(params);
        const identityChange = targets.some(card => card.isForm) &&
            activeTargets.some(card =>
                card.isForm && !selectedTargets.has(card));

        for (const card of activeTargets) {
            if (!selectedTargets.has(card)) {
                await this.flipCard(card, 0, params);
            }
        }
        for (const card of targets) {
            await this.flipCard(card, 1, params, identityChange);
        }
    }
}
