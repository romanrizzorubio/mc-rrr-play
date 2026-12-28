import {
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_WHEN_REVEALED,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    EFFECT_CHAINED,
    EFFECT_DEAL_BOOST,
    EFFECT_DISCARD_UNTIL,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_RANDOM_CARD,
    EFFECT_REMOVE_CARD,
    EFFECT_REVEAL_ENCOUNTER,
    EFFECT_STORE_BOOST,
    EFFECT_TOUGH,
    TARGET_ENCOUNTER_DECK,
    TARGET_EFFECT,
    TARGET_SOURCE,
    TARGET_VILLAIN,
    TRAIT_CRIMINAL,
    TRIGGER_CHARACTER_GET_ATTACK,
    TRIGGER_THIS_ATTACK,
} from 'mc-shared';

const SET = 'space-pirates';

const pirateCommander = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Comandante pirata',
        set: SET,
        image: 'sets/space-pirates/16138.png',
        traits: [TRAIT_CRIMINAL],
        boost: 1,
        attack: 2,
        scheme: 2,
        hitPoints: 6,
        keywords: {
            quickStrike: true,
        },
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_THIS_ATTACK,
                    condition: {
                        'effect.takenDamage': '>0',
                        'effect.selectedTarget.isSuperhero': true,
                    },
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_RANDOM_CARD,
                                    params: {
                                        target: TARGET_SOURCE,
                                        source: 'player.hand.cards',
                                        count: 1,
                                        showDialog: true,
                                    },
                                },
                                {
                                    type: EFFECT_REMOVE_CARD,
                                    params: {
                                        target: TARGET_SOURCE,
                                        source: 'effects.0.cards.0',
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
                        target: TARGET_VILLAIN,
                    },
                },
            },
        },
    },
};

const pirateLackey = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Lacaya pirata',
        set: SET,
        image: 'sets/space-pirates/16139.png',
        traits: [TRAIT_CRIMINAL],
        boost: 1,
        attack: 2,
        scheme: 1,
        hitPoints: 3,
        keywords: {
            quickStrike: true,
        },
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_THIS_ATTACK,
                    condition: {
                        'effect.takenDamage': '>0',
                        'effect.selectedTarget.isSuperhero': true,
                    },
                    effect: {
                        type: EFFECT_REMOVE_CARD,
                        params: {
                            target: TARGET_SOURCE,
                            source: 'player.deck.cards.0',
                            showDialog: true,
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
                        target: TARGET_VILLAIN,
                    },
                },
            },
        },
    },
};

const raiseTheAlarm = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: 'Dar la voz de alarma',
        set: SET,
        image: 'sets/space-pirates/16140.png',
        boost: 0,
        startingThreat: [2, true],
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CHARACTER_GET_ATTACK,
                    condition: {
                        'effect.selectedTarget.isEnemy': true,
                    },
                    effect: {
                        type: EFFECT_MODIFY_ATTACK_VALUE,
                        params: {
                            target: TARGET_EFFECT,
                            count: 1,
                        },
                    },
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_REVEAL_ENCOUNTER,
                    params: {
                        card: 'card',
                    },
                },
            },
        },
    },
};

const honorAmongThieves = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: 'Honor entre ladrones',
        set: SET,
        image: 'sets/space-pirates/16141.png',
        boost: 2,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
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
                                            traits: [TRAIT_CRIMINAL],
                                        },
                                        removeFromDiscard: true,
                                        showDiscardedCards: true,
                                        title: 'Cartas descartadas por Honor entre ladrones',
                                    },
                                },
                                {
                                    type: EFFECT_REVEAL_ENCOUNTER,
                                    params: {
                                        card: 'selectedCard',
                                    },
                                },
                                {
                                    type: EFFECT_TOUGH,
                                    params: {
                                        target: TARGET_SOURCE,
                                        source: 'effects.0.selectedCard',
                                    },
                                },
                                {
                                    type: EFFECT_STORE_BOOST,
                                    params: {
                                        target: TARGET_VILLAIN,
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
        name: 'Piratas espaciales',
        standard: false,
        cards: [
            {count: 1, card: pirateCommander},
            {count: 4, card: pirateLackey},
            {count: 1, card: raiseTheAlarm},
            {count: 2, card: honorAmongThieves},
        ],
    },
};
