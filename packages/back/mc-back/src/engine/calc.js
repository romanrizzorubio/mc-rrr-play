import {
    CALC_TRAITS_COUNT,
    CALC_BOOST_ICONS,
    CALC_RESOURCES,
    CALC_MULTIPLY_2,
    CALC_HALF_ROUNDED_DOWN,
    CALC_THREAT,
    CALC_DAMAGE,
    CALC_ATTACK,
    CALC_COUNT,
    CALC_COUNTERS,
    CALC_DIFFERENT_ASPECTS,
    CALC_DIFFERENT_CARD_TYPES,
    CALC_DIFFERENT_RESOURCE_TYPE,
    CALC_IF,
    CALC_ALL,
    CALC_PRINTED_RESOURCES,
    CALC_RECOVERY,
    CALC_SUM,
    CALC_SCHEME,
    CALC_STAGE,
    CALC_THWART,
    CLASSIFICATION_AGGRESSION,
    CLASSIFICATION_JUSTICE,
    CLASSIFICATION_LEADERSHIP,
    CLASSIFICATION_PROTECTION,
    TARGET_MAIN_SCHEME,
    TARGET_VILLAIN,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    hasClassification,
} from 'mc-shared';

import {checkCondition, path} from './utils.js';
import {
    getEnemiesFor,
    getMainSchemeFor,
    getMinionsFor,
    getSchemesFor,
    getSideSchemesFor,
    getVillainFor,
} from '../utils/match-zone-utils.js';

