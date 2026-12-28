import {TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED} from 'mc-shared';

import {Effect} from './effect.js';

export class GetMaxRestrictedEffect extends Effect {
    constructor(params) {
        super(params);

        this.restrictedCards = params.restrictedCards ?? [];
        this.maxRestricted = 2;
        this.modifyMaxRestricted = 0;
    }
    getTriggersInit() {
        return super.getTriggersInit()
            .concat([
                TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
            ]);
    }
    async execute(_params) {
        this.maxRestricted += this.modifyMaxRestricted;
    }
}
