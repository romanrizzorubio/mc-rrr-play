import {CharacterGetAttackTrigger} from './character-get-attack-trigger.js';

export class CharacterGetKeywordTrigger extends CharacterGetAttackTrigger {
    constructor(params) {
        super(params);

        if (typeof params.keyword !== 'string' || !params.keyword) {
            throw new TypeError(
                'CHARACTER_GET_KEYWORD requires a keyword trigger parameter.'
            );
        }

        this.keyword = params.keyword;
    }
    async canTrigger(params) {
        if (params.keyword !== this.keyword) {
            return false;
        }

        return super.canTrigger(params);
    }
}
