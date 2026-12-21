import {TRIGGER_REMOVE_DAMAGE} from 'mc-shared';

import {Effect} from './effect.js';

export class RemoveDamageEffect extends Effect {
    constructor({damage = 0}) {
        super(arguments[0]);

        this.baseDamage = damage;
        this.damage = damage;
        this.removalResolved = false;
        this.removedDamage = 0;
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.removalResolved = false;
        this.removedDamage = 0;
    }
    async prepare(params) {
        await super.prepare(params);
        this.damage = this.paramsCalc ?
            await this.calculate(params) :
            this.calcPerPlayer(this.baseDamage ?? params.damage);
    }
    async canRun(params) {
        const validTargets = await this.getValidTarget(params);
        if (!await super.canRun(params)) {
            return false;
        }

        const damage = this.paramsCalc ?
            await this.calculate(params) :
            this.damage;
        if (damage <= 0) {
            return false;
        }

        const targets = this.selectedTarget === undefined ||
            this.selectedTarget === null ?
            validTargets.flat(Infinity) :
            Array.isArray(this.selectedTarget) ?
                this.selectedTarget :
                [this.selectedTarget];

        return targets.some(target => target?.damage > 0);
    }
    checkTrigger() {
        if (this.removalResolved) {
            return this.removedDamage > 0;
        }

        const targets = Array.isArray(this.selectedTarget) ?
            this.selectedTarget :
            [this.selectedTarget];

        return this.damage > 0 &&
            targets.some(target => target?.damage > 0);
    }
    getTriggersInit() {
        return super.getTriggersInit()
            .concat([TRIGGER_REMOVE_DAMAGE]);
    }
    getTriggersEnds(params) {
        return super.getTriggersEnds(params)
            .concat([TRIGGER_REMOVE_DAMAGE]);
    }
    filterTarget(card, params) {
        return card?.damage > 0 && super.filterTarget(card, params);
    }
    async execute() {
        this.removalResolved = true;
        const targets = Array.isArray(this.selectedTarget) ?
            this.selectedTarget :
            [this.selectedTarget];

        for (const target of targets) {
            if (typeof target?.removeDamage !== 'function') {
                throw new TypeError(
                    'RemoveDamageEffect requires targets that can remove damage.'
                );
            }

            this.removedDamage += target.removeDamage(this.damage);
            await target.refresh();
        }
    }
}
