import {
    ABILITY_ACTION,
    ABILITY_ALTEREGO_ACTION,
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_ACTION,
    ABILITY_HERO_RESPONSE,
    ABILITY_INTERRUPT,
    ABILITY_OPTION,
    ABILITY_RESOURCE,
    ABILITY_RESPONSE,
    ABILITY_WHEN_REVEALED,
    CALC_DAMAGE,
    CALC_DIFFERENT_ASPECTS,
    CARD_TYPE_ALTEREGO,
    CARD_TYPE_ALLY,
    CARD_TYPE_EVENT,
    CARD_TYPE_HERO,
    CARD_TYPE_MINION,
    CARD_TYPE_OBLIGATION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_SUPPORT,
    CARD_TYPE_TREACHERY,
    CARD_TYPE_UPGRADE,
    CLASSIFICATION_AGGRESSION,
    CLASSIFICATION_BASIC,
    CLASSIFICATION_HERO,
    CLASSIFICATION_JUSTICE,
    CLASSIFICATION_LEADERSHIP,
    CLASSIFICATION_PROTECTION,
    EFFECT_CANCEL_ENCOUNTER,
    EFFECT_CHAINED,
    EFFECT_CANNOT_TARGET,
    EFFECT_CATEGORY_THREAT_REMOVAL,
    EFFECT_CHOOSE_ABILITY,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF,
    EFFECT_DRAW_CARD,
    EFFECT_ENGAGE,
    EFFECT_EXHAUST,
    EFFECT_FLIP,
    EFFECT_HEAL,
    EFFECT_LASTING,
    EFFECT_MAY,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_DEFENSE_VALUE,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_MOVE_TO_HAND,
    EFFECT_PLACE_COUNTERS,
    EFFECT_PLACE_THREAT,
    EFFECT_PUT_PLAY,
    EFFECT_READY,
    EFFECT_REMOVE_COUNTER,
    EFFECT_REMOVE_CARD,
    EFFECT_REMOVE_STATUS,
    EFFECT_REMOVE_THREAT,
    EFFECT_REVEAL_ENCOUNTER,
    EFFECT_SEARCH_CARD_REVEAL,
    EFFECT_SEARCH_CARDS,
    EFFECT_SELECT_DISCARD_CARD,
    EFFECT_SIMULTANEOUS,
    EFFECT_SPEND,
    EFFECT_STUN,
    KEYWORD_INCITE,
    KEYWORD_QUICK_STRIKE,
    KEYWORD_TOUGHNESS,
    LABEL_ATTACK,
    LABEL_THWART,
    PLACE_ASIDE_MATCH,
    PLACE_DISCARD_PILE,
    PLACE_ENCOUNTER_DECK_CARDS,
    PLACE_ENCOUNTER_DISCARD,
    PLACE_OUTSIDE_NEMESIS,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    TARGET_ALTEREGO,
    TARGET_ALTEREGO_SIDE,
    TARGET_ALLY,
    TARGET_CARD,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_HERO,
    TARGET_MAIN_SCHEME,
    TARGET_PARENT,
    TARGET_PHASE,
    TARGET_SCHEME,
    TARGET_SOURCE,
    TARGET_THIS,
    TARGET_TRIGGERED_CARD,
    TARGET_YOU,
    TARGET_YOUR_SUPERHERO,
    TIME_ROUND,
    TRAIT_ARTIFACT,
    TRAIT_ATTACK,
    TRAIT_CONDITION,
    TRAIT_ELITE,
    TRAIT_GUARDIAN,
    TRAIT_ITEM,
    TRAIT_LOCATION,
    TRAIT_MYSTIC,
    TRAIT_SPELL,
    TRAIT_SUPERPOWER,
    TRAIT_THWART,
    TRIGGER_ABILITY_RESOLVED,
    TRIGGER_ENEMY_ATTACKS,
    TRIGGER_INSTANT,
    TRIGGER_PLAYER_DECK_CYCLED,
    TRIGGER_THIS_ACTIVATES,
    TRIGGER_TREACHERY_REVEAL,
    TRIGGER_YOUR_DECK_EMPTY,
} from 'mc-shared';

const set = 'Adam Warlock';
const regenerationCycleName = 'Ciclo de regeneración';
const universalChurchName = 'Iglesia Universal de la Verdad';
const combatMagicName = 'Magia de combate';
const combatMagicDiscardedClassification =
    'effect.ability.arrow.cost.cards.0.card.classification';

