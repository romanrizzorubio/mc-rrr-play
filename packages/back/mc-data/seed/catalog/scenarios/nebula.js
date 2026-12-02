import {
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FIRST_PLAYER_ACTION,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_SETUP,
    ABILITY_SPECIAL,
    ABILITY_WHEN_REVEALED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    CALC_COUNT,
    CALC_SUM,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_ENVIRONMENT,
    CARD_TYPE_MAIN_SCHEME_A_CARD,
    CARD_TYPE_MAIN_SCHEME_B_CARD,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    CARD_TYPE_VILLAIN,
    CHARACTER_VILLAIN,
    EFFECT_ADD_KEYWORD,
    EFFECT_CHAINED,
    EFFECT_DELAYED,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DISCARD_UNTIL,
    EFFECT_DISCARD_GAME,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DO_IF,
    EFFECT_DO_IF_TAKE_DAMAGE,
    EFFECT_ENEMY_ATTACK,
    EFFECT_ENEMY_SCHEME,
    EFFECT_EXHAUST,
    EFFECT_FOR_EACH,
    EFFECT_MAY,
    EFFECT_PLACE_COUNTERS,
    EFFECT_PLACE_THREAT,
    EFFECT_PREVENT_DAMAGE,
    EFFECT_PUT_PLAY,
    EFFECT_REMOVE_CARD,
    EFFECT_REMOVE_COUNTER,
    EFFECT_REVEAL_ENCOUNTER,
    EFFECT_RESOLVE_SPECIAL_ABILITY,
    EFFECT_SHOW_CARDS,
    EFFECT_SIMULTANEOUS,
    EFFECT_SPEND,
    EFFECT_SURGE,
    EFFECT_STUN,
    EFFECT_STORE_BOOST,
    EFFECT_TAKE_DAMAGE,
    EFFECT_TOUGH,
    KEYWORD_RETALIATE,
    KEYWORD_STALWART,
    RESOURCE_ANY,
    TARGET_ACTIVATION,
    TARGET_ALL_PLAYERS,
    TARGET_ATTACHED,
    TARGET_CONDITION_CARD,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENVIRONMENT,
    TARGET_EFFECT,
    TARGET_MAIN_SCHEME,
    TARGET_ROUND,
    TARGET_SCENARIO,
    TARGET_SOURCE,
    TARGET_SUPPORT_YOU_CONTROL,
    TARGET_THIS,
    TARGET_VILLAIN,
    TARGET_YOU,
    TRAIT_AERIAL,
    TRAIT_CRIMINAL,
    TRAIT_TECHNIQUE,
    TRAIT_VEHICLE,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
    TRIGGER_CHARACTER_GET_KEYWORD,
    TRIGGER_CHARACTER_GET_RETALIATE,
    TRIGGER_ENCOUNTER_REVEAL,
    TRIGGER_VILLAIN_ACTIVATES,
    TRIGGER_VILLAIN_PHASE_START,
} from 'mc-shared';

const SET = 'nebula';
const IMAGE_FOLDER = `scenarios/${SET}`;
const VILLAIN_NAME = 'Nébula';
const AMBITION_NAME = 'Ambición sin escrúpulos';
const EVASIVE_MANOEUVERS_NAME = 'Maniobras evasivas';
const IRON_RESOLVE_NAME = 'Constancia férrea';
const MASTERY_WITH_WEAPONS_NAME = 'Maestría con las armas';
const OPEN_GUARD_NAME = 'Guardia abierta';
const KILLING_INTENT_NAME = 'Intenciones asesinas';
const FLYING_BARREL_NAME = 'Tonel volado';
const EVASION_SHIP_NAME = 'Nave de Nébula';
const READY_FOR_COMBAT_NAME = 'Lista para el combate';
const RUTHLESS_NAME = 'Despiadada';
const MILANO_NAME = 'Milano';
const SHIP_COMMAND_SET = 'ship-command';
const POWER_STONE_SET = 'power-stone';
const SPACE_PIRATES_SET = 'space-pirates';
const MILANO_CONDITION = {name: MILANO_NAME, set: SHIP_COMMAND_SET};
const TECHNIQUE_ATTACHMENT_CONDITION = {
    isAttachment: true,
    traits: TRAIT_TECHNIQUE,
};
const TECHNIQUE_ATTACHMENT_IN_PLAY_CONDITION = {
    ...TECHNIQUE_ATTACHMENT_CONDITION,
    isInPlay: true,
};
const TECHNIQUE_SPECIAL_SELECTION_TITLE =
    '¿Qué capacidad Especial quieres resolver?';
