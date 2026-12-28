import {
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_ACTION,
    ABILITY_SETUP,
    ABILITY_WHEN_DEFEATED,
    ABILITY_WHEN_REVEALED,
    CALC_ATTACK,
    CALC_ALL,
    CALC_DAMAGE,
    CALC_SCHEME,
    CALC_THREAT,
    CARD_TYPE_ALLY,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_ENVIRONMENT,
    CARD_TYPE_MAIN_SCHEME_A_CARD,
    CARD_TYPE_MAIN_SCHEME_B_CARD,
    CARD_TYPE_MINION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    CARD_TYPE_VILLAIN,
    EFFECT_ACTIVATE,
    EFFECT_ADD_KEYWORD,
    EFFECT_ATTACH,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_COUNT_BOOST_ICONS,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DEAL_ENCOUNTER,
    EFFECT_DELAYED,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DISCARD_GAME,
    EFFECT_DRAW_CARD,
    EFFECT_DO_IF,
    EFFECT_ENGAGE,
    EFFECT_FLIP,
    EFFECT_FOR_EACH,
    EFFECT_HEAL,
    EFFECT_LOSE_GAME,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MODIFY_ACTIVATION,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_PLACE_DAMAGE,
    EFFECT_PUT_PLAY,
    EFFECT_REMOVE_DAMAGE,
    EFFECT_REMOVE_THREAT,
    EFFECT_REPLACE_EFFECT,
    EFFECT_REVEAL_ENCOUNTER,
    EFFECT_SEARCH_CARDS,
    EFFECT_SIMULTANEOUS,
    EFFECT_SPEND,
    EFFECT_START_SCENARIO_TRACK,
    EFFECT_TAKE_DAMAGE,
    EFFECT_TOUGH,
    KEYWORD_HINDER,
    KEYWORD_OVERKILL,
    KEYWORD_PERMANENT,
    KEYWORD_PIERCING,
    KEYWORD_RANGED,
    KEYWORD_RETALIATE,
    MATCH_END_REASON_SCENARIO_FAILED,
    PLACE_ENCOUNTER_DECK_CARDS,
    PLACE_SCENARIO_ZONE,
    PHASE_PLAYERS,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_ACTIVATION,
    TARGET_ALL_ENEMIES,
    TARGET_ALL_PLAYERS,
    TARGET_ATTACHED,
    TARGET_BY_TITLE,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_ENCOUNTER_DECK,
    TARGET_SCHEME,
    TARGET_SCENARIO,
    TARGET_SOURCE,
    TARGET_THIS,
    TARGET_VILLAIN,
    TARGET_YOUR_SUPERHERO,
    TARGET_YOU,
    TRAIT_BLACK_ORDER,
    TRAIT_DAMAGED,
    TRAIT_FORTRESS,
    TRAIT_TACTIC,
    TRAIT_WEAPON,
    TRIGGER_ATTACHED_ACTIVATES,
    TRIGGER_ATTACHED_WOULD_ATTACK,
    TRIGGER_MAIN_SCHEME_WOULD_COMPLETE,
    TRIGGER_CHARACTER_DEFEATED,
    TRIGGER_CHARACTER_GET_RETALIATE,
    TRIGGER_ENGAGE_PLAYER,
    TRIGGER_PHASE_ENDS,
    TRIGGER_PLACE_DAMAGE,
    TRIGGER_THIS_ACTIVATES,
    TRIGGER_THIS_ATTACK,
    TRIGGER_VILLAIN_ATTACKS,
} from 'mc-shared';