const adamWarlockAlterEgo = {
    type: CARD_TYPE_ALTEREGO,
    params: {
        name: 'Adam Warlock',
        set,
        image: 'heroes/adam-warlock/21031b.png',
        traits: [TRAIT_MYSTIC],
        unique: true,
        classification: CLASSIFICATION_HERO,
        recovery: 3,
        handSize: 6,
        hitPoints: 11,
        abilities: [
            {
                type: ABILITY_ALTEREGO_ACTION,
                params: {
                    name: 'Avatar de la vida',
                    arrow: {
                        type: EFFECT_SELECT_DISCARD_CARD,
                        params: {
                            target: TARGET_YOU,
                            count: 1,
                        },
                    },
                    effect: {
                        type: EFFECT_REMOVE_STATUS,
                        params: {
                            target: TARGET_YOUR_SUPERHERO,
                        },
                    },
                },
            },
        ],
    },
};

const adamWarlockHero = {
    type: CARD_TYPE_HERO,
    params: {
        name: 'Adam Warlock',
        set,
        image: 'heroes/adam-warlock/21031a.png',
        traits: [TRAIT_GUARDIAN, TRAIT_MYSTIC],
        unique: true,
        classification: CLASSIFICATION_HERO,
        thwart: 1,
        attack: 1,
        defense: 2,
        handSize: 5,
        hitPoints: 11,
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    name: combatMagicName,
                    limit: {
                        count: 1,
                        target: TARGET_PHASE,
                    },
                    arrow: {
                        type: EFFECT_SELECT_DISCARD_CARD,
                        params: {
                            target: TARGET_YOU,
                            count: 1,
                        },
                    },
                    effect: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            [combatMagicDiscardedClassification]:
                                                CLASSIFICATION_AGGRESSION,
                                        },
                                        effect: {
                                            type: EFFECT_DEAL_DAMAGE,
                                            params: {
                                                target: TARGET_ENEMY,
                                                damage: 2,
                                            },
                                        },
                                    },
                                },
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            [combatMagicDiscardedClassification]:
                                                CLASSIFICATION_JUSTICE,
                                        },
                                        effect: {
                                            type: EFFECT_REMOVE_THREAT,
                                            params: {
                                                target: TARGET_SCHEME,
                                                threat: 2,
                                            },
                                        },
                                    },
                                },
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            [combatMagicDiscardedClassification]:
                                                CLASSIFICATION_PROTECTION,
                                        },
                                        effect: {
                                            type: EFFECT_HEAL,
                                            params: {
                                                target: TARGET_ALLY,
                                                damage: 1,
                                            },
                                        },
                                    },
                                },
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            [combatMagicDiscardedClassification]:
                                                CLASSIFICATION_LEADERSHIP,
                                        },
                                        effect: {
                                            type: EFFECT_LASTING,
                                            params: {
                                                target: TARGET_HERO,
                                                until: TIME_ROUND,
                                                triggerTarget: TARGET_YOUR_SUPERHERO,
                                                effect: {
                                                    type: EFFECT_SIMULTANEOUS,
                                                    params: {
                                                        target: TARGET_PARENT,
                                                        effects: [
                                                            {
                                                                type: EFFECT_MODIFY_THWART_VALUE,
                                                                params: {
                                                                    target: TARGET_PARENT,
                                                                    count: 1,
                                                                },
                                                            },
                                                            {
                                                                type: EFFECT_MODIFY_ATTACK_VALUE,
                                                                params: {
                                                                    target: TARGET_PARENT,
                                                                    count: 1,
                                                                },
                                                            },
                                                            {
                                                                type: EFFECT_MODIFY_DEFENSE_VALUE,
                                                                params: {
                                                                    target: TARGET_PARENT,
                                                                    count: 1,
                                                                },
                                                            },
                                                        ],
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
            },
        ],
    },
};

