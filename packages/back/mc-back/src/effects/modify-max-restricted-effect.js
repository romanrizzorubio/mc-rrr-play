import {Effect} from './effect.js';
import {GetMaxRestrictedEffect} from './get-max-restricted-effect.js';

export class ModifyMaxRestrictedEffect extends Effect {
    constructor({
        count = 0,
        requiredTraits = [],
    }) {
        super(arguments[0]);
        this.count = count;
        this.requiredTraits = requiredTraits;
    }
    execute(params) {
        const {effect} = params;
        const {count, paramsCalc, requiredTraits} = this;

        if (!(effect instanceof GetMaxRestrictedEffect)) {
            throw new Error(
                'ModifyMaxRestrictedEffect requires a GetMaxRestrictedEffect context.'
            );
        }
        if (requiredTraits.length &&
            !effect.restrictedCards.some(card =>
                card.restricted &&
                requiredTraits.every(trait => card.traits?.includes(trait)))) {
            return;
        }

        const modifyMaxRestricted = paramsCalc ?
            this.calculate(params) :
            count;
        if (!Number.isFinite(modifyMaxRestricted)) {
            throw new Error(
                'A maximum-Restricted modifier must resolve to a finite number.'
            );
        }

        effect.modifyMaxRestricted += modifyMaxRestricted;
    }
}