const SET = 'tower-defense';
const IMAGE_FOLDER = `scenarios/${SET}`;
const PROXIMA_NAME = 'Medianoche Próxima';
const CORVUS_NAME = 'Corvus Glaive';
const TOWER_NAME = 'Torre de los Vengadores';
const TENACIOUS_DEFENSE_NAME = 'Defensa tenaz';
const MIDNIGHT_LANCE_NAME = 'Lanza de Medianoche';
const CORVUS_GLAIVE_NAME = 'Guja de Corvus';
const DIRECT_ASSAULT_NAME = 'Asalto directo';
const MIDNIGHT_POWER_NAME = 'El poder de Medianoche';
const CORVUS_CUNNING_NAME = 'La astucia de Corvus';
const BLOOD_TIES_NAME = 'Lazos de sangre';
const FIRE_RAIN_NAME = 'Lluvia de fuego';
const CITY_ATTACKS_NAME = 'Atacan la ciudad';
const SIEGE_TROOP_NAME = 'Tropa de asedio de la Orden Negra';
const UNDER_SIEGE_NAME = 'Bajo asedio';
const THANOS_ARMIES_NAME = 'Los ejércitos de Thanos';

const towerDamageTarget = () => ({
    target: TARGET_BY_TITLE,
    title: TOWER_NAME,
    locations: [PLACE_SCENARIO_ZONE],
});

const proximaAttackInterrupt = () => ({
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_THIS_ATTACK,
        effect: {
            type: EFFECT_CHOOSE,
            params: {
                options: [
                    {
                        type: EFFECT_CHAINED,
                        params: {
                            title: 'Hace 1 de Daño a la Torre de los Vengadores.',
                            effects: [
                                {
                                    type: EFFECT_PLACE_DAMAGE,
                                    params: {
                                        ...towerDamageTarget(),
                                        damage: 1,
                                    },
                                },
                            ],
                        },
                    },
                    {
                        type: EFFECT_MODIFY_ATTACK_VALUE,
                        params: {
                            target: TARGET_EFFECT,
                            count: 2,
                            title: 'Medianoche Próxima recibe +2 ATQ para este ataque.',
                        },
                    },
                ],
            },
        },
    },
});

const corvusUndefendedAttackResponse = () => ({
    type: ABILITY_FORCED_RESPONSE,
    params: {
        trigger: TRIGGER_THIS_ACTIVATES,
        condition: {
            'effect.isAttack': true,
            'effect.isDefended': false,
        },
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_DISCARD_FROM_DECK,
                        params: {
                            target: TARGET_ENCOUNTER_DECK,
                            count: 1,
                        },
                    },
                    {
                        type: EFFECT_COUNT_BOOST_ICONS,
                        params: {
                            card: 'effects.0.cards.0',
                            showDialog: false,
                        },
                    },
                    {
                        type: EFFECT_PLACE_DAMAGE,
                        params: {
                            ...towerDamageTarget(),
                            paramsCalc: {
                                target: 'effects.1.value',
                                formula: CALC_ALL,
                            },
                        },
                    },
                ],
            },
        },
    },
});

const tenaciousDefensePhaseResponse = {
    type: ABILITY_FORCED_RESPONSE,
    params: {
        trigger: TRIGGER_PHASE_ENDS,
        condition: {'match.phase': PHASE_PLAYERS},
        effect: {
            type: EFFECT_ATTACH,
            params: {
                target: TARGET_SCHEME,
                condition: {
                    isMainScheme: true,
                    exclude: 'ability.card.attachedTo.parent.currentSide',
                },
            },
        },
    },
};

const setupSecondTrack = {
    type: ABILITY_SETUP,
    params: {
        effect: {
            type: EFFECT_START_SCENARIO_TRACK,
            params: {
                villainName: CORVUS_NAME,
                normalVillainStage: 1,
                expertVillainStage: 2,
                mainSchemeStage: 2,
            },
        },
    },
};

const putTowerIntoPlay = {
    type: EFFECT_PUT_PLAY,
    params: {
        cardSource: 'match.scenario.apart',
        cardCondition: {name: TOWER_NAME},
        controller: 'match.scenario',
        target: TARGET_SCENARIO,
    },
};

