import {KEYWORD_STALWART, STATUS_STALWART} from 'mc-shared';
import {calculateKeywordForCards} from '../utils/keyword-utils.js';
import {Effect} from './effect.js';

export class ConfuseEffect extends Effect {
    async canRun(params) {
        await calculateKeywordForCards(
            this.match?.inPlayCards || [],
            KEYWORD_STALWART,
            {...params, match: this.match},
        );

        return super.canRun(params);
    }
    filterTarget(card) {
        return card.statusAvailable !== STATUS_STALWART &&
            !card.isConfused &&
            super.filterTarget.apply(this, arguments);
    }
    execute(params) {
        const {selectedTarget} = this;

        if (selectedTarget instanceof Array) {
            return this.promisesSequential(selectedTarget, target => {
                const confuseEffect = new ConfuseEffect({
                    selectedTarget: target,
                    match: this.match,
                });

                return confuseEffect.runEffect(params);
            });
        }

        selectedTarget.confuse();
        selectedTarget.refresh();
    }
}