const TECHNIQUE_SPECIAL_SELECTION_PARAMS = {
    selectionTitle: TECHNIQUE_SPECIAL_SELECTION_TITLE,
    showSingleCardDialog: true,
};
const TECHNIQUE_SPECIAL_BOOST_SELECTION_TITLE =
    'Se va a resolver la siguiente técnica';
const TECHNIQUE_SPECIAL_RESOLUTION_TITLE =
    'Resolución de la capacidad Especial';
const TECHNIQUE_SPECIAL_RESOLUTION_SUBTITLE =
    'Se va a resolver la capacidad Especial de esta Técnica.';

const noEffect = () => ({
    type: EFFECT_DO_IF,
    params: {condition: {}},
});

const getFirstTechniqueSurgeAbility = perPlayer => ({
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_ENCOUNTER_REVEAL,
        condition: {
            'effect.selectedTarget.isAttachment': true,
            'effect.selectedTarget.traits': TRAIT_TECHNIQUE,
        },
        limit: {
            count: 1,
            target: TARGET_ROUND,
            ...(perPlayer ? {perPlayer: true} : {}),
        },
        effect: {type: EFFECT_SURGE},
    },
});

const resolveTechniqueSpecialAbilities = {
    type: EFFECT_RESOLVE_SPECIAL_ABILITY,
    params: {
        cards: 'match.inPlayCards',
        filter: TECHNIQUE_ATTACHMENT_CONDITION,
        resolveAll: true,
        ...TECHNIQUE_SPECIAL_SELECTION_PARAMS,
    },
};

const discardAllTechniqueAttachments = {
    type: EFFECT_FOR_EACH,
    params: {
        target: TARGET_SOURCE,
        source: 'effects.0.cards',
        condition: TECHNIQUE_ATTACHMENT_IN_PLAY_CONDITION,
        effect: {
            type: EFFECT_DISCARD_GAME,
            params: {
                target: TARGET_SOURCE,
                source: 'forEachTarget',
            },
        },
    },
};

const discardOneTechniqueAttachment = {
    type: EFFECT_DISCARD_GAME,
    params: {
        target: TARGET_SOURCE,
        source: 'effects.0.cards',
        condition: TECHNIQUE_ATTACHMENT_IN_PLAY_CONDITION,
        title: 'Elige 1 Accesorio <Técnica> para descartar',
    },
};

const removeDeckTopCardForTechniqueAttachment = {
    type: EFFECT_REMOVE_CARD,
    params: {
        target: TARGET_SOURCE,
        source: 'player.deck.cards.0',
        thenEffect: {
            type: EFFECT_DO_IF,
            params: {
                target: TARGET_YOU,
                condition: {},
                effect: discardOneTechniqueAttachment,
            },
        },
    },
};

const resolveSpecialsThenDiscardAll = {
    type: EFFECT_CHAINED,
    params: {
        effects: [
            resolveTechniqueSpecialAbilities,
            discardAllTechniqueAttachments,
        ],
    },
};

const resolveSpecialsThenDiscardOne = {
    type: EFFECT_CHAINED,
    params: {
        effects: [
            resolveTechniqueSpecialAbilities,
            discardOneTechniqueAttachment,
        ],
    },
};

const resolveSpecialsThenMayDiscardOne = {
    type: EFFECT_CHAINED,
    params: {
        effects: [
            resolveTechniqueSpecialAbilities,
            {
                type: EFFECT_DO_IF,
                params: {
                    condition: {
                        'effects.0.cards': {
                            some: TECHNIQUE_ATTACHMENT_IN_PLAY_CONDITION,
                        },
                    },
                    effect: {
                        type: EFFECT_MAY,
                        params: {
                            title: '¿Quieres retirar la primera carta de tu mazo para descartar 1 Accesorio <Técnica>?',
                            effect: removeDeckTopCardForTechniqueAttachment,
                            effectNot: noEffect(),
                        },
                    },
                },
            },
        ],
    },
};

