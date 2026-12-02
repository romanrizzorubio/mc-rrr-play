
import {
    KEYWORD_STALWART,
    TRIGGER_THIS_THWARTS,
    TRIGGER_YOU_ANY_THWART,
    TRIGGER_YOU_BASIC_THWART
} from 'mc-shared';

import {Activation} from './activation.js';

export class Thwart extends Activation {
    async checkStatus(params = {}) {
        const {character} = this;
        if (typeof character?.getKeywordValue === 'function') {
            await character.getKeywordValue(KEYWORD_STALWART, params);
        }

        return !character.isConfused;
    }
    filterTarget(card, params) {
        const {effect, player} = params;

        if (card.isScheme && card.isCard) {
            if (typeof card.canThwart !== 'function') {
                throw new TypeError(`Scheme card ${card.id} does not implement canThwart`);
            }

            return card.canThwart(player, {
                ignoreCrisis: effect?.ignoreCrisis ??
                    this.effect?.ignoreCrisis,
            });
        }

        if (card.isCard) {
            return true;
        }

        return player.canThwart(params);
    }
    getTriggersEnds(params) {
        const {triggersEndsLaunched, effect} = this;
        const isBasic = effect && effect.ability && effect.ability.isBasic;

        const triggers = [
            TRIGGER_THIS_THWARTS,
            TRIGGER_YOU_ANY_THWART,
        ];

        if (isBasic) {
            triggers.push(TRIGGER_YOU_BASIC_THWART);
        }

        return !triggersEndsLaunched ? super.getTriggersEnds(params)
            .concat(triggers) : [];
    }
    getTriggersInit(params) {
        const triggers = super.getTriggersInit(params);
        triggers.push(TRIGGER_THIS_THWARTS);

        if (this.effect?.ability?.isBasic) {
            triggers.push(TRIGGER_YOU_BASIC_THWART);
        }

        return triggers;
    }
    getTriggersParams(params) {
        const {character} = this;

        return {
            ...super.getTriggersParams(params),
            card: character,
        };
    }
    resolveStatus() {
        const {character} = this;

        character.removeConfused();

        character.refresh();
    }
}