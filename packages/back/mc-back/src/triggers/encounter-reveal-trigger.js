import {Trigger} from './base/trigger.js';
import {MixinRevealedByTrigger} from './mixins/mixin-revealed-by-trigger.js';

export class EncounterRevealTrigger extends MixinRevealedByTrigger(Trigger) {
    canTrigger(params) {
        if (!params.effect?.selectedTarget?.isEncounterCard) {
            return false;
        }

        return super.canTrigger(params);
    }
}
