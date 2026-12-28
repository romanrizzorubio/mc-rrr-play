import {
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FIRST_PLAYER_ACTION,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_ACTION,
    ABILITY_OPTION,
    ABILITY_SETUP,
    ABILITY_WHEN_REVEALED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    CALC_STAGE,
    CARD_TYPE_ENVIRONMENT,
    CARD_TYPE_MAIN_SCHEME_A_CARD,
    CARD_TYPE_MAIN_SCHEME_B_CARD,
    CARD_TYPE_TREACHERY,
    CARD_TYPE_VILLAIN,
    CHARACTER_VILLAIN,
    EFFECT_ADD_ACCELERATION_TOKEN,
    EFFECT_ADVANCE_MAIN_SCHEME_STAGE,
    EFFECT_ASSIGN_DAMAGE,
    EFFECT_CHAINED,
    EFFECT_CHOOSE_ABILITY,
    EFFECT_CONFUSE,
    EFFECT_DEAL_ENCOUNTER,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF,
    EFFECT_ENEMY_ATTACK,
    EFFECT_ENEMY_SCHEME,
    EFFECT_EXHAUST,
    EFFECT_FLIP,
    EFFECT_FOR_EACH,
    EFFECT_INCLUDE_ASIDE_CARDS,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_SCHEME_VALUE,
    EFFECT_PREVENT_DEFEAT,
    EFFECT_PUT_PLAY,
    EFFECT_REMOVE_THREAT,
    EFFECT_SET_LIFE,
    EFFECT_SHUFFLE_DECK,
    EFFECT_STUN,
    EFFECT_TOUGH,
    EFFECT_WIN_GAME,
    PLACE_ASIDE_MATCH,
    TARGET_ALL_PLAYERS,
    TARGET_ALL_SUPPORTS,
    TARGET_EFFECT,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENVIRONMENT,
    TARGET_MAIN_SCHEME,
    TARGET_ROUND,
    TARGET_SCENARIO,
    TARGET_SOURCE,
    TARGET_SIDE,
    TARGET_THIS,
    TARGET_VILLAIN,
    TARGET_YOU,
    TARGET_YOUR_SUPERHERO,
    TRAIT_AERIAL,
    TRAIT_ELDER_OF_THE_UNIVERSE,
    TRAIT_WOUNDED,
    TRAIT_LOCATION,
    TRAIT_VEHICLE,
    TRIGGER_CHARACTER_GET_ATTACK,
    TRIGGER_CHARACTER_WOULD_BE_DEFEATED,
    TRIGGER_REMOVE_THREAT,
    TRIGGER_ROUND_ENDS,
    TRIGGER_THIS_GET_SCHEME,
    TRIGGER_VILLAIN_PHASE_START,
} from 'mc-shared';

const SET = 'escape-the-museum';
const IMAGE_FOLDER = `scenarios/${SET}`;
const COLLECTOR_NAME = 'El Coleccionista';
const LABYRINTH_LIBRARY_NAME = 'Biblioteca laberíntica';
const YOU_ARE_MINE_NAME = '¡Ya sois míos!';
const IMPOSSIBLE_GEOMETRY_NAME = 'Geometría imposible';
const SHIP_COMMAND_SET = 'ship-command';
const MILANO_NAME = 'Milano';
const MILANO_CONDITION = {name: MILANO_NAME, set: SHIP_COMMAND_SET};
const COLLECTOR_CONDITION = {name: COLLECTOR_NAME, set: SET};
const LABYRINTH_LIBRARY_CONDITION = {
    name: LABYRINTH_LIBRARY_NAME,
    set: SET,
};

const villainStageBonus = [
    {
        type: ABILITY_CONSTANT,
        params: {
            trigger: TRIGGER_CHARACTER_GET_ATTACK,
            triggerParams: {target: TARGET_THIS},
            effect: {
                type: EFFECT_MODIFY_ATTACK_VALUE,
                params: {
                    target: TARGET_EFFECT,
                    paramsCalc: {
                        formula: CALC_STAGE,
                        target: TARGET_MAIN_SCHEME,
                    },
                },
            },
        },
    },
    {
        type: ABILITY_CONSTANT,
        params: {
            trigger: TRIGGER_THIS_GET_SCHEME,
            triggerParams: {target: TARGET_THIS},
            effect: {
                type: EFFECT_MODIFY_SCHEME_VALUE,
                params: {
                    target: TARGET_EFFECT,
                    paramsCalc: {
                        formula: CALC_STAGE,
                        target: TARGET_MAIN_SCHEME,
                    },
                },
            },
        },
    },
];

