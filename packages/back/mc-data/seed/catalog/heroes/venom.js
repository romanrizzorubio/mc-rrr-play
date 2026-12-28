import {
    ABILITY_ACTION,
    ABILITY_ALTEREGO_ACTION,
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_HERO_ACTION,
    ABILITY_HERO_INTERRUPT,
    ABILITY_HERO_RESOURCE,
    ABILITY_OPTION,
    ABILITY_SETUP,
    CARD_TYPE_ALTEREGO,
    CARD_TYPE_EVENT,
    CARD_TYPE_HERO,
    CARD_TYPE_MINION,
    CARD_TYPE_OBLIGATION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_SUPPORT,
    CARD_TYPE_UPGRADE,
    CLASSIFICATION_BASIC,
    CLASSIFICATION_HERO,
    CLASSIFICATION_JUSTICE,
    EFFECT_CANCEL_ATTACK,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_CHOOSE_ABILITY,
    EFFECT_CANNOT_TARGET,
    EFFECT_CONFUSE,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_GAME,
    EFFECT_DISCARD_UNTIL,
    EFFECT_DO_IF,
    EFFECT_DO_IF_HAS_PAID,
    EFFECT_DRAW_CARD,
    EFFECT_ENGAGE,
    EFFECT_EXHAUST,
    EFFECT_FLIP,
    EFFECT_FOR_EACH,
    EFFECT_HEAL,
    EFFECT_MAY,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_DEFENSE_VALUE,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_MODIFY_MAX_RESTRICTED,
    EFFECT_MOVE_TO_HAND,
    EFFECT_READY,
    EFFECT_REMOVE_THREAT,
    EFFECT_SEARCH_CARDS,
    EFFECT_SIMULTANEOUS,
    EFFECT_STUN,
    EFFECT_SURGE,
    EFFECT_TAKE_DAMAGE,
    EFFECT_CATEGORY_THREAT_REMOVAL,
    LABEL_ATTACK,
    LABEL_DEFENSE,
    LABEL_THWART,
    PLACE_DECK,
    PLACE_OUTSIDE_NEMESIS,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    TARGET_ALL_ENGAGED_MINIONS,
    TARGET_ALL_UPGRADES_YOU_CONTROL,
    TARGET_ALTEREGO,
    TARGET_ALTEREGO_SIDE,
    TARGET_EFFECT,
    TARGET_ENEMY,
    TARGET_ANY_PLAYER,
    TARGET_INITIAL_PLAYER,
    TARGET_PARENT,
    TARGET_PHASE,
    TARGET_SCHEME,
    TARGET_SOURCE,
    TARGET_THIS,
    TARGET_VILLAIN,
    TARGET_YOU,
    TARGET_YOUR_HERO,
    TARGET_YOUR_SUPERHERO,
    TRAIT_ATTACK,
    TRAIT_DEFENSE,
    TRAIT_GUARDIAN,
    TRAIT_SKILL,
    TRAIT_SOLDIER,
    TRAIT_SPACE_KNIGHT,
    TRAIT_SUPERPOWER,
    TRAIT_SYMBIOTE,
    TRAIT_TECH,
    TRAIT_THWART,
    TRAIT_WEAPON,
    TRIGGER_VILLAIN_ATTACKS_YOU,
    TRIGGER_YOU_BASIC_ATTACK,
    TRIGGER_YOU_BASIC_DEFENSE,
    TRIGGER_YOU_BASIC_THWART,
    TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
    TRIGGER_INSTANT,
} from 'mc-shared';

const set = 'Veneno';
const heroName = 'Veneno';
const alterEgoName = 'Flash Thompson';

const restrictedUpgradeCapacity = {
    type: ABILITY_CONSTANT,
    params: {
        trigger: TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
        effect: {
            type: EFFECT_MODIFY_MAX_RESTRICTED,
            params: {
                count: 1,
            },
        },
    },
};

