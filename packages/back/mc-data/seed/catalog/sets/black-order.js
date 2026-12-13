import {
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_WHEN_REVEALED,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    EFFECT_ACTIVATE,
    EFFECT_CHAINED,
    EFFECT_CANNOT_TARGET,
    EFFECT_CATEGORY_THREAT_REMOVAL,
    EFFECT_ENGAGE,
    EFFECT_FOR_EACH,
    EFFECT_MODIFY_ATTACK,
    EFFECT_SEARCH_CARDS,
    EFFECT_SHUFFLE_DECK,
    EFFECT_STUN,
    KEYWORD_OVERKILL,
    PLACE_ENCOUNTER_DECK_CARDS,
    PLACE_ENCOUNTER_DISCARD,
    TARGET_ALL_ENGAGED_MINIONS,
    TARGET_ALL_PLAYERS,
    TARGET_ATTACKED,
    TARGET_EFFECT,
    TARGET_ENCOUNTER_DECK,
    TARGET_YOU,
    TRAIT_BLACK_ORDER,
    TRAIT_ELITE,
    TRIGGER_THIS_ATTACK,
} from 'mc-shared';

const SET = 'black-order';

const blackDwarf = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Enano Negro',
        set: SET,
        image: 'sets/black-order/21085.png',
        unique: true,
        traits: [TRAIT_BLACK_ORDER, TRAIT_ELITE],
        attack: 3,
        scheme: 1,
        hitPoints: 6,
        boost: 3,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_THIS_ATTACK,
                    effect: {
                        type: EFFECT_MODIFY_ATTACK,
                        params: {
                            target: TARGET_EFFECT,
                            modify: {
                                keywords: {
                                    [KEYWORD_OVERKILL]: true,
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const supergiant = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Supergiganta',
        set: SET,
        image: 'sets/black-order/21086.png',
        unique: true,
        traits: [TRAIT_BLACK_ORDER, TRAIT_ELITE],
        attack: 2,
        scheme: 2,
        hitPoints: 5,
        boost: 2,
        keywords: {
            quickStrike: true,
        },
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_THIS_ATTACK,
                    condition: {'effect.takenDamage': '>0'},
                    effect: {
                        type: EFFECT_STUN,
                        params: {
                            target: TARGET_ATTACKED,
                        },
                    },
                },
            },
        ],
    },
};

const blackOrder = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: 'La Orden Negra',
        set: SET,
        image: 'sets/black-order/21087.png',
        startingThreat: [2, true],
        icons: {hazard: 1},
        boost: 2,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    validation: {
                        type: EFFECT_CANNOT_TARGET,
                        params: {
                            effectCategories: [EFFECT_CATEGORY_THREAT_REMOVAL],
                            effectCondition: {
                                sourceTarget: {
                                    operator: 'eq',
                                    path: 'targetCard',
                                },
                                'match.inPlayCards.*': {
                                    some: {
                                        isMinion: true,
                                        traits: TRAIT_BLACK_ORDER,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const weHaveBloodToSpare = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: 'Tenemos sangre de sobra',
        set: SET,
        image: 'sets/black-order/21088.png',
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_FOR_EACH,
                                    params: {
                                        target: TARGET_ALL_PLAYERS,
                                        effect: {
                                            type: EFFECT_FOR_EACH,
                                            params: {
                                                target: TARGET_ALL_ENGAGED_MINIONS,
                                                effect: {
                                                    type: EFFECT_ACTIVATE,
                                                    params: {
                                                        target: TARGET_ALL_ENGAGED_MINIONS,
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                                {
                                    type: EFFECT_FOR_EACH,
                                    params: {
                                        target: TARGET_ALL_PLAYERS,
                                        condition: {'minions.length': 0},
                                        effect: {
                                            type: EFFECT_CHAINED,
                                            params: {
                                                effects: [
                                                    {
                                                        type: EFFECT_SEARCH_CARDS,
                                                        params: {
                                                            locations: [
                                                                PLACE_ENCOUNTER_DECK_CARDS,
                                                                PLACE_ENCOUNTER_DISCARD,
                                                            ],
                                                            filter: {
                                                                type: CARD_TYPE_MINION,
                                                                traits: TRAIT_BLACK_ORDER,
                                                            },
                                                            title: 'Busca un Esbirro de la Orden Negra',
                                                        },
                                                    },
                                                    {
                                                        type: EFFECT_ENGAGE,
                                                        params: {
                                                            target: TARGET_YOU,
                                                        },
                                                    },
                                                ],
                                            },
                                        },
                                    },
                                },
                                {
                                    type: EFFECT_SHUFFLE_DECK,
                                    params: {
                                        target: TARGET_ENCOUNTER_DECK,
                                    },
                                },
                            ],
                        },
                    },
                },
            },
        ],
    },
};

export default {
    _id: SET,
    config: {
        name: 'Orden Negra',
        standard: false,
        cards: [
            {count: 1, card: blackDwarf},
            {count: 1, card: supergiant},
            {count: 1, card: blackOrder},
            {count: 1, card: weHaveBloodToSpare},
        ],
    },
};
