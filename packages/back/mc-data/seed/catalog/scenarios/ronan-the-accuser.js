import {
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FIRST_PLAYER_ACTION,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_HERO_ACTION,
    ABILITY_INTERRUPT,
    ABILITY_SETUP,
    ABILITY_WHEN_REVEALED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_ENVIRONMENT,
    CARD_TYPE_MAIN_SCHEME_A_CARD,
    CARD_TYPE_MAIN_SCHEME_B_CARD,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    CARD_TYPE_VILLAIN,
    DECK_POSITION_SHUFFLE,
    EFFECT_ADD_KEYWORD,
    EFFECT_ATTACH,
    EFFECT_CANCEL_ENCOUNTER,
    EFFECT_CATEGORY_THREAT_REMOVAL,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_CANNOT_TARGET,
    EFFECT_DEAL_BOOST,
    EFFECT_DEAL_ENCOUNTER,
    EFFECT_DO_IF,
    EFFECT_DELAYED,
    EFFECT_ENEMY_ATTACK,
    EFFECT_ENEMY_SCHEME,
    EFFECT_EXHAUST,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MOVE_TO_DECK,
    EFFECT_PLACE_THREAT,
    EFFECT_PUT_PLAY,
    EFFECT_REMOVE_COUNTER,
    EFFECT_REMOVE_THREAT,
    EFFECT_SEARCH_CARDS,
    EFFECT_SEARCH_CARD_REVEAL,
    EFFECT_SIMULTANEOUS,
    EFFECT_SPEND,
    EFFECT_STORE_BOOST,
    EFFECT_SURGE,
    EFFECT_TAKE_DAMAGE,
    EFFECT_TOUGH,
    KEYWORD_HINDER,
    KEYWORD_OVERKILL,
    KEYWORD_PIERCING,
    KEYWORD_RETALIATE,
    KEYWORD_STALWART,
    KEYWORD_SURGE,
    KEYWORD_TOUGHNESS,
    KEYWORD_USES,
    PLACE_ASIDE_MATCH,
    PLACE_ENCOUNTER_DECK_CARDS,
    PLACE_ENCOUNTER_DISCARD,
    RESOURCE_ANY,
    TARGET_ATTACHED,
    TARGET_ANY_PLAYER,
    TARGET_ALL_SUPPORTS,
    TARGET_EFFECT,
    TARGET_ENCOUNTER_DECK,
    TARGET_INITIAL_PLAYER_SUPERHERO,
    TARGET_MAIN_SCHEME,
    TARGET_SCENARIO,
    TARGET_SUPPORT_YOU_CONTROL,
    TARGET_THIS,
    TARGET_VILLAIN,
    TARGET_YOU,
    TRAIT_AERIAL,
    TRAIT_ACCUSER_CORPS,
    TRAIT_CONDITION,
    TRAIT_KREE,
    TRAIT_VEHICLE,
    TRAIT_WEAPON,
    TRIGGER_CHARACTER_GET_KEYWORD,
    TRIGGER_TREACHERY_REVEAL,
    TRIGGER_VILLAIN_ACTIVATES,
    TRIGGER_VILLAIN_ATTACKS_YOU,
} from 'mc-shared';

const SET = 'ronan-the-accuser';
const POWER_STONE_SET = 'power-stone';
const SHIP_COMMAND_SET = 'ship-command';
const KREE_MILITANTS_SET = 'kree-militants';
const RONAN_NAME = 'Ronan el Acusador';
const KREE_COMMAND_SHIP_NAME = 'Nave de mando kree';
const MILANO_NAME = 'Milano';
const POWER_GEM_NAME = 'Gema del Poder';
const UNIVERSAL_WEAPON_NAME = 'Arma universal';
const POWER_CUT_NAME = 'Corte de energía';
const TACTICAL_SUPERIORITY_NAME = 'Superioridad táctica';
const FANATICISM_NAME = 'Fanatismo';
const FLANKING_MANEUVER_NAME = 'Maniobra de pinza';
const OBSTINATE_FURY_NAME = 'Furia obstinada';
const KREE_PHYSIOLOGY_NAME = 'Fisiología kree';
const ACCUSATION_NAME = '¡Se os acusa!';

const POWER_GEM_ATTACHED_TO_RONAN = {
    'match.inPlayCards': {
        some: {
            name: POWER_GEM_NAME,
            'attachedTo.name': RONAN_NAME,
        },
    },
};