const resolveNebulaActivation = effect => ({
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_VILLAIN_ACTIVATES,
        condition: {'effect.character.name': VILLAIN_NAME},
        effect,
    },
});

const villainStage = ({
    stage,
    image,
    attack,
    scheme,
    hitPoints,
    perPlayerSurge,
    activationEffect,
}) => ({
    type: CARD_TYPE_VILLAIN,
    params: {
        name: VILLAIN_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/${image}`,
        unique: true,
        stage,
        traits: [TRAIT_CRIMINAL],
        attack,
        scheme,
        hitPoints: [hitPoints, true],
        abilities: [
            getFirstTechniqueSurgeAbility(perPlayerSurge),
            resolveNebulaActivation(activationEffect),
        ],
    },
});

const nebulaOne = villainStage({
    stage: 1,
    image: '16088.png',
    attack: 2,
    scheme: 1,
    hitPoints: 14,
    perPlayerSurge: false,
    activationEffect: resolveSpecialsThenDiscardAll,
});

const nebulaTwo = villainStage({
    stage: 2,
    image: '16089.png',
    attack: 2,
    scheme: 2,
    hitPoints: 17,
    perPlayerSurge: true,
    activationEffect: resolveSpecialsThenDiscardOne,
});

const nebulaThree = villainStage({
    stage: 3,
    image: '16090.png',
    attack: 3,
    scheme: 2,
    hitPoints: 20,
    perPlayerSurge: true,
    activationEffect: resolveSpecialsThenMayDiscardOne,
});

const evasionAccelerationCalc = {
    formula: CALC_SUM,
    target: 'match.inPlayCards',
    property: 'counters',
    conditions: {name: EVASION_SHIP_NAME},
};

const setupNebula = {
    type: ABILITY_SETUP,
    params: {
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_PUT_PLAY,
                        params: {
                            cardSource: 'match.scenario.apart',
                            cardCondition: {name: EVASION_SHIP_NAME},
                            controller: 'match.scenario',
                            target: TARGET_SCENARIO,
                        },
                    },
                    {
                        type: EFFECT_DISCARD_FROM_DECK,
                        params: {
                            count: 2,
                            target: TARGET_ENCOUNTER_DECK,
                        },
                    },
                    {
                        type: EFFECT_FOR_EACH,
                        params: {
                            target: TARGET_SOURCE,
                            source: 'effects.1.cards',
                            condition: TECHNIQUE_ATTACHMENT_CONDITION,
                            effect: {
                                type: EFFECT_PUT_PLAY,
                                params: {
                                    cardSource: 'forEachTarget',
                                    controller: 'match.scenario',
                                    target: TARGET_VILLAIN,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
};

const discardForEachEvasionCounter = {
    count: 0,
    paramsCalc: {
        formula: CALC_SUM,
        target: 'match.inPlayCards',
        property: 'counters',
        conditions: {name: EVASION_SHIP_NAME},
        multiply: 2,
    },
};

const warpDriveActivated = {
    type: ABILITY_WHEN_REVEALED,
    params: {
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_PLACE_COUNTERS,
                        params: {
                            counters: 2,
                            target: TARGET_ENVIRONMENT,
                            condition: {name: EVASION_SHIP_NAME},
                        },
                    },
                    {
                        type: EFFECT_FOR_EACH,
                        params: {
                            target: TARGET_ALL_PLAYERS,
                            effect: {
                                type: EFFECT_DISCARD_FROM_DECK,
                                params: {
                                    ...discardForEachEvasionCounter,
                                    target: TARGET_YOU,
                                },
                            },
                        },
                    },
                    {
                        type: EFFECT_DISCARD_FROM_DECK,
                        params: {
                            ...discardForEachEvasionCounter,
                            target: TARGET_ENCOUNTER_DECK,
                        },
                    },
                ],
            },
        },
    },
};

const escapeArtA = {
    type: CARD_TYPE_MAIN_SCHEME_A_CARD,
    params: {
        name: 'El arte de la evasión',
        set: SET,
        image: `${IMAGE_FOLDER}/16091a.png`,
        stage: 1,
        abilities: [
            {
                type: ABILITY_SETUP,
                params: {effect: setupNebula.params.effect},
            },
        ],
    },
};

const escapeArtB = {
    type: CARD_TYPE_MAIN_SCHEME_B_CARD,
    params: {
        name: 'El arte de la evasión',
        set: SET,
        image: `${IMAGE_FOLDER}/16091b.png`,
        stage: 1,
        startingThreat: [2, true],
        accelerationCalc: evasionAccelerationCalc,
        value: [6, true],
    },
};

const warpDriveA = {
    type: CARD_TYPE_MAIN_SCHEME_A_CARD,
    params: {
        name: 'Motor de curvatura activado',
        set: SET,
        image: `${IMAGE_FOLDER}/16092a.png`,
        stage: 2,
        abilities: [warpDriveActivated],
    },
};

const warpDriveB = {
    type: CARD_TYPE_MAIN_SCHEME_B_CARD,
    params: {
        name: 'Motor de curvatura activado',
        set: SET,
        image: `${IMAGE_FOLDER}/16092b.png`,
        stage: 2,
        startingThreat: [3, true],
        accelerationCalc: evasionAccelerationCalc,
        value: [9, true],
        final: true,
    },
};

const exhaustMilano = {
    type: EFFECT_EXHAUST,
    params: {
        target: TARGET_SUPPORT_YOU_CONTROL,
        condition: MILANO_CONDITION,
    },
};

const spendUpToTwoResources = {
    type: EFFECT_SPEND,
    params: {
        allowPartial: true,
        minResources: 1,
        resources: [RESOURCE_ANY, RESOURCE_ANY],
        showCancel: true,
        title: 'Paga hasta 2 recursos de cualquier tipo',
    },
};

const attachToVillainAndResolveSpecialAfterActivation = {
    type: ABILITY_BOOST,
    params: {
        effect: {
            type: EFFECT_DELAYED,
            params: {
                target: TARGET_ACTIVATION,
                effect: {
                    type: EFFECT_CHAINED,
                    params: {
                        effects: [
                            {
                                type: EFFECT_PUT_PLAY,
                                params: {
                                    cardSource: 'card',
                                    controller: 'match.scenario',
                                    target: TARGET_VILLAIN,
                                },
                            },
                            {
                                type: EFFECT_RESOLVE_SPECIAL_ABILITY,
                                params: {
                                    target: TARGET_SOURCE,
                                    source: 'card',
                                    ...TECHNIQUE_SPECIAL_SELECTION_PARAMS,
                                    selectionTitle:
                                        TECHNIQUE_SPECIAL_BOOST_SELECTION_TITLE,
                                },
                            },
                        ],
                    },
                },
            },
        },
    },
};

const ambitionWithoutScruples = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: AMBITION_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16094.png`,
        traits: [TRAIT_TECHNIQUE],
        boost: 0,
        attach: {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        },
        abilities: [
            {
                type: ABILITY_SPECIAL,
                params: {
                    name: 'Especial',
                    effect: {
                        type: EFFECT_PLACE_THREAT,
                        params: {
                            target: TARGET_MAIN_SCHEME,
                            threat: 1,
                        },
                    },
                },
            },
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
                    triggerParams: {
                        target: TARGET_ATTACHED,
                    },
                    condition: {
                        'effect.isAttack': true,
                        triggeredTargetDamage: '>5',
                    },
                    hideDialog: true,
                    effect: {
                        type: EFFECT_PREVENT_DAMAGE,
                        params: {
                            target: TARGET_EFFECT,
                            paramsCalc: {
                                target: 'triggeredTargetDamage',
                                plus: -5,
                            },
                        },
                    },
                },
            },
        ],
        boostAbility: attachToVillainAndResolveSpecialAfterActivation,
    },
};

