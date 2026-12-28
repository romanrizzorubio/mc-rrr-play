
import {
    KEYWORD_STALWART,
    TRIGGER_THIS_SCHEME,
    TRIGGER_VILLAIN_ACTIVATES,
    TRIGGER_VILLAIN_SCHEMES,
} from 'mc-shared';

import {Activation} from './activation.js';

export class Scheme extends Activation {
    async checkStatus(params = {}) {
        const {character} = this;
        if (typeof character?.getKeywordValue === 'function') {
            await character.getKeywordValue(KEYWORD_STALWART, params);
        }

        return !character.isConfused;
    }
    filterTarget(card, {player}) {
        return card.canScheme(player);
    }
    getTargetDialog(params) {
        const {player} = params;

        return player.superhero.currentSide;
    }
    getTitleDialog(params) {
        const {character} = this;
        const target = this.getTargetDialog(params);

        return `${character.name} planifica contra ${target.name}`;
    }
    getTriggersInit(params) {
        const {triggersInitLaunched} = this;

        return !triggersInitLaunched ? super.getTriggersInit(params)
            .concat([
                TRIGGER_VILLAIN_ACTIVATES,
                TRIGGER_VILLAIN_SCHEMES,
            ]) : [];
    }
    getTriggersEnds(params) {
        const {triggersEndsLaunched} = this;

        return !triggersEndsLaunched ? super.getTriggersEnds(params)
            .concat([
                TRIGGER_THIS_SCHEME,
            ]) : [];
    }
    getTriggersParams(params) {
        const {character} = this;

        return {
            ...super.getTriggersParams(params),
            card: character,
            character,
        };
    }
    resolveStatus() {
        const {character} = this;

        character.removeConfused();

        character.refresh();
    }
}