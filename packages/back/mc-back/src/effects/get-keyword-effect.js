import {TRIGGER_CHARACTER_GET_KEYWORD} from 'mc-shared';

import {Effect} from './effect.js';

export class GetKeywordEffect extends Effect {
    constructor({keyword}) {
        super(arguments[0]);

        if (typeof keyword !== 'string' || !keyword) {
            throw new TypeError('A keyword calculation requires a keyword name.');
        }

        this.keyword = keyword;
        this.value = false;
    }
    getTriggersInit() {
        return super.getTriggersInit()
            .concat([TRIGGER_CHARACTER_GET_KEYWORD]);
    }
    getTriggersParams(params) {
        return {
            ...super.getTriggersParams(params),
            card: this.selectedTarget,
            keyword: this.keyword,
        };
    }
    async execute() {
        this.value = this.selectedTarget.getKeyword(this.keyword);
    }
}
