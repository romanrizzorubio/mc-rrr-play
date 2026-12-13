import {Trigger} from './base/trigger.js';
import {getTriggerCardPlayer} from '../utils/trigger-card-player.js';

export class YourSuperheroFlipsTrigger extends Trigger {
    canTrigger(params) {
        const {player, triggeredCard} = params;
        if (!player?.isPlayer ||
            getTriggerCardPlayer(this.card, player) !== player) {
            return false;
        }

        const isSuperhero = triggeredCard === player.superhero ||
            player.superhero?.sides?.includes(triggeredCard);
        const isAdditionalForm = triggeredCard?.isForm &&
            getTriggerCardPlayer(triggeredCard, player) === player;
        if (!isSuperhero && !isAdditionalForm) {
            return false;
        }

        return super.canTrigger(params);
    }
}
