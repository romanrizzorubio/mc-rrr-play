import {Trigger} from './base/trigger.js';

export class MainSchemeWouldCompleteTrigger extends Trigger {
    static getParentCard(card) {
        return card?.parent?.sides?.includes(card) ?
            card.parent :
            card;
    }
    canTrigger(params) {
        const completedScheme = this.constructor.getParentCard(
            params.effect?.selectedTarget
        );
        const sourceCard = this.constructor.getParentCard(
            this.ability?.card ?? this.card
        );

        return completedScheme === sourceCard &&
            super.canTrigger(params);
    }
}