const placeTowerStartingDamage = damage => ({
    type: EFFECT_PLACE_DAMAGE,
    params: {
        ...towerDamageTarget(),
        damage,
    },
});

const towerStartingDamage = {
    type: EFFECT_DO_IF,
    params: {
        condition: {'match.expert': true},
        effect: placeTowerStartingDamage(2),
        effectNot: placeTowerStartingDamage(1),
    },
};

const putTenaciousDefenseIntoPlay = {
    type: EFFECT_PUT_PLAY,
    params: {
        cardSource: 'match.scenario.apart',
        cardCondition: {name: TENACIOUS_DEFENSE_NAME},
        controller: 'match.scenario',
        target: TARGET_SCHEME,
        condition: {
            isMainScheme: true,
            stage: 2,
        },
    },
};

const findAndEngageSiegeTroop = {
    type: EFFECT_CHAINED,
    params: {
        effects: [
            {
                type: EFFECT_SEARCH_CARDS,
                params: {
                    filter: {name: SIEGE_TROOP_NAME},
                    firstMatch: true,
                    locations: [PLACE_ENCOUNTER_DECK_CARDS],
                    requireMatch: true,
                },
            },
            {
                type: EFFECT_ENGAGE,
                params: {
                    cardSource: 'selectedCards',
                    target: TARGET_YOU,
                },
            },
        ],
    },
};

const setupSecondTrackCards = {
    type: ABILITY_SETUP,
    params: {
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    putTowerIntoPlay,
                    towerStartingDamage,
                    putTenaciousDefenseIntoPlay,
                    {
                        type: EFFECT_FOR_EACH,
                        params: {
                            target: TARGET_ALL_PLAYERS,
                            effect: findAndEngageSiegeTroop,
                        },
                    },
                ],
            },
        },
    },
};

const replaceMainSchemeCompletion = thenEffect => ({
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        trigger: TRIGGER_MAIN_SCHEME_WOULD_COMPLETE,
        effect: {
            type: EFFECT_REPLACE_EFFECT,
            params: {
                target: TARGET_EFFECT,
                replacement: {
                    type: EFFECT_REMOVE_THREAT,
                    params: {
                        target: TARGET_SOURCE,
                        source: 'triggeredEffect.selectedTarget.currentSide',
                        paramsCalc: {
                            target: 'triggeredEffect.selectedTarget.currentSide',
                            formula: CALC_THREAT,
                        },
                        thenEffect,
                    },
                },
            },
        },
    },
});

const fortressDamageResponse = {
    type: ABILITY_FORCED_RESPONSE,
    params: {
        trigger: TRIGGER_PLACE_DAMAGE,
        condition: {
            'triggeredEffect.selectedTarget': {
                operator: 'eq',
                path: 'triggerAbility.card.parent',
            },
            'triggeredEffect.selectedTarget.damage': {
                operator: 'gte',
                path: 'match.numPlayers',
                multiply: 9,
            },
        },
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_REMOVE_DAMAGE,
                        params: {
                            target: TARGET_THIS,
                            paramsCalc: {
                                target: 'triggeredEffect.selectedTarget',
                                formula: CALC_DAMAGE,
                            },
                        },
                    },
                    {
                        type: EFFECT_FLIP,
                        params: {
                            target: TARGET_SOURCE,
                            source: 'triggerAbility.card.parent',
                            sideIndex: 1,
                        },
                    },
                    {
                        type: EFFECT_REVEAL_ENCOUNTER,
                        params: {
                            card: 'triggeredEffect.selectedTarget',
                        },
                    },
                ],
            },
        },
    },
};

const damagedTowerWhenRevealed = {
    type: ABILITY_WHEN_REVEALED,
    params: {
        effect: {
            type: EFFECT_DISCARD_GAME,
            params: {
                target: TARGET_BY_TITLE,
                title: TOWER_NAME,
                locations: [PLACE_SCENARIO_ZONE],
                condition: {
                    exclude: 'triggeredEffect.selectedTarget',
                },
            },
        },
    },
};

