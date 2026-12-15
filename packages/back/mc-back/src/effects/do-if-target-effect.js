import {checkCondition} from '../engine/utils.js';
import {splitTargetCondition} from '../utils/target-condition-utils.js';
import {DoIfEffect} from './do-if-effect.js';

export class DoIfTargetEffect extends DoIfEffect {
    constructor({
        candidateTarget,
        condition,
        ...params
    }) {
        super({
            ...params,
            condition,
        });
        this.candidateTarget = candidateTarget;
        this.validTarget.condition = condition;
    }
    async getMatchingTargets(params) {
        const {condition} = splitTargetCondition(this.condition);
        const targets = await this.validTarget.getValidTarget({
            ...params,
            ability: this.ability,
            condition: this.condition,
            effect: this,
            match: this.match,
            target: this.candidateTarget,
        });

        return condition ?
            targets.filter(target => checkCondition(target, condition)) :
            targets;
    }
    async canRun(params) {
        const targets = await this.getMatchingTargets(params);
        const effect = targets.length ? this.effect : this.effectNot;

        return effect ? effect.canRun(params) : true;
    }
    async prepare() {
        this.selectedTarget = undefined;
    }
    async execute(params) {
        const targets = await this.getMatchingTargets(params);
        const effect = targets.length ? this.effect : this.effectNot;

        if (effect) {
            return effect.runEffect(params);
        }
    }
}