const cannotBeDefeated = {
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_CHARACTER_WOULD_BE_DEFEATED,
        triggerParams: {target: TARGET_THIS},
        effect: {
            type: EFFECT_PREVENT_DEFEAT,
            params: {target: TARGET_EFFECT},
        },
    },
};

const flipAndResetLife = life => ({
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_ROUND_ENDS,
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_FLIP,
                        params: {
                            target: TARGET_VILLAIN,
                            condition: COLLECTOR_CONDITION,
                            formTarget: TARGET_SIDE,
                        },
                    },
                    {
                        type: EFFECT_SET_LIFE,
                        params: {
                            target: TARGET_VILLAIN,
                            condition: COLLECTOR_CONDITION,
                            life: [life, true],
                        },
                    },
                ],
            },
        },
    },
});

const replaceVillainDefeat = {
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_CHARACTER_WOULD_BE_DEFEATED,
        triggerParams: {target: TARGET_THIS},
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_PREVENT_DEFEAT,
                        params: {target: TARGET_EFFECT},
                    },
                    {
                        type: EFFECT_REMOVE_THREAT,
                        params: {
                            target: TARGET_MAIN_SCHEME,
                            threat: [3, true],
                        },
                    },
                    {
                        type: EFFECT_FLIP,
                        params: {
                            target: TARGET_VILLAIN,
                            condition: COLLECTOR_CONDITION,
                            formTarget: TARGET_SIDE,
                        },
                    },
                ],
            },
        },
    },
};