const damagedTowerLossResponse = {
    type: ABILITY_FORCED_RESPONSE,
    params: {
        trigger: TRIGGER_PLACE_DAMAGE,
        condition: {
            'triggeredEffect.selectedTarget': {
                operator: 'eq',
                path: 'triggerAbility.card.parent',
            },
            'triggeredEffect.selectedTarget.damage': {
                operator: 'gte',
                path: 'match.numPlayers',
                multiply: 9,
            },
        },
        effect: {
            type: EFFECT_LOSE_GAME,
            params: {
                reason: MATCH_END_REASON_SCENARIO_FAILED,
            },
        },
    },
};

const proximaI = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: PROXIMA_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21092.png`,
        unique: true,
        traits: [TRAIT_BLACK_ORDER],
        stage: 1,
        attack: 2,
        scheme: 1,
        hitPoints: [9, true],
        abilities: [
            proximaAttackInterrupt(),
        ],
    },
};

const proximaII = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: PROXIMA_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21093.png`,
        unique: true,
        traits: [TRAIT_BLACK_ORDER],
        stage: 2,
        attack: 3,
        scheme: 1,
        hitPoints: [12, true],
        abilities: [
            proximaAttackInterrupt(),
        ],
    },
};

const proximaIII = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: PROXIMA_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21094.png`,
        unique: true,
        traits: [TRAIT_BLACK_ORDER],
        stage: 3,
        attack: 3,
        scheme: 2,
        hitPoints: [15, true],
        abilities: [
            proximaAttackInterrupt(),
        ],
    },
};

const corvusI = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: CORVUS_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21095.png`,
        unique: true,
        traits: [TRAIT_BLACK_ORDER],
        stage: 1,
        attack: 1,
        scheme: 2,
        hitPoints: [8, true],
        abilities: [
            corvusUndefendedAttackResponse(),
        ],
    },
};

const corvusII = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: CORVUS_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21096.png`,
        unique: true,
        traits: [TRAIT_BLACK_ORDER],
        stage: 2,
        attack: 2,
        scheme: 2,
        hitPoints: 11,
        abilities: [
            corvusUndefendedAttackResponse(),
        ],
    },
};

const corvusIII = {
    type: CARD_TYPE_VILLAIN,
    params: {
        name: CORVUS_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21097.png`,
        unique: true,
        traits: [TRAIT_BLACK_ORDER],
        stage: 3,
        attack: 2,
        scheme: 3,
        hitPoints: [14, true],
        abilities: [
            corvusUndefendedAttackResponse(),
        ],
    },
};

const underSiegeA = {
    type: CARD_TYPE_MAIN_SCHEME_A_CARD,
    params: {
        name: UNDER_SIEGE_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21098a.png`,
        stage: 1,
        abilities: [setupSecondTrack],
    },
};

const underSiegeB = {
    type: CARD_TYPE_MAIN_SCHEME_B_CARD,
    params: {
        name: UNDER_SIEGE_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21098b.webp`,
        stage: 1,
        startingThreat: [1, true],
        acceleration: [1, true],
        value: [6, true],
        final: false,
        abilities: [
            replaceMainSchemeCompletion({
                type: EFFECT_PLACE_DAMAGE,
                params: {
                    ...towerDamageTarget(),
                    damage: [6, true],
                },
            }),
        ],
    },
};

const thanosArmiesA = {
    type: CARD_TYPE_MAIN_SCHEME_A_CARD,
    params: {
        name: THANOS_ARMIES_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21099a.png`,
        stage: 2,
        abilities: [setupSecondTrackCards],
    },
};

const thanosArmiesB = {
    type: CARD_TYPE_MAIN_SCHEME_B_CARD,
    params: {
        name: THANOS_ARMIES_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21099b.webp`,
        stage: 2,
        startingThreat: [1, true],
        acceleration: [1, true],
        value: [6, true],
        final: false,
        abilities: [
            replaceMainSchemeCompletion({
                type: EFFECT_DEAL_ENCOUNTER,
                params: {
                    target: TARGET_ALL_PLAYERS,
                    count: 1,
                },
            }),
        ],
    },
};

