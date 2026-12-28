import {
    TRIGGER_CHARACTER_GET_RETALIATE,
    TRIGGER_YOUR_HERO_GET_RETALIATE,
} from 'mc-shared';

import {Effect} from './effect.js';

export class GetRetaliateEffect extends Effect {
    constructor({}) {
        super(arguments[0]);

        this.retaliate = 0;
        this.modifyRetaliate = 0;
    }
    getTriggersInit() {
        return super.getTriggersInit().concat([
            TRIGGER_CHARACTER_GET_RETALIATE,
            ...(this.selectedTarget?.isSuperhero ?
                [TRIGGER_YOUR_HERO_GET_RETALIATE] :
                []),
        ]);
    }
    getTriggersParams(params) {
        return {
            ...super.getTriggersParams(params),
            card: this.selectedTarget,
        };
    }
    async execute() {
        const {selectedTarget, modifyRetaliate} = this;

        this.retaliate = selectedTarget.retaliate + modifyRetaliate;
    }
}
