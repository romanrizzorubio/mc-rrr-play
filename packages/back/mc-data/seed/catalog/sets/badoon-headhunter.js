import {
    ABILITY_BOOST,
    ABILITY_WHEN_REVEALED,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_DEAL_BOOST,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DO_IF,
    EFFECT_ENGAGE,
    EFFECT_EXHAUST,
    EFFECT_PLACE_THREAT,
    EFFECT_TAKE_DAMAGE,
    KEYWORD_HINDER,
    KEYWORD_PATROL,
    KEYWORD_SURGE,
    KEYWORD_VILLAINOUS,
    KEYWORD_VICTORY,
    TARGET_MAIN_SCHEME,
    TARGET_YOU,
    TARGET_YOUR_SUPERHERO,
    TARGET_VILLAIN,
    TRAIT_BADOON,
} from 'mc-shared';

const SET = 'badoon-headhunter';

const badoonHeadhunter = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Cazador de cabezas badoon',
        set: SET,
        image: 'sets/badoon-headhunter/16183.png',
        traits: [TRAIT_BADOON],
        boost: 0,
        attack: 1,
        scheme: 1,
        hitPoints: 7,
        keywords: {
            [KEYWORD_VICTORY]: 2,
            [KEYWORD_VILLAINOUS]: true,
        },
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_ENGAGE,
                    params: {
                        cardSource: 'card',
                        target: TARGET_YOU,
                    },
                },
            },
        },
    },
};

const onTheHunt = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: 'De cacería',
        set: SET,
        image: 'sets/badoon-headhunter/16184.png',
        boost: 1,
        keywords: {[KEYWORD_SURGE]: true},
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_CHOOSE,
                        params: {
                            options: [
                                {
                                    type: EFFECT_TAKE_DAMAGE,
                                    params: {
                                        title: 'Sufre 2 de Daño',
                                        damage: 2,
                                        target: TARGET_YOU,
                                    },
                                },
                                {
                                    type: EFFECT_DISCARD_RANDOM,
                                    params: {
                                        title: 'Descarta 1 carta al azar de tu mano',
                                        count: 1,
                                        target: TARGET_YOU,
                                    },
                                },
                            ],
                        },
                    },
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_DEAL_BOOST,
                    params: {
                        count: 1,
                        target: TARGET_VILLAIN,
                    },
                },
            },
        },
    },
};

const guiltyOfAcrime = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: 'Culpable de un delito',
        set: SET,
        image: 'sets/badoon-headhunter/16185.png',
        boost: 1,
        keywords: {[KEYWORD_SURGE]: true},
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_EXHAUST,
                                    params: {
                                        target: TARGET_YOUR_SUPERHERO,
                                    },
                                },
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            'effects.0.resolved': false,
                                        },
                                        effect: {
                                            type: EFFECT_PLACE_THREAT,
                                            params: {
                                                threat: 2,
                                                target: TARGET_MAIN_SCHEME,
                                            },
                                        },
                                    },
                                },
                            ],
                        },
                    },
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_DEAL_BOOST,
                    params: {
                        count: 1,
                        target: TARGET_VILLAIN,
                    },
                },
            },
        },
    },
};

const headhunterHenchman = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Secuaz de cazador de cabezas',
        set: SET,
        image: 'sets/badoon-headhunter/16186.png',
        traits: [TRAIT_BADOON],
        boost: 3,
        attack: 2,
        scheme: 1,
        hitPoints: 8,
        keywords: {
            [KEYWORD_SURGE]: true,
            [KEYWORD_PATROL]: true,
        },
    },
};

const captureTheFugitives = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: 'Captura de fugitivos',
        set: SET,
        image: 'sets/badoon-headhunter/16187.png',
        boost: 3,
        startingThreat: 2,
        icons: {crisis: true},
        keywords: {
            [KEYWORD_SURGE]: true,
            [KEYWORD_HINDER]: [3, true],
        },
    },
};

export default {
    _id: SET,
    config: {
        name: 'Cazador de Cabezas Badoon',
        standard: false,
        cards: [
            {count: 1, card: badoonHeadhunter},
            {count: 1, card: onTheHunt},
            {count: 1, card: guiltyOfAcrime},
            {count: 1, card: headhunterHenchman},
            {count: 1, card: captureTheFugitives},
        ],
    },
};