const avengersTower = {
    type: CARD_TYPE_ENVIRONMENT,
    params: {
        sameCard: true,
        sides: [
            {
                type: CARD_TYPE_ENVIRONMENT,
                params: {
                    name: TOWER_NAME,
                    set: SET,
                    image: `${IMAGE_FOLDER}/21100a.webp`,
                    unique: true,
                    uniqueRuleExempt: true,
                    traits: [TRAIT_FORTRESS],
                    boost: 0,
                    abilities: [fortressDamageResponse],
                },
            },
            {
                type: CARD_TYPE_ENVIRONMENT,
                params: {
                    name: TOWER_NAME,
                    set: SET,
                    image: `${IMAGE_FOLDER}/21100b.webp`,
                    unique: true,
                    uniqueRuleExempt: true,
                    traits: [TRAIT_DAMAGED],
                    boost: 0,
                    abilities: [
                        damagedTowerWhenRevealed,
                        damagedTowerLossResponse,
                    ],
                },
            },
        ],
    },
};

const tenaciousDefense = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: TENACIOUS_DEFENSE_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21101.png`,
        attach: {
            target: TARGET_SCHEME,
            condition: {isMainScheme: true},
        },
        keywords: {[KEYWORD_PERMANENT]: true},
        boost: 0,
        activeVillainForAttachedScheme: true,
        abilities: [tenaciousDefensePhaseResponse],
    },
};

const siegeTroop = {
    type: CARD_TYPE_MINION,
    params: {
        name: SIEGE_TROOP_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21102.png`,
        traits: [TRAIT_BLACK_ORDER],
        attack: 2,
        scheme: 1,
        hitPoints: 3,
        boost: 1,
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_ENGAGE_PLAYER,
                    triggerParams: {
                        referentialName: SIEGE_TROOP_NAME,
                    },
                    effect: {
                        type: EFFECT_CHOOSE,
                        params: {
                            options: [
                                {
                                    type: EFFECT_CHAINED,
                                    params: {
                                        title: 'Inflige 1 de Daño a la Torre de los Vengadores.',
                                        effects: [
                                            {
                                                type: EFFECT_PLACE_DAMAGE,
                                                params: {
                                                    ...towerDamageTarget(),
                                                    damage: 1,
                                                },
                                            },
                                        ],
                                    },
                                },
                                {
                                    type: EFFECT_DEAL_DAMAGE,
                                    params: {
                                        target: TARGET_YOUR_SUPERHERO,
                                        damage: 2,
                                        title: 'Inflige 2 de Daño a tu Superhéroe.',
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

const midnightLance = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: MIDNIGHT_LANCE_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21103.png`,
        unique: true,
        traits: [TRAIT_WEAPON],
        attack: 1,
        attach: {
            target: TARGET_BY_TITLE,
            title: PROXIMA_NAME,
            locations: [PLACE_SCENARIO_ZONE],
        },
        boost: 3,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_VILLAIN_ATTACKS,
                    condition: {'effect.character.name': PROXIMA_NAME},
                    effect: {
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
                },
            },
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    name: 'Sufre 1 de Daño y gasta recursos [e][m] para descartar esta carta',
                    arrow: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_TAKE_DAMAGE,
                                    params: {
                                        target: TARGET_YOU,
                                        damage: 1,
                                    },
                                },
                                {
                                    type: EFFECT_SPEND,
                                    params: {
                                        resources: [
                                            RESOURCE_ENERGY,
                                            RESOURCE_MENTAL,
                                        ],
                                    },
                                },
                            ],
                        },
                    },
                    effect: {
                        type: EFFECT_DISCARD_GAME,
                        params: {target: TARGET_THIS},
                    },
                },
            },
        ],
    },
};

const corvusGlaive = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: CORVUS_GLAIVE_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21104.png`,
        unique: true,
        traits: [TRAIT_WEAPON],
        attack: 1,
        attach: {
            target: TARGET_BY_TITLE,
            title: CORVUS_NAME,
            locations: [PLACE_SCENARIO_ZONE],
        },
        boost: 3,
        abilities: [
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
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    name: 'Sufre 1 de Daño y gasta recursos [e][p] para descartar esta carta',
                    arrow: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_TAKE_DAMAGE,
                                    params: {
                                        target: TARGET_YOU,
                                        damage: 1,
                                    },
                                },
                                {
                                    type: EFFECT_SPEND,
                                    params: {
                                        resources: [
                                            RESOURCE_ENERGY,
                                            RESOURCE_PHYSICAL,
                                        ],
                                    },
                                },
                            ],
                        },
                    },
                    effect: {
                        type: EFFECT_DISCARD_GAME,
                        params: {target: TARGET_THIS},
                    },
                },
            },
        ],
    },
};