const pipTheTroll = {
    type: CARD_TYPE_ALLY,
    params: {
        name: 'Pip el Troll',
        set,
        image: 'heroes/adam-warlock/21032.png',
        traits: [TRAIT_MYSTIC],
        unique: true,
        cost: 2,
        resources: [RESOURCE_WILD],
        classification: CLASSIFICATION_HERO,
        hitPoints: 2,
        attack: 1,
        attackConsequential: 1,
        thwart: 1,
        thwartConsequential: 1,
        keywords: {
            [KEYWORD_TOUGHNESS]: true,
        },
        abilities: [
            {
                type: ABILITY_INTERRUPT,
                params: {
                    name: 'Pip el Troll',
                    trigger: TRIGGER_ENEMY_ATTACKS,
                    condition: {
                        'triggeredEffect.selectedTarget.isPlayer': true,
                    },
                    workInHand: true,
                    while: {
                        'ability.card.isInHand': true,
                    },
                    arrow: {
                        type: EFFECT_SPEND,
                        params: {
                            target: TARGET_YOU,
                            resources: [RESOURCE_ENERGY, RESOURCE_MENTAL],
                        },
                    },
                    effect: {
                        type: EFFECT_PUT_PLAY,
                        params: {
                            cardSource: 'ability.card',
                            controller: 'triggeredEffect.selectedTarget',
                        },
                    },
                },
            },
        ],
    },
};

const soulWorld = {
    type: CARD_TYPE_SUPPORT,
    params: {
        name: 'Mundo del alma',
        set,
        image: 'heroes/adam-warlock/21033.png',
        unique: true,
        traits: [TRAIT_LOCATION],
        cost: 1,
        resources: [RESOURCE_MENTAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_RESPONSE,
                params: {
                    trigger: TRIGGER_YOUR_DECK_EMPTY,
                    effect: {
                        type: EFFECT_PLACE_COUNTERS,
                        params: {
                            target: TARGET_THIS,
                            counters: 1,
                        },
                    },
                },
            },
            {
                type: ABILITY_ALTEREGO_ACTION,
                params: {
                    name: 'Mundo del alma',
                    arrow: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_EXHAUST,
                                    params: {
                                        target: TARGET_THIS,
                                    },
                                },
                                {
                                    type: EFFECT_REMOVE_COUNTER,
                                    params: {
                                        target: TARGET_THIS,
                                        count: 1,
                                    },
                                },
                            ],
                        },
                    },
                    effect: {
                        type: EFFECT_HEAL,
                        params: {
                            target: TARGET_YOUR_SUPERHERO,
                            paramsCalc: {
                                target: 'player.superhero',
                                formula: CALC_DAMAGE,
                            },
                        },
                    },
                },
            },
        ],
    },
};

const karmicStaff = {
    type: CARD_TYPE_UPGRADE,
    params: {
        name: 'Vara kármica',
        set,
        image: 'heroes/adam-warlock/21034.png',
        unique: true,
        traits: [TRAIT_ARTIFACT, TRAIT_ITEM],
        cost: 2,
        resources: [RESOURCE_ENERGY],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_RESOURCE,
                params: {
                    resource: RESOURCE_WILD,
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            target: TARGET_THIS,
                        },
                    },
                },
            },
        ],
    },
};

const warlockCloak = {
    type: CARD_TYPE_UPGRADE,
    params: {
        name: 'Capa de Warlock',
        set,
        image: 'heroes/adam-warlock/21035.png',
        unique: true,
        traits: [TRAIT_ITEM],
        cost: 2,
        resources: [RESOURCE_PHYSICAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_RESPONSE,
                params: {
                    trigger: TRIGGER_ABILITY_RESOLVED,
                    condition: {
                        'resolvedAbility.name': combatMagicName,
                    },
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            target: TARGET_THIS,
                        },
                    },
                    effect: {
                        type: EFFECT_READY,
                        params: {
                            target: TARGET_YOUR_SUPERHERO,
                        },
                    },
                },
            },
        ],
    },
};