const setupRonan = {
    type: ABILITY_SETUP,
    params: {
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_SEARCH_CARDS,
                        params: {
                            filter: {
                                isEnvironment: true,
                                name: KREE_COMMAND_SHIP_NAME,
                            },
                            firstMatch: true,
                            locations: [PLACE_ENCOUNTER_DECK_CARDS],
                            requireMatch: true,
                        },
                    },
                    {
                        type: EFFECT_PUT_PLAY,
                        params: {
                            cardSource: 'selectedCards',
                            controller: 'match.scenario',
                            target: TARGET_SCENARIO,
                        },
                    },
                    {
                        type: EFFECT_SEARCH_CARDS,
                        params: {
                            filter: {
                                isAttachment: true,
                                name: UNIVERSAL_WEAPON_NAME,
                            },
                            firstMatch: true,
                            locations: [PLACE_ENCOUNTER_DECK_CARDS],
                            requireMatch: true,
                        },
                    },
                    {
                        type: EFFECT_PUT_PLAY,
                        params: {
                            cardSource: 'selectedCards',
                            controller: 'match.scenario',
                            target: TARGET_VILLAIN,
                        },
                    },
                    {
                        type: EFFECT_SEARCH_CARDS,
                        params: {
                            filter: {
                                isAttachment: true,
                                name: POWER_GEM_NAME,
                            },
                            firstMatch: true,
                            locations: [
                                PLACE_ENCOUNTER_DECK_CARDS,
                                PLACE_ASIDE_MATCH,
                            ],
                            requireMatch: true,
                        },
                    },
                    {
                        type: EFFECT_PUT_PLAY,
                        params: {
                            cardSource: 'selectedCards',
                            controller: 'match.scenario',
                            target: TARGET_INITIAL_PLAYER_SUPERHERO,
                        },
                    },
                ],
            },
        },
    },
};

const villainActivationBoost = {
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_VILLAIN_ACTIVATES,
        condition: {
            'effect.character.name': RONAN_NAME,
            'player.superhero.attached.*.name': POWER_GEM_NAME,
        },
        effect: {
            type: EFFECT_DEAL_BOOST,
            params: {count: 1},
        },
    },
};

const ronanStageOne = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: RONAN_NAME,
        set: SET,
        image: `scenarios/${SET}/16103.png`,
        traits: [TRAIT_ACCUSER_CORPS, TRAIT_KREE],
        unique: true,
        stage: 1,
        attack: 2,
        scheme: 2,
        hitPoints: [14, true],
        keywords: {[KEYWORD_TOUGHNESS]: true},
        abilities: [villainActivationBoost],
    },
};

const ronanStageTwo = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: RONAN_NAME,
        set: SET,
        image: `scenarios/${SET}/16104.png`,
        traits: [TRAIT_ACCUSER_CORPS, TRAIT_KREE],
        unique: true,
        stage: 2,
        attack: 3,
        scheme: 2,
        hitPoints: [18, true],
        keywords: {[KEYWORD_TOUGHNESS]: true},
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_SEARCH_CARD_REVEAL,
                        params: {
                            condition: {name: POWER_CUT_NAME},
                            places: [
                                PLACE_ENCOUNTER_DECK_CARDS,
                                PLACE_ENCOUNTER_DISCARD,
                            ],
                        },
                    },
                },
            },
            villainActivationBoost,
        ],
    },
};

const ronanStageThree = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: RONAN_NAME,
        set: SET,
        image: `scenarios/${SET}/16105.png`,
        traits: [TRAIT_ACCUSER_CORPS, TRAIT_KREE],
        unique: true,
        stage: 3,
        attack: 4,
        scheme: 3,
        hitPoints: [25, true],
        keywords: {
            [KEYWORD_RETALIATE]: 1,
            [KEYWORD_TOUGHNESS]: true,
        },
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_SEARCH_CARD_REVEAL,
                        params: {
                            condition: {
                                name: TACTICAL_SUPERIORITY_NAME,
                            },
                            places: [
                                PLACE_ENCOUNTER_DECK_CARDS,
                                PLACE_ENCOUNTER_DISCARD,
                            ],
                        },
                    },
                },
            },
            villainActivationBoost,
        ],
    },
};

const imminentInterceptionA = {
    type: CARD_TYPE_MAIN_SCHEME_A_CARD,
    params: {
        name: 'Intercepción inminente',
        set: SET,
        image: `scenarios/${SET}/16106a.png`,
        stage: 1,
        abilities: [setupRonan],
    },
};