const collectorSide = ({
    image,
    attack,
    scheme,
    hitPoints,
    traits,
    abilities,
}) => ({
    type: CARD_TYPE_VILLAIN,
    params: {
        name: COLLECTOR_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/${image}.png`,
        stage: 1,
        unique: true,
        traits,
        attack,
        scheme,
        hitPoints,
        abilities,
    },
});

const collector = (normalSide, woundedSide) => ({
    type: CARD_TYPE_VILLAIN,
    params: {
        sameCard: true,
        sides: [normalSide, woundedSide],
    },
});

const normalCollector = collector(
    collectorSide({
        image: '16080a',
        attack: 1,
        scheme: 1,
        hitPoints: [8, true],
        traits: [TRAIT_ELDER_OF_THE_UNIVERSE],
        abilities: [
            ...villainStageBonus,
            replaceVillainDefeat,
        ],
    }),
    collectorSide({
        image: '16080b',
        attack: 0,
        scheme: 0,
        hitPoints: Infinity,
        traits: [TRAIT_ELDER_OF_THE_UNIVERSE, TRAIT_WOUNDED],
        abilities: [
            cannotBeDefeated,
            flipAndResetLife(8),
        ],
    })
);

const expertCollector = collector(
    collectorSide({
        image: '16081a',
        attack: 2,
        scheme: 2,
        hitPoints: [10, true],
        traits: [TRAIT_ELDER_OF_THE_UNIVERSE],
        abilities: [
            ...villainStageBonus,
            replaceVillainDefeat,
        ],
    }),
    collectorSide({
        image: '16081b',
        attack: 2,
        scheme: 2,
        hitPoints: Infinity,
        traits: [TRAIT_ELDER_OF_THE_UNIVERSE, TRAIT_WOUNDED],
        abilities: [
            cannotBeDefeated,
            flipAndResetLife(10),
        ],
    })
);

const putMilanoIntoPlay = {
    type: ABILITY_WHEN_REVEALED,
    params: {
        effect: {
            type: EFFECT_PUT_PLAY,
            params: {
                cardSource: 'match.scenario.apart',
                cardCondition: MILANO_CONDITION,
                controller: 'match.initialPlayer',
                target: TARGET_SCENARIO,
            },
        },
    },
};

const revealTheGreatEscape = {
    type: ABILITY_WHEN_REVEALED,
    params: {
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_FLIP,
                        params: {
                            target: TARGET_ENVIRONMENT,
                            condition: LABYRINTH_LIBRARY_CONDITION,
                            formTarget: TARGET_SIDE,
                        },
                    },
                    {
                        type: EFFECT_ADD_ACCELERATION_TOKEN,
                        params: {
                            target: TARGET_MAIN_SCHEME,
                            count: 1,
                        },
                    },
                    {
                        type: EFFECT_INCLUDE_ASIDE_CARDS,
                        params: {
                            from: PLACE_ASIDE_MATCH,
                            condition: {set: SHIP_COMMAND_SET},
                            target: TARGET_ENCOUNTER_DECK,
                            ownerTarget: TARGET_SCENARIO,
                        },
                    },
                    {
                        type: EFFECT_SHUFFLE_DECK,
                        params: {target: TARGET_SCENARIO},
                    },
                ],
            },
        },
    },
};

const advanceWhenThreatIsRemoved = stage => ({
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_REMOVE_THREAT,
        triggerParams: {target: TARGET_THIS},
        condition: {
            'effect.selectedTarget.stage': stage - 1,
            'effect.selectedTarget.threat': {
                operator: 'lte',
                path: 'effect.threat',
            },
        },
        effect: {
            type: EFFECT_ADVANCE_MAIN_SCHEME_STAGE,
            params: {stage},
        },
    },
});

const removeThreatToAdvance = {
    type: ABILITY_FIRST_PLAYER_ACTION,
    params: {
        name: 'Agota la Milano para quitar 3 de Amenaza de este Plan',
        arrow: {
            type: EFFECT_EXHAUST,
            params: {
                target: TARGET_ALL_SUPPORTS,
                condition: MILANO_CONDITION,
            },
        },
        effect: {
            type: EFFECT_REMOVE_THREAT,
            params: {
                target: TARGET_MAIN_SCHEME,
                threat: 3,
            },
        },
    },
};

const winWhenThreatIsRemoved = {
    type: ABILITY_FORCED_RESPONSE,
    params: {
        trigger: TRIGGER_REMOVE_THREAT,
        triggerParams: {target: TARGET_THIS},
        condition: {'effect.selectedTarget.threat': 0},
        effect: {type: EFFECT_WIN_GAME},
    },
};

const libraryAction = {
    type: ABILITY_HERO_ACTION,
    params: {
        name: 'Coge una carta de Encuentro para quitar 5 de Amenaza',
        requiresConfirmation: true,
        limit: {
            count: 1,
            target: TARGET_ROUND,
            perPlayer: true,
        },
        arrow: {
            type: EFFECT_DEAL_ENCOUNTER,
            params: {
                count: 1,
                target: TARGET_YOU,
            },
        },
        effect: {
            type: EFFECT_REMOVE_THREAT,
            params: {
                target: TARGET_MAIN_SCHEME,
                threat: 5,
            },
        },
    },
};

const museumChoice = {
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_VILLAIN_PHASE_START,
        effect: {
            type: EFFECT_CHOOSE_ABILITY,
            params: {
                options: [
                    {
                        type: ABILITY_OPTION,
                        params: {
                            name: 'Agota la Milano para repartir 2 de Daño indirecto entre los jugadores',
                            arrow: {
                                type: EFFECT_EXHAUST,
                                params: {
                                    target: TARGET_ALL_SUPPORTS,
                                    condition: MILANO_CONDITION,
                                },
                            },
                            effect: {
                                type: EFFECT_FOR_EACH,
                                params: {
                                    target: TARGET_ALL_PLAYERS,
                                    effect: {
                                        type: EFFECT_ASSIGN_DAMAGE,
                                        params: {
                                            target: TARGET_YOU,
                                            damage: 2,
                                        },
                                    },
                                },
                            },
                        },
                    },
                    {
                        type: ABILITY_OPTION,
                        params: {
                            name: 'Reparte 3 de Daño indirecto entre los jugadores',
                            effect: {
                                type: EFFECT_FOR_EACH,
                                params: {
                                    target: TARGET_ALL_PLAYERS,
                                    effect: {
                                        type: EFFECT_ASSIGN_DAMAGE,
                                        params: {
                                            target: TARGET_YOU,
                                            damage: 3,
                                        },
                                    },
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
};

const labyrinthMuseumEnvironment = {
    type: CARD_TYPE_ENVIRONMENT,
    params: {
        sameCard: true,
        sides: [
            {
                type: CARD_TYPE_ENVIRONMENT,
                params: {
                    name: LABYRINTH_LIBRARY_NAME,
                    set: SET,
                    image: `${IMAGE_FOLDER}/16085a.png`,
                    unique: true,
                    traits: [TRAIT_LOCATION],
                    abilities: [libraryAction],
                },
            },
            {
                type: CARD_TYPE_ENVIRONMENT,
                params: {
                    name: 'Nave museo',
                    set: SET,
                    image: `${IMAGE_FOLDER}/16085b.png`,
                    unique: true,
                    traits: [TRAIT_AERIAL, TRAIT_VEHICLE],
                    abilities: [museumChoice],
                },
            },
        ],
    },
};

const youAreMine = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: YOU_ARE_MINE_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16086.png`,
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED_ALTEREGO,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_EXHAUST,
                                    params: {target: TARGET_YOUR_SUPERHERO},
                                },
                                {
                                    type: EFFECT_ENEMY_SCHEME,
                                    params: {
                                        enemyType: CHARACTER_VILLAIN,
                                        target: TARGET_MAIN_SCHEME,
                                    },
                                },
                            ],
                        },
                    },
                },
            },
            {
                type: ABILITY_WHEN_REVEALED_HERO,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_STUN,
                                    params: {target: TARGET_YOU},
                                },
                                {
                                    type: EFFECT_ENEMY_ATTACK,
                                    params: {
                                        enemyType: CHARACTER_VILLAIN,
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
                    type: EFFECT_TOUGH,
                    params: {target: TARGET_VILLAIN},
                },
            },
        },
    },
};

