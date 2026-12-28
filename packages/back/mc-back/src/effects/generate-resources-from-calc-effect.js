import {Calc} from '../engine/calc.js';
import {GenerateResourcesFromCardEffect} from './generate-resources-from-card-effect.js';

export class GenerateResourcesFromCalcEffect extends GenerateResourcesFromCardEffect {
    constructor(params) {
        super(params);

        if (typeof params.resourceType !== 'string' ||
            !params.resourceType) {
            throw new TypeError(
                'GenerateResourcesFromCalcEffect requires a resource type.'
            );
        }
        if (!params.countCalc ||
            typeof params.countCalc !== 'object' ||
            Array.isArray(params.countCalc)) {
            throw new TypeError(
                'GenerateResourcesFromCalcEffect requires a count calculation.'
            );
        }

        this.resourceType = params.resourceType;
        this.countCalc = params.countCalc;
    }
    getGeneratedResources(params = {}) {
        const count = new Calc(this.countCalc).calculate({
            ...params,
            match: params.match ?? this.match,
            effect: this,
        });
        if (count && typeof count.then === 'function') {
            throw new TypeError(
                'GenerateResourcesFromCalcEffect requires a synchronous calculation.'
            );
        }
        if (!Number.isSafeInteger(count) || count < 0) {
            throw new TypeError(
                'GenerateResourcesFromCalcEffect requires a non-negative integer resource count.'
            );
        }

        return Array.from({length: count}, () => this.resourceType);
    }
    getResourceCard() {
        return undefined;
    }
    getValidTarget() {
        return [];
    }
    selectTarget() {
        return undefined;
    }
}