const venomAlterEgo = {
    type: CARD_TYPE_ALTEREGO,
    params: {
        name: alterEgoName,
        set,
        image: 'heroes/venom/20001b.png',
        traits: [TRAIT_SOLDIER],
        unique: true,
        classification: CLASSIFICATION_HERO,
        recovery: 4,
        handSize: 6,
        hitPoints: 12,
        abilities: [
            restrictedUpgradeCapacity,
            {
                type: ABILITY_SETUP,
                params: {
                    name: 'Bien pertrechado',
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_DISCARD_UNTIL,
                                    params: {
                                        target: TARGET_YOU,
                                        showDiscardedCards: true,
                                        condition: {
                                            type: CARD_TYPE_UPGRADE,
                                            traits: TRAIT_WEAPON,
                                        },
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

const venomHero = {
    type: CARD_TYPE_HERO,
    params: {
        name: heroName,
        set,
        image: 'heroes/venom/20001a.png',
        traits: [TRAIT_GUARDIAN, TRAIT_SPACE_KNIGHT],
        unique: true,
        classification: CLASSIFICATION_HERO,
        thwart: 1,
        attack: 2,
        defense: 2,
        handSize: 5,
        hitPoints: 12,
        abilities: [
            restrictedUpgradeCapacity,
            {
                type: ABILITY_HERO_RESOURCE,
                params: {
                    name: 'Unión simbiótica',
                    resource: RESOURCE_WILD,
                    limit: {
                        count: 1,
                        target: TARGET_PHASE,
                    },
                    arrow: {
                        type: EFFECT_TAKE_DAMAGE,
                        params: {
                            target: TARGET_YOUR_HERO,
                            damage: 1,
                        },
                    },
                },
            },
        ],
    },
};

const behindEnemyLines = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Tras las líneas enemigas',
        set,
        image: 'heroes/venom/20002.png',
        traits: [TRAIT_THWART],
        cost: 2,
        resources: [RESOURCE_MENTAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    labels: [LABEL_THWART],
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_REMOVE_THREAT,
                                    params: {
                                        target: TARGET_SCHEME,
                                        threat: 3,
                                    },
                                },
                                {
                                    type: EFFECT_DO_IF_HAS_PAID,
                                    params: {
                                        target: TARGET_ENEMY,
                                        resources: [RESOURCE_MENTAL],
                                        exclusive: true,
                                        effect: {
                                            type: EFFECT_CONFUSE,
                                            params: {
                                                target: TARGET_ENEMY,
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

const constrictingTendrils = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Tentáculos constrictores',
        set,
        image: 'heroes/venom/20003.png',
        traits: [TRAIT_DEFENSE],
        cost: 2,
        resources: [RESOURCE_PHYSICAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_INTERRUPT,
                params: {
                    trigger: TRIGGER_VILLAIN_ATTACKS_YOU,
                    labels: [LABEL_DEFENSE],
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            target: TARGET_VILLAIN,
                            effects: [
                                {
                                    type: EFFECT_CANCEL_ATTACK,
                                },
                                {
                                    type: EFFECT_DO_IF_HAS_PAID,
                                    params: {
                                        target: TARGET_VILLAIN,
                                        resources: [RESOURCE_PHYSICAL],
                                        exclusive: true,
                                        effect: {
                                            type: EFFECT_STUN,
                                            params: {
                                                target: TARGET_VILLAIN,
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

const readyForAction = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Armas a punto',
        set,
        image: 'heroes/venom/20004.png',
        cost: 0,
        resources: [RESOURCE_MENTAL],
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
                                        locations: [PLACE_DECK],
                                        filter: {
                                            type: CARD_TYPE_UPGRADE,
                                            traits: TRAIT_WEAPON,
                                        },
                                        title: 'Busca una Mejora con el rasgo Arma',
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

const movingShot = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Disparo en movimiento',
        set,
        image: 'heroes/venom/20005.png',
        traits: [TRAIT_SKILL],
        cost: 3,
        resources: [RESOURCE_ENERGY],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    effect: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [
                                {
                                    type: EFFECT_READY,
                                    params: {
                                        target: TARGET_YOUR_HERO,
                                    },
                                },
                                {
                                    type: EFFECT_READY,
                                    params: {
                                        target: TARGET_ALL_UPGRADES_YOU_CONTROL,
                                        condition: {
                                            traits: TRAIT_WEAPON,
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

const savageAttack = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Ataque feroz',
        set,
        image: 'heroes/venom/20006.png',
        traits: [TRAIT_ATTACK],
        cost: 2,
        resources: [RESOURCE_PHYSICAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    labels: [LABEL_ATTACK],
                    effect: {
                        type: EFFECT_DO_IF_HAS_PAID,
                        params: {
                            target: TARGET_ENEMY,
                            resources: [RESOURCE_ENERGY],
                            exclusive: true,
                            effect: {
                                type: EFFECT_DEAL_DAMAGE,
                                params: {
                                    target: TARGET_ENEMY,
                                    damage: 5,
                                    isAttack: true,
                                    keywords: {
                                        overkill: true,
                                    },
                                },
                            },
                            effectNot: {
                                type: EFFECT_DEAL_DAMAGE,
                                params: {
                                    target: TARGET_ENEMY,
                                    damage: 5,
                                    isAttack: true,
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const rebirthProject = {
    type: CARD_TYPE_SUPPORT,
    params: {
        name: 'Proyecto Renacimiento 2.0',
        set,
        image: 'heroes/venom/20007.png',
        cost: 1,
        resources: [RESOURCE_PHYSICAL],
        unique: true,
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_ALTEREGO_ACTION,
                params: {
                    name: 'Proyecto Renacimiento 2.0',
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            target: TARGET_THIS,
                        },
                    },
                    effect: {
                        type: EFFECT_CHOOSE,
                        params: {
                            options: [
                                {
                                    type: EFFECT_DRAW_CARD,
                                    params: {
                                        title: 'Roba 1 carta',
                                        target: TARGET_YOU,
                                        count: 1,
                                    },
                                },
                                {
                                    type: EFFECT_HEAL,
                                    params: {
                                        title: 'Cura 3 de daño a Flash Thompson',
                                        target: TARGET_SOURCE,
                                        source: 'player.superhero.currentSide',
                                        condition: {
                                            name: alterEgoName,
                                        },
                                        damage: 3,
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

const multiCannon = {
    type: CARD_TYPE_UPGRADE,
    params: {
        name: 'Multicañón',
        set,
        image: 'heroes/venom/20008.png',
        traits: [TRAIT_TECH, TRAIT_WEAPON],
        cost: 3,
        resources: [RESOURCE_WILD],
        unique: true,
        classification: CLASSIFICATION_HERO,
        keywords: {
            restricted: true,
        },
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    name: 'Multicañón',
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            target: TARGET_THIS,
                        },
                    },
                    effect: {
                        type: EFFECT_CHOOSE,
                        params: {
                            showCancel: true,
                            options: [
                                {
                                    type: EFFECT_DEAL_DAMAGE,
                                    params: {
                                        title: 'Inflige 2 de daño a un enemigo',
                                        target: TARGET_ENEMY,
                                        condition: {isEnemy: true},
                                        damage: 2,
                                    },
                                },
                                {
                                    type: EFFECT_CHAINED,
                                    params: {
                                        title: 'Inflige 1 de daño a cada esbirro enfrentado a un jugador',
                                        target: TARGET_ANY_PLAYER,
                                        effects: [{
                                            type: EFFECT_DEAL_DAMAGE,
                                            params: {
                                                target: TARGET_ALL_ENGAGED_MINIONS,
                                                damage: 1,
                                            },
                                        }],
                                    },
                                },
                                {
                                    type: EFFECT_REMOVE_THREAT,
                                    params: {
                                        title: 'Quita 2 de amenaza de un plan',
                                        target: TARGET_SCHEME,
                                        condition: {isScheme: true},
                                        threat: 2,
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

const spiderSense = {
    type: CARD_TYPE_UPGRADE,
    params: {
        name: 'Sentido arácnido',
        set,
        image: 'heroes/venom/20009.png',
        traits: [TRAIT_SUPERPOWER],
        cost: 2,
        resources: [RESOURCE_MENTAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_INTERRUPT,
                params: {
                    trigger: TRIGGER_VILLAIN_ATTACKS_YOU,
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

const venomPistol = {
    type: CARD_TYPE_UPGRADE,
    params: {
        name: 'Pistola de Veneno',
        set,
        image: 'heroes/venom/20010.png',
        traits: [TRAIT_TECH, TRAIT_WEAPON],
        cost: 1,
        resources: [RESOURCE_ENERGY],
        classification: CLASSIFICATION_HERO,
        keywords: {
            restricted: true,
        },
        abilities: [
            {
                type: ABILITY_HERO_INTERRUPT,
                params: {
                    trigger: TRIGGER_YOU_BASIC_ATTACK,
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            target: TARGET_THIS,
                        },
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
            {
                type: ABILITY_HERO_INTERRUPT,
                params: {
                    trigger: TRIGGER_YOU_BASIC_THWART,
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            target: TARGET_THIS,
                        },
                    },
                    effect: {
                        type: EFFECT_MODIFY_THWART_VALUE,
                        params: {
                            target: TARGET_EFFECT,
                            count: 1,
                        },
                    },
                },
            },
            {
                type: ABILITY_HERO_INTERRUPT,
                params: {
                    trigger: TRIGGER_YOU_BASIC_DEFENSE,
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {
                            target: TARGET_THIS,
                        },
                    },
                    effect: {
                        type: EFFECT_MODIFY_DEFENSE_VALUE,
                        params: {
                            target: TARGET_EFFECT,
                            count: 1,
                        },
                    },
                },
            },
        ],
    },
};

const controlStruggleObligation = {
    type: CARD_TYPE_OBLIGATION,
    params: {
        name: 'Luchar por el control',
        set,
        image: 'heroes/venom/20023.png',
        boost: 2,
        giveToOwner: true,
        triggerInstant: true,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    name: 'Adoptar la identidad de alter ego',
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
                    name: 'Resolver la obligación',
                    trigger: TRIGGER_INSTANT,
                    effect: {
                        type: EFFECT_CHOOSE_ABILITY,
                        params: {
                            options: [
                                {
                                    type: ABILITY_OPTION,
                                    params: {
                                        name: 'Agota a Flash Thompson y sufre 2 de Daño. Descarta Luchar por el control.',
                                        arrow: {
                                            type: EFFECT_SIMULTANEOUS,
                                            params: {
                                                effects: [
                                                    {
                                                        type: EFFECT_EXHAUST,
                                                        params: {
                                                            target: TARGET_ALTEREGO,
                                                        },
                                                    },
                                                    {
                                                        type: EFFECT_TAKE_DAMAGE,
                                                        params: {
                                                            target: TARGET_YOUR_SUPERHERO,
                                                            damage: 2,
                                                        },
                                                    },
                                                ],
                                            },
                                        },
                                        effect: {
                                            type: EFFECT_DISCARD_GAME,
                                            params: {
                                                target: TARGET_THIS,
                                            },
                                        },
                                    },
                                },
                                {
                                    type: ABILITY_OPTION,
                                    params: {
                                        name: 'Coge 1 copia apartada de Simbionte rabioso y ponla en juego enfrentada al jugador inicial. Si no puedes hacerlo, esta carta gana Oleada. Descarta esta Obligación.',
                                        effect: {
                                            type: EFFECT_CHAINED,
                                            params: {
                                                effects: [
                                                    {
                                                        type: EFFECT_SEARCH_CARDS,
                                                        params: {
                                                            locations: [
                                                                PLACE_OUTSIDE_NEMESIS,
                                                            ],
                                                            filter: {
                                                                isMinion: true,
                                                                isNemesis: true,
                                                                name: 'Simbionte rabioso',
                                                            },
                                                            firstMatch: true,
                                                        },
                                                    },
                                                    {
                                                        type: EFFECT_DO_IF,
                                                        params: {
                                                            condition: {
                                                                'selectedCards.length': 0,
                                                            },
                                                            target: TARGET_EFFECT,
                                                            effect: {
                                                                type: EFFECT_SURGE,
                                                            },
                                                        },
                                                    },
                                                    {
                                                        type: EFFECT_ENGAGE,
                                                        params: {
                                                            cardSource: 'selectedCards',
                                                            cardCondition: {
                                                                isMinion: true,
                                                                name: 'Simbionte rabioso',
                                                            },
                                                            target: TARGET_INITIAL_PLAYER,
                                                        },
                                                    },
                                                    {
                                                        type: EFFECT_DISCARD_GAME,
                                                        params: {
                                                            target: TARGET_THIS,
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

const klyntarFrenzy = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: 'Frenesí Klyntar',
        set,
        image: 'heroes/venom/20024.png',
        startingThreat: [2, true],
        boost: 3,
        icons: {hazard: 1},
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
                                        isEnemy: true,
                                        traits: TRAIT_SYMBIOTE,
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

const ragingSymbiote = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Simbionte rabioso',
        set,
        image: 'heroes/venom/20025.png',
        traits: [TRAIT_SYMBIOTE],
        nemesis: true,
        boost: 2,
        attack: 2,
        scheme: 1,
        hitPoints: 2,
        keywords: {
            guard: true,
            patrol: true,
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

export default {
    _id: 'venom',
    order: 22,
    name: heroName,
    folder: 'venom',
    config: {
        sides: [venomAlterEgo, venomHero],
        cards: [
            {count: 2, card: behindEnemyLines},
            {count: 2, card: constrictingTendrils},
            {count: 1, card: readyForAction},
            {count: 3, card: movingShot},
            {count: 2, card: savageAttack},
            {count: 1, card: rebirthProject},
            {count: 1, card: multiCannon},
            {count: 1, card: spiderSense},
            {count: 2, card: venomPistol},
        ],
        precon: [
            {
                aspect: CLASSIFICATION_JUSTICE,
                cardRefs: [
                    {id: 'justice-the-power-of-justice', count: 2},
                    {id: 'justice-jack-bandera', count: 1},
                    {id: 'justice-tactica-intimidatoria', count: 3},
                    {id: 'justice-entrada-espectacular', count: 3},
                    {id: 'justice-fusil-sonico', count: 3},
                ],
            },
            {
                classification: CLASSIFICATION_BASIC,
                cardRefs: [
                    {id: 'basic-energy', count: 1},
                    {id: 'basic-strength', count: 1},
                    {id: 'basic-genius', count: 1},
                    {id: 'basic-starlord', count: 1},
                    {id: 'basic-ingenio', count: 3},
                    {id: 'basic-pistolera-de-cinto', count: 3},
                    {id: 'basic-pistola-de-plasma', count: 3},
                ],
            },
        ],
        obligation: {
            count: 1,
            card: controlStruggleObligation,
        },
        nemesis: [
            {count: 1, card: klyntarFrenzy},
            {count: 4, card: ragingSymbiote},
        ],
    },
};