const directAssault = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: DIRECT_ASSAULT_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21105.png`,
        traits: [TRAIT_TACTIC],
        attack: 2,
        attach: {
            target: TARGET_ENEMY,
            condition: {
                isVillain: true,
                not: {
                    id: {
                        operator: 'eq',
                        path: 'match.scenario.villain.id',
                    },
                },
            },
        },
        boost: 2,
        abilities: [
            {
                type: ABILITY_FORCED_INTERRUPT,
                params: {
                    trigger: TRIGGER_ATTACHED_WOULD_ATTACK,
                    effect: {
                        type: EFFECT_MODIFY_ATTACK,
                        params: {
                            target: TARGET_EFFECT,
                            modify: {
                                keywords: {
                                    [KEYWORD_RANGED]: true,
                                },
                            },
                        },
                    },
                },
            },
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_CHARACTER_DEFEATED,
                    triggerParams: {characterType: CARD_TYPE_ALLY},
                    condition: {
                        'effect.activation.effect.isEnemyAttack': true,
                        'effect.activation.effect.character.id': {
                            operator: 'eq',
                            path: 'triggerAbility.card.attachedTo.id',
                        },
                    },
                    effect: {
                        type: EFFECT_PLACE_DAMAGE,
                        params: {
                            ...towerDamageTarget(),
                            damage: 3,
                        },
                    },
                },
            },
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_ATTACHED_ACTIVATES,
                    condition: {'effect.isAttack': true},
                    effect: {
                        type: EFFECT_DISCARD_GAME,
                        params: {target: TARGET_THIS},
                    },
                },
            },
        ],
    },
};

const otherVillainActivationBoost = () => ({
    type: EFFECT_DO_IF,
    params: {
        condition: {
            'enemyActivation.enemy.isVillain': true,
        },
        effect: {
            type: EFFECT_FOR_EACH,
            params: {
                target: TARGET_ALL_ENEMIES,
                condition: {
                    isVillain: true,
                    exclude: 'enemyActivation.enemy',
                },
                effect: {
                    type: EFFECT_DO_IF,
                    params: {
                        condition: {
                            'enemyActivation.isAttack': true,
                        },
                        effect: {
                            type: EFFECT_MODIFY_ACTIVATION,
                            params: {
                                target: TARGET_ACTIVATION,
                                attack: true,
                                paramsCalc: {
                                    formula: CALC_ATTACK,
                                    target: 'forEachTarget',
                                },
                            },
                        },
                        effectNot: {
                            type: EFFECT_MODIFY_ACTIVATION,
                            params: {
                                target: TARGET_ACTIVATION,
                                scheme: true,
                                paramsCalc: {
                                    formula: CALC_SCHEME,
                                    target: 'forEachTarget',
                                },
                            },
                        },
                    },
                },
            },
        },
    },
});

const midnightPower = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: MIDNIGHT_POWER_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21106.png`,
        boost: 0,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_ACTIVATE,
                        params: {
                            target: TARGET_BY_TITLE,
                            title: PROXIMA_NAME,
                            locations: [PLACE_SCENARIO_ZONE],
                        },
                    },
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: otherVillainActivationBoost(),
            },
        },
    },
};

