import {Trigger} from './base/trigger.js';
import {getTriggerCardPlayer} from '../utils/trigger-card-player.js';

export class YourDeckEmptyTrigger extends Trigger {
    canTrigger(params) {
        const controller = getTriggerCardPlayer(this.card, params.player);

        if (controller &&
            (!controller.isPlayer || controller === params.player)) {
            return super.canTrigger(params);
        }
    }
}
