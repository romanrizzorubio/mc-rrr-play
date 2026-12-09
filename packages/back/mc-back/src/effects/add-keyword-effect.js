import {
    KEYWORD_GUARD,
    KEYWORD_INCITE,
    KEYWORD_OVERKILL,
    KEYWORD_PERMANENT,
    KEYWORD_PIERCING,
    KEYWORD_QUICK_STRIKE,
    KEYWORD_RANGED,
    KEYWORD_RESTRICTED,
    KEYWORD_RETALIATE,
    KEYWORD_STALWART,
    KEYWORD_SURGE,
    KEYWORD_TOUGHNESS,
    KEYWORD_VILLAINOUS,
} from 'mc-shared';

import {Effect} from './effect.js';
import {getSelectedTargets} from '../utils/target-utils.js';
import {resolveNumericKeyword} from '../model/commons/keywords.js';

const booleanKeywords = new Set([
    KEYWORD_GUARD,
    KEYWORD_PERMANENT,
    KEYWORD_TOUGHNESS,
    KEYWORD_QUICK_STRIKE,
    KEYWORD_STALWART,
    KEYWORD_SURGE,
    KEYWORD_VILLAINOUS,
    KEYWORD_OVERKILL,
    KEYWORD_PIERCING,
    KEYWORD_RANGED,
    KEYWORD_RESTRICTED,
]);
const numericKeywords = new Set([KEYWORD_INCITE, KEYWORD_RETALIATE]);

export class AddKeywordEffect extends Effect {
    constructor({
        keyword,
        modifierCondition,
    }) {
        super(arguments[0]);

        this.keyword = keyword;
        this.modifierCondition = modifierCondition;

        if (modifierCondition !== undefined &&
            (modifierCondition === null ||
                typeof modifierCondition !== 'object')) {
            throw new TypeError(
                'EFFECT_ADD_KEYWORD modifierCondition must be an object.'
            );
        }
    }
    async execute(params) {
        const {ability, keyword, modifierCondition} = this;
        const source = params.lasting || ability?.card;
        const modifierEffect = ability?.getEffectDefinition?.(this) ?? this;

        if (!source) {
            throw new TypeError('EFFECT_ADD_KEYWORD requires an ability source.');
        }
        if (!keyword || typeof keyword !== 'object' ||
            Array.isArray(keyword) || Object.keys(keyword).length === 0) {
            throw new TypeError('EFFECT_ADD_KEYWORD requires a non-empty keyword object.');
        }

        const resolvedKeyword = Object.fromEntries(
            Object.entries(keyword).map(([name, value]) => [
                name,
                numericKeywords.has(name) ?
                    resolveNumericKeyword(value, this.match) :
                    value,
            ])
        );

        Object.entries(resolvedKeyword).forEach(([name, value]) => {
            const isBooleanKeyword = booleanKeywords.has(name) && value === true;
            const isNumericKeyword = numericKeywords.has(name) &&
                Number.isFinite(value) && value > 0;
            if (!isBooleanKeyword && !isNumericKeyword) {
                throw new TypeError(`EFFECT_ADD_KEYWORD received an invalid keyword "${name}".`);
            }
        });

        const targets = getSelectedTargets(this.selectedTarget);
        for (const target of targets) {
            if (!target?.isCard || typeof target.addKeywordModifier !== 'function') {
                throw new TypeError('EFFECT_ADD_KEYWORD requires card targets.');
            }
            if (resolvedKeyword[KEYWORD_STALWART] && !target.isCharacter) {
                throw new TypeError('Stalwart can only be granted to a character.');
            }

            const modifierChanged = target.addKeywordModifier(
                source,
                ability,
                resolvedKeyword,
                Boolean(params.lasting),
                modifierCondition,
                modifierEffect
            ) !== false;
            if (modifierChanged &&
                typeof target.refresh === 'function') {
                await target.refresh();
            }
        }
    }
}