const imminentInterceptionB = {
    type: CARD_TYPE_MAIN_SCHEME_B_CARD,
    params: {
        name: 'Intercepción inminente',
        set: SET,
        image: `scenarios/${SET}/16106b.png`,
        stage: 1,
        startingThreat: [2, true],
        acceleration: [2, true],
        value: [7, true],
        abilities: [
            {
                type: ABILITY_FIRST_PLAYER_ACTION,
                params: {
                    name: 'Agota la Milano para quitar 3 de Amenaza de este Plan',
                    requiresConfirmation: true,
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            condition: {
                                name: MILANO_NAME,
                                set: SHIP_COMMAND_SET,
                            },
                            target: TARGET_ALL_SUPPORTS,
                        },
                    },
                    effect: {
                        type: EFFECT_REMOVE_THREAT,
                        params: {
                            target: TARGET_THIS,
                            threat: 3,
                        },
                    },
                },
            },
        ],
    },
};

const illTakeWhatIsMineA = {
    type: CARD_TYPE_MAIN_SCHEME_A_CARD,
    params: {
        name: 'Tomaré lo que me pertenece',
        set: SET,
        image: `scenarios/${SET}/16107a.png`,
        stage: 2,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            condition: POWER_GEM_ATTACHED_TO_RONAN,
                            effect: {
                                type: EFFECT_STORE_BOOST,
                                params: {
                                    count: 1,
                                    target: TARGET_VILLAIN,
                                },
                            },
                            effectNot: {
                                type: EFFECT_ATTACH,
                                params: {
                                    cardCondition: {name: POWER_GEM_NAME},
                                    cardSource: 'match.inPlayCards',
                                    target: TARGET_VILLAIN,
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const illTakeWhatIsMineB = {
    type: CARD_TYPE_MAIN_SCHEME_B_CARD,
    params: {
        name: 'Tomaré lo que me pertenece',
        set: SET,
        image: `scenarios/${SET}/16107b.png`,
        stage: 2,
        startingThreat: [1, true],
        acceleration: [2, true],
        value: [10, true],
        final: true,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    validation: {
                        type: EFFECT_CANNOT_TARGET,
                        params: {
                            effectCategories: [EFFECT_CATEGORY_THREAT_REMOVAL],
                            effectCondition: POWER_GEM_ATTACHED_TO_RONAN,
                        },
                    },
                },
            },
        ],
    },
};

const kreeCommandShip = {
    type: CARD_TYPE_ENVIRONMENT,
    params: {
        name: KREE_COMMAND_SHIP_NAME,
        set: SET,
        image: `scenarios/${SET}/16108.png`,
        unique: true,
        traits: [TRAIT_AERIAL, TRAIT_VEHICLE],
        icons: {hazard: 1},
        boost: 0,
        abilities: [
            {
                type: ABILITY_INTERRUPT,
                params: {
                    name: 'Agota la Milano y gasta 1 recurso para cancelar los efectos «Cuando se muestre»',
                    trigger: TRIGGER_TREACHERY_REVEAL,
                    triggerParams: {
                        abilityPlayer: 'match.initialPlayer',
                    },
                    condition: {
                        fromEncounterDeck: true,
                    },
                    arrow: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_EXHAUST,
                                    params: {
                                        condition: {
                                            name: MILANO_NAME,
                                            set: SHIP_COMMAND_SET,
                                        },
                                        target: TARGET_ALL_SUPPORTS,
                                    },
                                },
                                {
                                    type: EFFECT_SPEND,
                                    params: {resources: [RESOURCE_ANY]},
                                },
                            ],
                        },
                    },
                    effect: {
                        type: EFFECT_CANCEL_ENCOUNTER,
                        params: {
                            full: false,
                            target: TARGET_EFFECT,
                            type: CARD_TYPE_TREACHERY,
                        },
                    },
                },
            },
        ],
    },
};