const cosmicSafeguard = {
    type: CARD_TYPE_UPGRADE,
    params: {
        name: 'Salvaguardia cósmica',
        set,
        image: 'heroes/adam-warlock/21036.png',
        traits: [TRAIT_SPELL],
        cost: 1,
        resources: [RESOURCE_ENERGY],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_FORCED_INTERRUPT,
                params: {
                    name: 'Salvaguardia cósmica',
                    trigger: TRIGGER_TREACHERY_REVEAL,
                    triggerParams: {
                        revealedBy: 'card.owner.superhero.controller',
                    },
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_CANCEL_ENCOUNTER,
                                    params: {
                                        target: TARGET_EFFECT,
                                        type: CARD_TYPE_TREACHERY,
                                        full: false,
                                    },
                                },
                                {
                                    type: EFFECT_DISCARD_GAME,
                                    params: {
                                        target: TARGET_TRIGGERED_CARD,
                                    },
                                },
                            ],
                            thenEffect: {
                                type: EFFECT_DISCARD_GAME,
                                params: {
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

const mysticSenses = {
    type: CARD_TYPE_UPGRADE,
    params: {
        name: 'Sentidos místicos',
        set,
        image: 'heroes/adam-warlock/21037.png',
        traits: [TRAIT_CONDITION, TRAIT_SUPERPOWER],
        cost: 2,
        resources: [RESOURCE_MENTAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_RESPONSE,
                params: {
                    trigger: TRIGGER_ABILITY_RESOLVED,
                    condition: {
                        'resolvedAbility.name': combatMagicName,
                    },
                    effect: {
                        type: EFFECT_DRAW_CARD,
                        params: {
                            target: TARGET_YOU,
                            count: 1,
                        },
                    },
                },
            },
        ],
    },
};

const karmicBeam = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Rayo kármico',
        set,
        image: 'heroes/adam-warlock/21038.png',
        traits: [TRAIT_ATTACK, TRAIT_SUPERPOWER],
        cost: 2,
        resources: [RESOURCE_PHYSICAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    labels: [LABEL_ATTACK],
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            target: TARGET_ENEMY,
                            condition: {},
                            effect: {
                                type: EFFECT_CHAINED,
                                params: {
                                    target: TARGET_ENEMY,
                                    effects: [
                                        {
                                            type: EFFECT_DEAL_DAMAGE,
                                            params: {
                                                target: TARGET_PARENT,
                                                damage: 4,
                                            },
                                        },
                                        {
                                            type: EFFECT_DISCARD_FROM_DECK,
                                            params: {
                                                target: TARGET_YOU,
                                                count: 4,
                                                upTo: true,
                                            },
                                        },
                                        {
                                            type: EFFECT_DEAL_DAMAGE,
                                            params: {
                                                target: TARGET_PARENT,
                                                damage: 0,
                                                additionalDamageCalc: {
                                                    target: 'effects.1.cards',
                                                    formula: CALC_DIFFERENT_ASPECTS,
                                                },
                                            },
                                        },
                                    ],
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const cosmicAwareness = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Conciencia cósmica',
        set,
        image: 'heroes/adam-warlock/21039.png',
        traits: [TRAIT_THWART, TRAIT_SUPERPOWER],
        cost: 2,
        resources: [RESOURCE_MENTAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    labels: [LABEL_THWART],
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            target: TARGET_SCHEME,
                            condition: {},
                            effect: {
                                type: EFFECT_CHAINED,
                                params: {
                                    target: TARGET_SCHEME,
                                    effects: [
                                        {
                                            type: EFFECT_REMOVE_THREAT,
                                            params: {
                                                target: TARGET_PARENT,
                                                threat: 3,
                                            },
                                        },
                                        {
                                            type: EFFECT_DISCARD_FROM_DECK,
                                            params: {
                                                target: TARGET_YOU,
                                                count: 4,
                                                upTo: true,
                                            },
                                        },
                                        {
                                            type: EFFECT_REMOVE_THREAT,
                                            params: {
                                                target: TARGET_PARENT,
                                                threat: 0,
                                                additionalThreatCalc: {
                                                    target: 'effects.1.cards',
                                                    formula: CALC_DIFFERENT_ASPECTS,
                                                },
                                            },
                                        },
                                    ],
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const quantumMagic = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Magia cuántica',
        set,
        image: 'heroes/adam-warlock/21040.png',
        traits: [TRAIT_SPELL],
        cost: 1,
        resources: [RESOURCE_ENERGY],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_ACTION,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_SEARCH_CARDS,
                                    params: {
                                        locations: [PLACE_DISCARD_PILE],
                                        filter: {},
                                        title: 'Elige una carta de tu pila de descartes',
                                        count: 1,
                                        requireMatch: true,
                                        showCancel: false,
                                    },
                                },
                                {
                                    type: EFFECT_MOVE_TO_HAND,
                                    params: {
                                        target: TARGET_SOURCE,
                                        source: 'selectedCards',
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

const regenerationCycle = {
    type: CARD_TYPE_OBLIGATION,
    params: {
        name: regenerationCycleName,
        set,
        image: 'heroes/adam-warlock/21066.png',
        boost: 2,
        giveToOwner: true,
        triggerInstant: true,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    name: 'Adoptar la identidad de Alter ego',
                    trigger: TRIGGER_INSTANT,
                    effect: {
                        type: EFFECT_MAY,
                        params: {
                            effect: {
                                type: EFFECT_FLIP,
                                params: {
                                    target: TARGET_YOUR_SUPERHERO,
                                    formTarget: TARGET_ALTEREGO_SIDE,
                                },
                            },
                        },
                    },
                },
            },
            {
                type: ABILITY_CONSTANT,
                params: {
                    name: `Resolver ${regenerationCycleName}`,
                    trigger: TRIGGER_INSTANT,
                    effect: {
                        type: EFFECT_CHOOSE_ABILITY,
                        params: {
                            options: [
                                {
                                    type: ABILITY_OPTION,
                                    params: {
                                        name: `Agota tu Alter ego para retirar del juego ${regenerationCycleName}`,
                                        arrow: {
                                            type: EFFECT_EXHAUST,
                                            params: {
                                                target: TARGET_ALTEREGO,
                                            },
                                        },
                                        effect: {
                                            type: EFFECT_REMOVE_CARD,
                                            params: {
                                                target: TARGET_CARD,
                                            },
                                        },
                                    },
                                },
                                {
                                    type: ABILITY_OPTION,
                                    params: {
                                        name: 'Descarta las 5 primeras cartas de tu mazo y coloca Amenaza por cada aspecto distinto',
                                        effect: {
                                            type: EFFECT_CHAINED,
                                            params: {
                                                target: TARGET_YOU,
                                                effects: [
                                                    {
                                                        type: EFFECT_DISCARD_FROM_DECK,
                                                        params: {
                                                            target: TARGET_YOU,
                                                            count: 5,
                                                        },
                                                    },
                                                    {
                                                        type: EFFECT_PLACE_THREAT,
                                                        params: {
                                                            target: TARGET_MAIN_SCHEME,
                                                            threat: 0,
                                                            paramsCalc: {
                                                                target: 'effects.0.cards',
                                                                formula: CALC_DIFFERENT_ASPECTS,
                                                            },
                                                        },
                                                    },
                                                    {
                                                        type: EFFECT_DISCARD_GAME,
                                                        params: {
                                                            target: TARGET_CARD,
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

const elMagus = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'El Magus',
        set,
        image: 'heroes/adam-warlock/21067.png',
        traits: [TRAIT_ELITE, TRAIT_MYSTIC],
        unique: true,
        nemesis: true,
        attack: 2,
        scheme: 2,
        hitPoints: 5,
        keywords: {
            [KEYWORD_QUICK_STRIKE]: true,
            [KEYWORD_TOUGHNESS]: true,
        },
        boost: 2,
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_THIS_ACTIVATES,
                    effect: {
                        type: EFFECT_DISCARD_FROM_DECK,
                        params: {
                            target: TARGET_YOU,
                            count: 5,
                        },
                    },
                },
            },
        ],
    },
};

const universalChurch = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: universalChurchName,
        set,
        image: 'heroes/adam-warlock/21068.png',
        startingThreat: [2, true],
        icons: {acceleration: 1},
        boost: 0,
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_PLAYER_DECK_CYCLED,
                    globalScope: true,
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            target: TARGET_YOU,
                            effects: [
                                {
                                    type: EFFECT_EXHAUST,
                                    params: {
                                        target: TARGET_YOUR_SUPERHERO,
                                    },
                                },
                                {
                                    type: EFFECT_STUN,
                                    params: {
                                        target: TARGET_YOUR_SUPERHERO,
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
                    type: EFFECT_REVEAL_ENCOUNTER,
                    params: {
                        card: 'card',
                    },
                },
            },
        },
    },
};

const fanaticOfTruth = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Fanático de la Verdad',
        set,
        image: 'heroes/adam-warlock/21069.png',
        traits: [TRAIT_MYSTIC],
        attack: 2,
        scheme: 1,
        hitPoints: 4,
        boost: 0,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    globalScope: true,
                    validation: {
                        type: EFFECT_CANNOT_TARGET,
                        params: {
                            effectCategories: [EFFECT_CATEGORY_THREAT_REMOVAL],
                            targetCondition: {
                                name: universalChurchName,
                            },
                            effectCondition: {
                                sourceTarget: {
                                    operator: 'eq',
                                    path: 'targetCard',
                                },
                            },
                        },
                    },
                },
            },
        ],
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

const cosmicInquisition = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: 'Inquisición cósmica',
        set,
        image: 'heroes/adam-warlock/21070.png',
        keywords: {[KEYWORD_INCITE]: 2},
        boost: 2,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            condition: {
                                'match.sideSchemes.*.name': universalChurchName,
                            },
                            effect: {
                                type: EFFECT_DISCARD_FROM_DECK,
                                params: {
                                    target: TARGET_YOU,
                                    count: 10,
                                },
                            },
                            effectNot: {
                                type: EFFECT_SEARCH_CARD_REVEAL,
                                params: {
                                    condition: {
                                        name: universalChurchName,
                                    },
                                    places: [
                                        PLACE_ENCOUNTER_DECK_CARDS,
                                        PLACE_ENCOUNTER_DISCARD,
                                        PLACE_ASIDE_MATCH,
                                        PLACE_OUTSIDE_NEMESIS,
                                    ],
                                    revealAll: true,
                                    target: TARGET_YOU,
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
    _id: 'adam-warlock',
    order: 21,
    name: 'Adam Warlock',
    folder: 'adam-warlock',
    config: {
        deckBuildingRules: {
            aspectCount: 4,
            equalAspectCardCounts: true,
            maxCopiesPerTitle: 1,
        },
        sides: [adamWarlockAlterEgo, adamWarlockHero],
        cards: [
            {count: 1, card: pipTheTroll},
            {count: 1, card: soulWorld},
            {count: 1, card: karmicStaff},
            {count: 1, card: warlockCloak},
            {count: 2, card: cosmicSafeguard},
            {count: 2, card: mysticSenses},
            {count: 3, card: karmicBeam},
            {count: 2, card: cosmicAwareness},
            {count: 2, card: quantumMagic},
        ],
        precon: [
            {
                aspect: CLASSIFICATION_AGGRESSION,
                cardRefs: [
                    {id: 'aggression-gancho', count: 1},
                    {id: 'aggression-entrenamiento-de-combate', count: 1},
                    {id: 'aggression-marvel-boy', count: 1},
                    {id: 'aggression-el-intermediador', count: 1},
                    {id: 'aggression-ataque-magico', count: 1},
                    {id: 'aggression-audacia', count: 1},
                ],
            },
            {
                aspect: CLASSIFICATION_JUSTICE,
                cardRefs: [
                    {id: 'justice-for-justice', count: 1},
                    {id: 'justice-intuicion-heroica', count: 1},
                    {id: 'justice-quasar', count: 1},
                    {id: 'justice-tribunal-viviente', count: 1},
                    {id: 'justice-zona-de-silencio', count: 1},
                    {id: 'justice-determinacion', count: 1},
                ],
            },
            {
                aspect: CLASSIFICATION_LEADERSHIP,
                cardRefs: [
                    {id: 'leadership-hacer-la-llamada', count: 1},
                    {id: 'leadership-inspiracion', count: 1},
                    {id: 'leadership-mayor-victoria', count: 1},
                    {id: 'leadership-eternidad', count: 1},
                    {id: 'leadership-hechizo-de-convocacion', count: 1},
                    {id: 'leadership-innovacion', count: 1},
                ],
            },
            {
                aspect: CLASSIFICATION_PROTECTION,
                cardRefs: [
                    {id: 'protection-contragolpe', count: 1},
                    {id: 'protection-chaleco-blindado', count: 1},
                    {id: 'protection-charlie-27', count: 1},
                    {id: 'protection-el-jardinero', count: 1},
                    {id: 'protection-hechizo-de-escudo', count: 1},
                    {id: 'protection-preservacion', count: 1},
                ],
            },
            {
                classification: CLASSIFICATION_BASIC,
                cardRefs: [
                    {id: 'basic-martinex', count: 1},
                ],
            },
        ],
        obligation: {count: 1, card: regenerationCycle},
        nemesis: [
            {count: 1, card: elMagus},
            {count: 1, card: universalChurch},
            {count: 2, card: fanaticOfTruth},
            {count: 1, card: cosmicInquisition},
        ],
    },
};
