import {path} from '../../engine/utils.js';

export const MixinRevealedByTrigger = C => class extends C {
    constructor(params) {
        super(params);

        this.revealedBy = params.revealedBy;
    }
    canTrigger(params) {
        if (this.revealedBy) {
            const expectedRevealer = path({
                ...params,
                card: this.card,
            }, this.revealedBy);
            const revealingPlayer = params.revealPlayer ?? params.player;

            if (!expectedRevealer?.isPlayer ||
                expectedRevealer !== revealingPlayer) {
                return false;
            }
        }

        return super.canTrigger(params);
    }
};