const universalWeapon = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: UNIVERSAL_WEAPON_NAME,
        set: SET,
        image: `scenarios/${SET}/16109.png`,
        traits: [TRAIT_WEAPON],
        attack: 1,
        scheme: 1,
        attach: {
            target: TARGET_VILLAIN,
            condition: {name: RONAN_NAME},
        },
        boost: 0,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CHARACTER_GET_KEYWORD,
                    triggerParams: {
                        keyword: KEYWORD_STALWART,
                        target: TARGET_ATTACHED,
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
                type: ABILITY_HERO_ACTION,
                params: {
                    name: 'Sufre 2 de Daño y coge 1 carta de Encuentro boca abajo para devolver el Arma universal',
                    requiresConfirmation: true,
                    arrow: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_TAKE_DAMAGE,
                                    params: {
                                        damage: 2,
                                        target: TARGET_YOU,
                                    },
                                },
                                {
                                    type: EFFECT_DEAL_ENCOUNTER,
                                    params: {
                                        count: 1,
                                        target: TARGET_YOU,
                                    },
                                },
                            ],
                        },
                    },
                    effect: {
                        type: EFFECT_MOVE_TO_DECK,
                        params: {
                            position: DECK_POSITION_SHUFFLE,
                            target: TARGET_ENCOUNTER_DECK,
                        },
                    },
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_PUT_PLAY,
                    params: {
                        cardSource: 'card',
                        controller: 'match.scenario',
                        target: TARGET_VILLAIN,
                    },
                },
            },
        },
    },
};

const fanaticism = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: FANATICISM_NAME,
        set: SET,
        image: `scenarios/${SET}/16110.png`,
        traits: [TRAIT_CONDITION],
        attach: {
            target: TARGET_VILLAIN,
            condition: {name: RONAN_NAME},
        },
        attack: 1,
        keywords: {
            [KEYWORD_SURGE]: true,
            [KEYWORD_USES]: {fixed: 1, perPlayer: 1},
        },
        boost: 2,
        abilities: [
            {
                type: ABILITY_FORCED_INTERRUPT,
                params: {
                    trigger: TRIGGER_VILLAIN_ATTACKS_YOU,
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            target: TARGET_EFFECT,
                            effects: [
                                {
                                    type: EFFECT_MODIFY_ATTACK,
                                    params: {
                                        target: TARGET_EFFECT,
                                        modify: {
                                            keywords: {
                                                [KEYWORD_OVERKILL]: true,
                                                [KEYWORD_PIERCING]: true,
                                            },
                                        },
                                    },
                                },
                                {
                                    type: EFFECT_DELAYED,
                                    params: {
                                        target: TARGET_EFFECT,
                                        effect: {
                                            type: EFFECT_REMOVE_COUNTER,
                                            params: {
                                                target: TARGET_THIS,
                                                count: 1,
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

const powerCut = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: POWER_CUT_NAME,
        set: SET,
        image: `scenarios/${SET}/16111.png`,
        startingThreat: 3,
        icons: {crisis: true},
        boost: 0,
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_CHOOSE,
                    params: {
                        options: [
                            {
                                type: EFFECT_EXHAUST,
                                params: {
                                    target: TARGET_ALL_SUPPORTS,
                                    condition: {
                                        name: MILANO_NAME,
                                        set: SHIP_COMMAND_SET,
                                    },
                                    title: 'Agota la Milano',
                                },
                            },
                            {
                                type: EFFECT_PLACE_THREAT,
                                params: {
                                    target: TARGET_MAIN_SCHEME,
                                    threat: 2,
                                    title: 'Coloca 2 de Amenaza sobre el Plan principal',
                                },
                            },
                        ],
                    },
                },
            },
        },
    },
};

const flankingManeuver = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: FLANKING_MANEUVER_NAME,
        set: SET,
        image: `scenarios/${SET}/16112.png`,
        startingThreat: 3,
        keywords: {[KEYWORD_HINDER]: [2, true]},
        icons: {acceleration: 2},
        boost: 3,
        abilities: [
            {
                type: ABILITY_FIRST_PLAYER_ACTION,
                params: {
                    name: 'Agota la Milano para quitar 3 de Amenaza de este Plan',
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            target: TARGET_SUPPORT_YOU_CONTROL,
                            condition: {set: SHIP_COMMAND_SET},
                        },
                    },
                    effect: {
                        type: EFFECT_REMOVE_THREAT,
                        params: {
                            threat: 3,
                            target: TARGET_THIS,
                        },
                    },
                },
            },
        ],
    },
};