const impossibleGeometry = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: IMPOSSIBLE_GEOMETRY_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16087.png`,
        boost: 1,
        keywords: {incite: 1},
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            condition: {'player.isConfused': true},
                            effect: {
                                type: EFFECT_DISCARD_GAME,
                                params: {
                                    target: TARGET_SOURCE,
                                    source: 'player.gameZone.cards',
                                    selectCount: 1,
                                    title: 'Descarta una carta que controles',
                                },
                            },
                            effectNot: {
                                type: EFFECT_CONFUSE,
                                params: {target: TARGET_YOU},
                            },
                        },
                    },
                },
            },
        ],
    },
};

const mainScheme = ({
    name,
    stage,
    image,
    startingThreat,
    acceleration,
    value,
    abilitiesA = [],
    abilitiesB = [],
}) => [
    {
        type: CARD_TYPE_MAIN_SCHEME_A_CARD,
        params: {
            name,
            set: SET,
            image: `${IMAGE_FOLDER}/${image}a.png`,
            stage,
            ...(abilitiesA.length ? {abilities: abilitiesA} : {}),
        },
    },
    {
        type: CARD_TYPE_MAIN_SCHEME_B_CARD,
        params: {
            name,
            set: SET,
            image: `${IMAGE_FOLDER}/${image}b.png`,
            stage,
            startingThreat: [startingThreat, true],
            acceleration: [acceleration, true],
            value: [value, true],
            final: true,
            ...(abilitiesB.length ? {abilities: abilitiesB} : {}),
        },
    },
];

const labyrinth = {
    type: ABILITY_SETUP,
    params: {
        effect: {
            type: EFFECT_PUT_PLAY,
            params: {
                cardSource: 'match.scenario.apart',
                cardCondition: LABYRINTH_LIBRARY_CONDITION,
                controller: 'match.scenario',
                target: TARGET_SCENARIO,
            },
        },
    },
};

const schemes = [
    mainScheme({
        name: 'En busca de la Milano',
        stage: 1,
        image: '16082',
        startingThreat: 7,
        acceleration: 1,
        value: 11,
        abilitiesA: [labyrinth],
        abilitiesB: [advanceWhenThreatIsRemoved(2)],
    }),
    mainScheme({
        name: 'Perdidos en el museo',
        stage: 2,
        image: '16083',
        startingThreat: 11,
        acceleration: 1,
        value: 15,
        abilitiesA: [putMilanoIntoPlay],
        abilitiesB: [advanceWhenThreatIsRemoved(3)],
    }),
    mainScheme({
        name: 'La gran fuga',
        stage: 3,
        image: '16084',
        startingThreat: 8,
        acceleration: 1,
        value: 12,
        abilitiesA: [revealTheGreatEscape],
        abilitiesB: [removeThreatToAdvance, winWhenThreatIsRemoved],
    }),
];

export default {
    _id: SET,
    name: 'Huida del museo',
    folder: SET,
    config: {
        name: SET,
        villains: [normalCollector],
        expertVillains: [expertCollector],
        mainSchemes: schemes,
        sets: ['standard', 'galactic-artifacts', SHIP_COMMAND_SET],
        defaultSets: ['menagerie-medley'],
        setAsideSets: [SHIP_COMMAND_SET],
        setupKeywordExclusions: [MILANO_CONDITION],
        cards: [
            {
                count: 3,
                card: youAreMine,
            },
            {
                count: 3,
                card: impossibleGeometry,
            },
        ],
        setAsideCards: [
            {
                count: 1,
                card: labyrinthMuseumEnvironment,
            },
        ],
    },
};