const CALCULATION_MAP = {
    [CALC_DIFFERENT_ASPECTS]: (source, {target}) => {
        if (!Array.isArray(source)) {
            throw new Error(
                `CALC_DIFFERENT_ASPECTS requiere que "${target}" resuelva a una lista.`
            );
        }

        const aspects = [
            CLASSIFICATION_AGGRESSION,
            CLASSIFICATION_JUSTICE,
            CLASSIFICATION_LEADERSHIP,
            CLASSIFICATION_PROTECTION,
        ];
        const distinctAspects = new Set();
        for (const card of source) {
            const classification = card?.card?.classification ??
                card?.classification;
            if (!card ||
                (typeof classification !== 'string' &&
                    !Array.isArray(classification))) {
                throw new TypeError(
                    `CALC_DIFFERENT_ASPECTS requiere cartas con clasificación en "${target}".`
                );
            }

            aspects.forEach(aspect => {
                if (hasClassification(classification, aspect)) {
                    distinctAspects.add(aspect);
                }
            });
        }

        return distinctAspects.size;
    },
    [CALC_BOOST_ICONS]: source => {
        if (!Array.isArray(source)) {
            throw new Error('CALC_BOOST_ICONS requiere que el objetivo resuelva a una lista.');
        }

        return source.reduce((sum, card) => sum + (card.boost ?? 0), 0);
    },
    [CALC_COUNT]: (source, {target, conditions}) => {
        if (!Array.isArray(source)) {
            throw new Error(`CALC_COUNT requiere que "${target}" resuelva a una lista.`);
        }

        if (!conditions) {
            return source.length;
        }

        const filters = Array.isArray(conditions) ? conditions : [conditions];

        return source.filter(item => filters.some(condition =>
            condition && typeof condition === 'object' ?
                checkCondition(item, condition) :
                item === condition
        )).length;
    },
    [CALC_COUNTERS]: (source, {target}) => {
        if (!source || typeof source !== 'object' || Array.isArray(source)) {
            throw new TypeError(
                `CALC_COUNTERS requiere una carta en "${target}".`
            );
        }

        const counters = source.counters ?? 0;
        if (!Number.isSafeInteger(counters) || counters < 0) {
            throw new TypeError(
                `CALC_COUNTERS requiere un número entero no negativo en "${target}".`
            );
        }

        return counters;
    },
    [CALC_SUM]: (source, {target, property, conditions}) => {
        if (!Array.isArray(source)) {
            throw new Error(`CALC_SUM requiere que "${target}" resuelva a una lista.`);
        }

        const filters = conditions ?
            Array.isArray(conditions) ? conditions : [conditions] :
            undefined;

        return source.reduce((sum, item) => {
            if (filters && !filters.some(condition =>
                condition && typeof condition === 'object' ?
                    checkCondition(item, condition) :
                    item === condition
            )) {
                return sum;
            }

            const value = property ? path(item, property) : item;
            if (!Number.isFinite(value)) {
                throw new TypeError(
                    `CALC_SUM requiere valores numéricos en "${target}".`
                );
            }

            return sum + value;
        }, 0);
    },
    [CALC_PRINTED_RESOURCES]: (source, {target}) => {
        if (!Array.isArray(source)) {
            throw new Error(
                `CALC_PRINTED_RESOURCES requiere que "${target}" resuelva a una lista.`
            );
        }

        return source.reduce((sum, gameCard) => {
            const printedCard = gameCard?.card;
            if (typeof printedCard?.getPrintedResources !== 'function') {
                throw new TypeError(
                    `CALC_PRINTED_RESOURCES requiere cartas con recursos impresos en "${target}".`
                );
            }

            const resources = printedCard.getPrintedResources();
            if (!Array.isArray(resources)) {
                throw new TypeError(
                    `Los recursos impresos de "${target}" deben resolverse a una lista.`
                );
            }

            return sum + resources.length;
        }, 0);
    },
    [CALC_HALF_ROUNDED_DOWN]: source =>
        Math.floor((Array.isArray(source) ? source.length : source) / 2),
    [CALC_TRAITS_COUNT]: (source, {target, trait}) => {
        if (source && typeof source.getEffectiveTraits === 'function') {
            const traits = source.getEffectiveTraits();

            if (traits && typeof traits.then === 'function') {
                return traits.then(effectiveTraits =>
                    effectiveTraits.filter(cardTrait => cardTrait === trait).length);
            }

            return traits.filter(cardTrait => cardTrait === trait).length;
        }
        if (!Array.isArray(source)) {
            throw new Error(
                `CALC_TRAITS_COUNT requiere que "${target}" resuelva a una lista.`
            );
        }

        return Promise.all(source.map(async card => {
            const traits = typeof card?.getEffectiveTraits === 'function' ?
                await card.getEffectiveTraits() :
                card?.traits || [];

            return traits.includes(trait);
        })).then(matches => matches.filter(Boolean).length);
    },
    [CALC_DIFFERENT_RESOURCE_TYPE]: (source, calc) =>
        calc.differentResourceType(source),
    [CALC_DIFFERENT_CARD_TYPES]: (source, {target}) => {
        if (!Array.isArray(source)) {
            throw new Error(
                `CALC_DIFFERENT_CARD_TYPES requiere que "${target}" resuelva a una lista.`
            );
        }
        if (source.some(card => !card || typeof card.type !== 'string')) {
            throw new TypeError(
                `CALC_DIFFERENT_CARD_TYPES requiere cartas con tipo en "${target}".`
            );
        }

        return new Set(source.map(card => card.type)).size;
    },
    [CALC_IF]: (source, {ifTrue, ifFalse}) => source ? ifTrue : ifFalse,
    [CALC_MULTIPLY_2]: source => source * 2,
    [CALC_THREAT]: source => source.threat,
    [CALC_STAGE]: (source, {target, defaultValue}) => {
        if (!Number.isFinite(source?.stage)) {
            if (defaultValue !== undefined) {
                if (!Number.isFinite(defaultValue)) {
                    throw new TypeError(
                        'CALC_STAGE defaultValue must be a finite number.'
                    );
                }

                return defaultValue;
            }

            throw new Error(`CALC_STAGE requiere una etapa numérica en "${target}".`);
        }

        return source.stage;
    },
    [CALC_DAMAGE]: (source, {invert}) => {
        if (!invert) {
            return source.damage;
        }

        if (!Number.isFinite(source.hitPoints) || !Number.isFinite(source.damage)) {
            throw new Error('CALC_DAMAGE invert requiere vida y daño calculables.');
        }

        return source.hitPoints - source.damage;
    },
    [CALC_ALL]: source => {
        if (source.damage !== undefined) {
            return source.damage;
        }
        if (source.threat !== undefined) {
            return source.threat;
        }
        return source;
    },
    [CALC_ATTACK]: (source, {target}, params) => {
        if (Array.isArray(source)) {
            return Promise.all(source.map(async character => {
                if (!character ||
                    typeof character.getAttackValue !== 'function') {
                    throw new Error(
                        `CALC_ATTACK requiere personajes con ATQ calculable en "${target}".`
                    );
                }

                const attack = await character.getAttackValue(params);
                if (!Number.isFinite(attack)) {
                    throw new TypeError(
                        `CALC_ATTACK requiere valores de ATQ numéricos en "${target}".`
                    );
                }

                return attack;
            })).then(attacks =>
                attacks.reduce((total, attack) => total + attack, 0));
        }

        if (!source || typeof source.getAttackValue !== 'function') {
            throw new Error(`No se encontró un personaje con ATQ calculable en "${target}".`);
        }
        return source.getAttackValue(params);
    },
    [CALC_RECOVERY]: (source, {target}, params) => {
        if (!source || typeof source.getRecoveryValue !== 'function') {
            throw new Error(
                `No se encontró un personaje con REC calculable en "${target}".`
            );
        }
        return source.getRecoveryValue(params);
    },
    [CALC_SCHEME]: (source, {target}, params) => {
        if (Array.isArray(source)) {
            return Promise.all(source.map(async character => {
                if (!character ||
                    typeof character.getSchemeValue !== 'function') {
                    throw new Error(
                        `CALC_SCHEME requiere personajes con PLA calculable en "${target}".`
                    );
                }

                const scheme = await character.getSchemeValue(params);
                if (!Number.isFinite(scheme)) {
                    throw new TypeError(
                        `CALC_SCHEME requiere valores de PLA numéricos en "${target}".`
                    );
                }

                return scheme;
            })).then(schemes =>
                schemes.reduce((total, scheme) => total + scheme, 0));
        }

        if (!source || typeof source.getSchemeValue !== 'function') {
            throw new Error(
                `No se encontró un personaje con PLA calculable en "${target}".`
            );
        }

        return source.getSchemeValue(params);
    },
    [CALC_THWART]: (source, {target}, params) => {
        if (!source || typeof source.getThwartValue !== 'function') {
            throw new Error(
                `No se encontró un personaje con INT calculable en "${target}".`
            );
        }
        return source.getThwartValue(params);
    },
    [CALC_RESOURCES]: (source, {resourceType, strict}) =>
        source.reduce((sum, card) =>
            sum + card.resources.filter(r =>
                r === resourceType || (!strict && r === RESOURCE_WILD)).length, 0),
};