const evasiveManeuvers = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: EVASIVE_MANOEUVERS_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16095.png`,
        traits: [TRAIT_TECHNIQUE],
        boost: 0,
        attach: {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        },
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CHARACTER_GET_KEYWORD,
                    triggerParams: {
                        target: TARGET_ATTACHED,
                        keyword: KEYWORD_STALWART,
                    },
                    effect: {
                        type: EFFECT_ADD_KEYWORD,
                        params: {
                            keyword: {[KEYWORD_STALWART]: true},
                            target: TARGET_ATTACHED,
                        },
                    },
                },
            },
            {
                type: ABILITY_SPECIAL,
                params: {
                    name: 'Especial',
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            condition: {'player.isStunned': true},
                            effect: {
                                type: EFFECT_STORE_BOOST,
                                params: {target: TARGET_VILLAIN},
                            },
                            effectNot: {
                                type: EFFECT_STUN,
                                params: {target: TARGET_YOU},
                            },
                        },
                    },
                },
            },
        ],
        boostAbility: attachToVillainAndResolveSpecialAfterActivation,
    },
};

const ironResolve = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: IRON_RESOLVE_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16096.png`,
        traits: [TRAIT_TECHNIQUE],
        boost: 0,
        attach: {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        },
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CHARACTER_GET_KEYWORD,
                    triggerParams: {
                        target: TARGET_ATTACHED,
                        keyword: KEYWORD_STALWART,
                    },
                    effect: {
                        type: EFFECT_ADD_KEYWORD,
                        params: {
                            keyword: {[KEYWORD_STALWART]: true},
                            target: TARGET_ATTACHED,
                        },
                    },
                },
            },
            {
                type: ABILITY_SPECIAL,
                params: {
                    name: 'Especial',
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            condition: {'match.villain.isTough': true},
                            effect: {
                                type: EFFECT_STORE_BOOST,
                                params: {target: TARGET_VILLAIN},
                            },
                            effectNot: {
                                type: EFFECT_TOUGH,
                                params: {target: TARGET_VILLAIN},
                            },
                        },
                    },
                },
            },
        ],
        boostAbility: attachToVillainAndResolveSpecialAfterActivation,
    },
};