const corvusCunning = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: CORVUS_CUNNING_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21107.png`,
        boost: 0,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_ACTIVATE,
                        params: {
                            target: TARGET_BY_TITLE,
                            title: CORVUS_NAME,
                            locations: [PLACE_SCENARIO_ZONE],
                        },
                    },
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: otherVillainActivationBoost(),
            },
        },
    },
};

const bloodTies = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: BLOOD_TIES_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21108.png`,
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
                                    type: EFFECT_HEAL,
                                    params: {
                                        target: TARGET_ALL_ENEMIES,
                                        condition: {isVillain: true},
                                        damage: 2,
                                    },
                                },
                                {
                                    type: EFFECT_TOUGH,
                                    params: {
                                        target: TARGET_ALL_ENEMIES,
                                        condition: {isVillain: true},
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
                    type: EFFECT_SIMULTANEOUS,
                    params: {
                        target: TARGET_VILLAIN,
                        effects: [
                            {
                                type: EFFECT_HEAL,
                                params: {
                                    target: TARGET_VILLAIN,
                                    damage: 2,
                                },
                            },
                            {
                                type: EFFECT_TOUGH,
                                params: {target: TARGET_VILLAIN},
                            },
                        ],
                    },
                },
            },
        },
    },
};

const fireRain = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: FIRE_RAIN_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21109.png`,
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_PLACE_DAMAGE,
                        params: {
                            ...towerDamageTarget(),
                            damage: 3,
                        },
                    },
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_DELAYED,
                    params: {
                        target: TARGET_ACTIVATION,
                        effect: {
                            type: EFFECT_DO_IF,
                            params: {
                                condition: {
                                    'effect.isAttack': true,
                                    'effect.attacked.isAlly': true,
                                    'effect.attacked.isInPlay': false,
                                },
                                effect: {
                                    type: EFFECT_PLACE_DAMAGE,
                                    params: {
                                        ...towerDamageTarget(),
                                        damage: 3,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },
    },
};

const cityAttacks = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: CITY_ATTACKS_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21110.png`,
        boost: 2,
        startingThreat: 2,
        keywords: {
            [KEYWORD_HINDER]: [1, true],
        },
        icons: {crisis: true},
        abilities: [
            {
                type: ABILITY_WHEN_DEFEATED,
                params: {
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

export default {
    _id: SET,
    name: 'Defender la torre',
    folder: SET,
    config: {
        name: SET,
        sharedScenarioTracks: true,
        defeatVillainsTogether: true,
        sharedScenarioTracksCenterCardName: TOWER_NAME,
        sharedScenarioTracksSideSchemesUnderCenterCard: true,
        villains: [proximaI, proximaII, corvusI, corvusII],
        expertVillains: [proximaII, proximaIII, corvusII, corvusIII],
        mainSchemes: [
            [underSiegeA, underSiegeB],
            [thanosArmiesA, thanosArmiesB],
        ],
        sets: ['standard'],
        defaultSets: ['armies-of-titan'],
        setAsideCards: [
            {count: 1, card: avengersTower},
            {count: 1, card: tenaciousDefense},
        ],
        cards: [
            {count: 4, card: siegeTroop},
            {count: 1, card: midnightLance},
            {count: 1, card: corvusGlaive},
            {count: 2, card: directAssault},
            {count: 2, card: midnightPower},
            {count: 2, card: corvusCunning},
            {count: 1, card: bloodTies},
            {count: 2, card: fireRain},
            {count: 2, card: cityAttacks},
        ],
    },
};