export class Calc {
    constructor({
        target,
        formula,
        conditions,
        max,
        resourceType,
        strict,
        trait,
        property,
        ifTrue,
        ifFalse,
        plus,
        multiply,
        defaultValue,
        invert = false,
    }) {
        this.target = target;
        this.formula = formula;
        this.conditions = conditions;
        this.max = max;
        this.resourceType = resourceType;
        this.strict = strict;
        this.trait = trait;
        this.property = property;
        this.ifTrue = ifTrue;
        this.ifFalse = ifFalse;
        this.plus = plus;
        this.multiply = multiply;
        this.defaultValue = defaultValue;
        this.invert = invert;
    }
    differentResourceType(source) {
        const resources = source.reduce((res, card) => {
            card.resources.forEach(resource => {
                res[resource] = 1;
            });

            return res;
        }, {
            [RESOURCE_WILD]: 0,
            [RESOURCE_ENERGY]: 0,
            [RESOURCE_PHYSICAL]: 0,
            [RESOURCE_MENTAL]: 0,
        });

        return Object.keys(resources)
            .reduce((sum, resource) =>
                sum + resources[resource],
                0);
    }
    getTargetSource(params) {
        const {target} = this;
        const match = params.match ?? params.player?.match;
        const player = params.player;
        if (!player ||
            !match?.scenario?.separatePlayAreas ||
            typeof target !== 'string') {
            return path(params, target);
        }

        const prefix = [
            'player.match.',
            'effect.match.',
            'match.',
        ].find(pathPrefix => target.startsWith(pathPrefix));
        if (!prefix) {
            return path(params, target);
        }

        const [property, ...segments] = target.slice(prefix.length).split('.');
        let source;
        switch (property) {
            case 'enemies':
                source = getEnemiesFor(match, player);
                break;
            case 'mainScheme':
                source = getMainSchemeFor(match, player);
                break;
            case 'minions':
                source = getMinionsFor(match, player);
                break;
            case 'schemes':
                source = getSchemesFor(match, player);
                break;
            case 'sideSchemes':
                source = getSideSchemesFor(match, player);
                break;
            case 'villain':
                source = getVillainFor(match, player);
                break;
            default:
                return path(params, target);
        }

        return segments.length ?
            path({[property]: source}, `${property}.${segments.join('.')}`) :
            source;
    }
    calculateFormula(params) {
        const {target, formula} = this;

        let source;
        if (formula === CALC_STAGE) {
            switch (target) {
                case TARGET_VILLAIN: {
                    source = getVillainFor(params.match, params.player);
                    if (!source && !params.match?.scenario?.separatePlayAreas) {
                        source = path(params, 'match.villain');
                    }
                    break;
                }
                case TARGET_MAIN_SCHEME:
                    source = getMainSchemeFor(params.match, params.player) ??
                        path(params, 'match.mainScheme');
                    break;
                default:
                    throw new Error(
                        `CALC_STAGE requiere TARGET_VILLAIN o TARGET_MAIN_SCHEME; se recibió "${target}".`
                    );
            }
        } else {
            source = this.getTargetSource(params);
        }

        if (Object.hasOwn(CALCULATION_MAP, formula)) {
            return CALCULATION_MAP[formula](source, this, params);
        }
        return source;
    }
    calculate(params) {
        const value = this.calculateFormula(params);
        if (value && typeof value.then === 'function') {
            return value.then(result => this.applyModifiers(result));
        }

        return this.applyModifiers(value);
    }
    applyModifiers(value) {
        const {max, plus, multiply} = this;

        if (multiply) {
            value *= multiply;
        }

        if (plus) {
            value += plus;
        }

        if (max && value > max) {
            value = max;
        }

        return value;
    }
}