const masteryWithWeapons = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: MASTERY_WITH_WEAPONS_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16097.png`,
        traits: [TRAIT_TECHNIQUE],
        boost: 0,
        attach: {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        },
        abilities: [
            {
                type: ABILITY_SPECIAL,
                params: {
                    name: 'Especial',
                    effect: {
                        type: EFFECT_TAKE_DAMAGE,
                        params: {
                            target: TARGET_YOU,
                            damage: 1,
                        },
                    },
                },
            },
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CHARACTER_GET_RETALIATE,
                    triggerParams: {target: TARGET_ATTACHED},
                    effect: {
                        type: EFFECT_ADD_KEYWORD,
                        params: {
                            target: TARGET_ATTACHED,
                            keyword: {[KEYWORD_RETALIATE]: 1},
                        },
                    },
                },
            },
        ],
        boostAbility: attachToVillainAndResolveSpecialAfterActivation,
    },
};

const openGuard = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: OPEN_GUARD_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16098.png`,
        traits: [TRAIT_TECHNIQUE],
        boost: 0,
        attach: {
            target: TARGET_CONDITION_CARD,
            condition: {name: VILLAIN_NAME},
        },
        abilities: [
            {
                type: ABILITY_SPECIAL,
                params: {
                    name: 'Especial',
                    effect: {
                        type: EFFECT_DISCARD_RANDOM,
                        params: {
                            count: 1,
                            target: TARGET_YOU,
                        },
                    },
                },
            },
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
                    triggerParams: {
                        target: TARGET_ATTACHED,
                    },
                    condition: {'effect.isAttack': true},
                    hideDialog: true,
                    effect: {
                        type: EFFECT_PREVENT_DAMAGE,
                        params: {
                            target: TARGET_EFFECT,
                            damage: 1,
                        },
                    },
                },
            },
        ],
        boostAbility: attachToVillainAndResolveSpecialAfterActivation,
    },
};

const killingIntent = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: KILLING_INTENT_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16099.png`,
        startingThreat: [2, true],
        boost: 3,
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
                                        condition: TECHNIQUE_ATTACHMENT_CONDITION,
                                        showDiscardedCards: true,
                                    },
                                },
                                {
                                    type: EFFECT_REVEAL_ENCOUNTER,
                                    params: {card: 'selectedCard'},
                                },
                            ],
                        },
                    },
                },
            },
        ],
    },
};

const placeEvasionCounterOnNebulaShip = {
    type: EFFECT_PLACE_COUNTERS,
    params: {
        counters: 1,
        target: TARGET_ENVIRONMENT,
        condition: {name: EVASION_SHIP_NAME},
    },
};

const flyingBarrel = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: FLYING_BARREL_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16100.png`,
        keywords: {incite: 1, surge: true},
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: placeEvasionCounterOnNebulaShip,
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: placeEvasionCounterOnNebulaShip,
            },
        },
    },
};