const tacticalSuperiority = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: TACTICAL_SUPERIORITY_NAME,
        set: SET,
        image: `scenarios/${SET}/16113.png`,
        startingThreat: 2,
        boost: 2,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    validation: {
                        type: EFFECT_CANNOT_TARGET,
                        params: {
                            effectTypes: [EFFECT_ATTACH],
                            targetCondition: {isCharacter: true},
                            effectCondition: {
                                ...POWER_GEM_ATTACHED_TO_RONAN,
                                not: {'targetCard.name': RONAN_NAME},
                            },
                        },
                    },
                },
            },
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            condition: POWER_GEM_ATTACHED_TO_RONAN,
                            effect: {
                                type: EFFECT_PLACE_THREAT,
                                params: {
                                    target: TARGET_THIS,
                                    threat: 1,
                                },
                            },
                            effectNot: {
                                type: EFFECT_ATTACH,
                                params: {
                                    cardCondition: {name: POWER_GEM_NAME},
                                    cardSource: 'match.inPlayCards',
                                    target: TARGET_VILLAIN,
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const obstinateFury = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: OBSTINATE_FURY_NAME,
        set: SET,
        image: `scenarios/${SET}/16114.png`,
        boost: 0,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_ENEMY_ATTACK,
                                    params: {
                                        condition: {
                                            'superhero.attached.*.name':
                                                POWER_GEM_NAME,
                                        },
                                        enemyCondition: {name: RONAN_NAME},
                                        enemyType: TARGET_VILLAIN,
                                        target: TARGET_ANY_PLAYER,
                                    },
                                },
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            'effects.0.resolved': false,
                                        },
                                        effect: {
                                            type: EFFECT_SURGE,
                                            params: {},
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
                    type: EFFECT_ATTACH,
                    params: {
                        cardCondition: {name: POWER_GEM_NAME},
                        cardSource: 'match.inPlayCards',
                        condition: {name: RONAN_NAME},
                        target: TARGET_VILLAIN,
                    },
                },
            },
        },
    },
};

const kreePhysiology = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: KREE_PHYSIOLOGY_NAME,
        set: SET,
        image: `scenarios/${SET}/16115.png`,
        keywords: {[KEYWORD_SURGE]: true},
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_DO_IF,
                        params: {
                            condition: {
                                'match.inPlayCards': {
                                    some: {
                                        name: RONAN_NAME,
                                        isTough: true,
                                    },
                                },
                            },
                            effect: {
                                type: EFFECT_TAKE_DAMAGE,
                                params: {
                                    damage: 1,
                                    target: TARGET_YOU,
                                },
                            },
                            effectNot: {
                                type: EFFECT_TOUGH,
                                params: {
                                    condition: {name: RONAN_NAME},
                                    target: TARGET_VILLAIN,
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const accusation = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: ACCUSATION_NAME,
        set: SET,
        image: `scenarios/${SET}/16116.png`,
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED_ALTEREGO,
                params: {
                    effect: {
                        type: EFFECT_ENEMY_SCHEME,
                        params: {
                            enemyCondition: {name: RONAN_NAME},
                            enemyType: TARGET_VILLAIN,
                            schemeModifier: 1,
                            target: TARGET_MAIN_SCHEME,
                        },
                    },
                },
            },
            {
                type: ABILITY_WHEN_REVEALED_HERO,
                params: {
                    effect: {
                        type: EFFECT_ENEMY_ATTACK,
                        params: {
                            attackModifier: 1,
                            enemyCondition: {name: RONAN_NAME},
                            enemyType: TARGET_VILLAIN,
                            target: TARGET_YOU,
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
                    params: {count: 1},
                },
            },
        },
    },
};

export default {
    _id: SET,
    name: 'Ronan el Acusador',
    folder: SET,
    config: {
        name: SET,
        villains: [ronanStageOne, ronanStageTwo],
        expertVillains: [ronanStageTwo, ronanStageThree],
        mainSchemes: [
            [imminentInterceptionA, imminentInterceptionB],
            [illTakeWhatIsMineA, illTakeWhatIsMineB],
        ],
        sets: ['standard', POWER_STONE_SET, SHIP_COMMAND_SET],
        defaultSets: [KREE_MILITANTS_SET],
        setupKeywordExclusions: [{name: POWER_GEM_NAME, set: POWER_STONE_SET}],
        cards: [
            {count: 1, card: kreeCommandShip},
            {count: 1, card: universalWeapon},
            {count: 2, card: fanaticism},
            {count: 1, card: powerCut},
            {count: 2, card: flankingManeuver},
            {count: 1, card: tacticalSuperiority},
            {count: 2, card: obstinateFury},
            {count: 2, card: kreePhysiology},
            {count: 3, card: accusation},
        ],
    },
};
