import {
    ABILITY_BOOST,
    ABILITY_WHEN_DEFEATED,
    ABILITY_WHEN_REVEALED,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    EFFECT_CHAINED,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DISCARD_UNTIL,
    EFFECT_ENGAGE,
    EFFECT_TOUGH,
    KEYWORD_GUARD,
    TARGET_ENCOUNTER_DECK,
    TARGET_YOU,
    TARGET_VILLAIN,
    TRAIT_BLACK_ORDER,
} from 'mc-shared';

const SET = 'armies-of-titan';

const blackOrderInfantryEffect = () => ({
    type: EFFECT_TOUGH,
    params: {
        target: TARGET_VILLAIN,
    },
});

const blackOrderInfantry = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Infantería de la Orden Negra',
        set: SET,
        image: 'sets/armies-of-titan/21089.png',
        traits: [TRAIT_BLACK_ORDER],
        boost: 0,
        attack: 2,
        scheme: 1,
        hitPoints: 4,
        keywords: {
            [KEYWORD_GUARD]: true,
        },
        abilities: [
            {
                type: ABILITY_WHEN_DEFEATED,
                params: {
                    effect: blackOrderInfantryEffect(),
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: blackOrderInfantryEffect(),
            },
        },
    },
};

const blackOrderScoutEffect = () => ({
    type: EFFECT_DISCARD_RANDOM,
    params: {
        count: 1,
        target: TARGET_YOU,
    },
});

const blackOrderScout = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Batidor',
        set: SET,
        image: 'sets/armies-of-titan/21090.png',
        traits: [TRAIT_BLACK_ORDER],
        boost: 0,
        attack: 1,
        scheme: 1,
        hitPoints: 2,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: blackOrderScoutEffect(),
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: blackOrderScoutEffect(),
            },
        },
    },
};

const landingShip = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: 'Nave de desembarco',
        set: SET,
        image: 'sets/armies-of-titan/21091.png',
        boost: 2,
        startingThreat: [2, true],
        icons: {
            acceleration: 1,
        },
        abilities: [
            {
                type: ABILITY_WHEN_DEFEATED,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_DISCARD_UNTIL,
                                    params: {
                                        target: TARGET_ENCOUNTER_DECK,
                                        condition: {
                                            isMinion: true,
                                        },
                                    },
                                },
                                {
                                    type: EFFECT_ENGAGE,
                                    params: {
                                        cardSource: 'selectedCard',
                                        target: TARGET_YOU,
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
        name: 'Ejércitos de Titán',
        standard: false,
        cards: [
            {count: 2, card: blackOrderInfantry},
            {count: 2, card: blackOrderScout},
            {count: 2, card: landingShip},
        ],
    },
};