const readyForCombat = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: READY_FOR_COMBAT_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16101.png`,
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
                                        condition:
                                            TECHNIQUE_ATTACHMENT_CONDITION,
                                        showDiscardedCards: true,
                                    },
                                },
                                {
                                    type: EFFECT_REVEAL_ENCOUNTER,
                                    params: {
                                        card: 'selectedCard',
                                        thenEffect: {
                                            type: EFFECT_CHAINED,
                                            params: {
                                                effects: [
                                                    {
                                                        type: EFFECT_SHOW_CARDS,
                                                        params: {
                                                            target:
                                                                TARGET_SOURCE,
                                                            source:
                                                                'selectedCard',
                                                            title:
                                                                TECHNIQUE_SPECIAL_RESOLUTION_TITLE,
                                                            subtitle:
                                                                TECHNIQUE_SPECIAL_RESOLUTION_SUBTITLE,
                                                        },
                                                    },
                                                    {
                                                        type:
                                                            EFFECT_RESOLVE_SPECIAL_ABILITY,
                                                        params: {
                                                            cards:
                                                                'selectedCards',
                                                            filter:
                                                                TECHNIQUE_ATTACHMENT_CONDITION,
                                                        },
                                                    },
                                                ],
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
    },
};

const ruthless = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: RUTHLESS_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16102.png`,
        boost: 2,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED_ALTEREGO,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_ENEMY_SCHEME,
                                    params: {
                                        enemyType: CHARACTER_VILLAIN,
                                        target: TARGET_MAIN_SCHEME,
                                    },
                                },
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            'effects.0.threatPlaced': '>0',
                                        },
                                        effect: placeEvasionCounterOnNebulaShip,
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
                                    type: EFFECT_ENEMY_ATTACK,
                                    params: {
                                        enemyType: CHARACTER_VILLAIN,
                                        target: TARGET_YOU,
                                    },
                                },
                                {
                                    type: EFFECT_DO_IF_TAKE_DAMAGE,
                                    params: {
                                        source: 'effects.0',
                                        target: TARGET_YOU,
                                        effect: placeEvasionCounterOnNebulaShip,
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

const nebulaEvasionShip = {
    type: CARD_TYPE_ENVIRONMENT,
    params: {
        name: EVASION_SHIP_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/16093.png`,
        unique: true,
        traits: [TRAIT_AERIAL, TRAIT_VEHICLE],
        abilities: [
            {
                type: ABILITY_FORCED_INTERRUPT,
                params: {
                    trigger: TRIGGER_VILLAIN_PHASE_START,
                    effect: {
                        type: EFFECT_PLACE_COUNTERS,
                        params: {
                            counters: 1,
                            target: TARGET_THIS,
                        },
                    },
                },
            },
            {
                type: ABILITY_FIRST_PLAYER_ACTION,
                params: {
                    name: '¡Disparad a los propulsores!',
                    arrow: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [
                                exhaustMilano,
                                spendUpToTwoResources,
                            ],
                        },
                    },
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            condition: {},
                            effect: {
                                type: EFFECT_REMOVE_COUNTER,
                                params: {
                                    paramsCalc: {
                                        target:
                                            'effect.ability.costs.paymentEffect.effects.1.paidResources',
                                        formula: CALC_COUNT,
                                    },
                                    target: TARGET_THIS,
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

export default {
    _id: SET,
    name: VILLAIN_NAME,
    folder: SET,
    config: {
        name: SET,
        villains: [nebulaOne, nebulaTwo],
        expertVillains: [nebulaTwo, nebulaThree],
        mainSchemes: [
            [escapeArtA, escapeArtB],
            [warpDriveA, warpDriveB],
        ],
        cards: [
            {count: 2, card: ambitionWithoutScruples},
            {count: 2, card: evasiveManeuvers},
            {count: 2, card: ironResolve},
            {count: 2, card: masteryWithWeapons},
            {count: 2, card: openGuard},
            {count: 2, card: killingIntent},
            {count: 2, card: flyingBarrel},
            {count: 2, card: readyForCombat},
            {count: 2, card: ruthless},
        ],
        setAsideCards: [{count: 1, card: nebulaEvasionShip}],
        sets: ['standard', POWER_STONE_SET, SHIP_COMMAND_SET],
        defaultSets: [SPACE_PIRATES_SET],
    },
};
