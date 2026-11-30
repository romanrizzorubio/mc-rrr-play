import {PLACE_ASIDE_MATCH, TARGET_SCENARIO} from 'mc-shared';
import {checkCondition} from '../engine/utils.js';
import {ValidTarget} from '../targets/valid-target.js';
import {getCardsAtLocation} from '../targets/places/index.js';
import {removeFromPlace} from '../utils/card-place-utils.js';

import {Effect} from './effect.js';

export class IncludeAsideCardsEffect extends Effect {
    constructor({
        condition,
        cards,
        owner,
        from = PLACE_ASIDE_MATCH,
        ownerTarget = TARGET_SCENARIO,
    }) {
        super({...arguments[0], condition: undefined});

        this.condition = condition;
        this.from = from;
        this.cards = cards;
        this.owner = owner;
        this.ownerTarget = ownerTarget;
    }
    removeIncluded(place, cards, player) {
        const remove = removeFromPlace.get(place);
        if (!remove) {
            throw new Error(`Unsupported card inclusion place: ${place}`);
        }

        return remove(this, cards, player);
    }
    async prepare(params) {
        await super.prepare(params);

        const {player} = params;
        const {from, ownerTarget} = this;

        const cards = getCardsAtLocation(from, {
            ...params,
            match: params.match ?? this.match,
        });
        this.cards = cards.filter(card =>
            super.filterTarget(card, params) &&
            (!this.condition || checkCondition(card, this.condition)));

        const validTarget = new ValidTarget({
            match: this.match,
        });

        this.owner = await validTarget.selectTarget({
            target: ownerTarget,
            player,
        });
    }
    async execute(params) {
        const {cards, selectedTarget, owner, from} = this;
        const {player} = params;

        cards.forEach(card => {
            card.owner = owner;
        });

        const sourceDeck = this.removeIncluded(from, cards, player);

        selectedTarget.addToDeck(cards);
        await sourceDeck?.checkCycle?.();

        selectedTarget.refresh();
    }
}