import {
    TRIGGER_PLACE_DAMAGE,
} from 'mc-shared';

import {Effect} from './effect.js';
import {placeDamageTokens} from '../utils/token-mutations.js';

export class PlaceDamageEffect extends Effect {
    constructor({
        damage,
    }) {
        super(arguments[0]);

        this._damage = damage;
        this.placedDamage = undefined;
    }
    get damage() {
        return this.calcPerPlayer(this._damage);
    }
    set damage(damage) {
        this._damage = damage;
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.placedDamage = undefined;
    }
    async prepare(params) {
        await super.prepare(params);
        this.damage = this.paramsCalc ?
            await this.calculate(params) :
            this.damage ?? params.damage;
    }
    checkTrigger() {
        return this.placedDamage === undefined ?
            this.damage > 0 :
            this.placedDamage > 0;
    }
    getTriggersInit() {
        return super.getTriggersInit()
            .concat([TRIGGER_PLACE_DAMAGE]);
    }
    getTriggersEnds(params) {
        return super.getTriggersEnds(params)
            .concat([TRIGGER_PLACE_DAMAGE]);
    }
    async execute(params) {
        const {selectedTarget} = this;

        const damage = this.paramsCalc ?
            await this.calculate(params) :
            this.damage ?? params.damage;

        placeDamageTokens(selectedTarget, damage);
        this.placedDamage = Math.max(0, damage);

        if (selectedTarget.attachedTo) {
            await selectedTarget.attachedTo.refresh();
        } else {
            await selectedTarget.refresh();
        }
    }
}