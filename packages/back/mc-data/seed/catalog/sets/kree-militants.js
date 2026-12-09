import {
    ABILITY_BOOST,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_HERO_ACTION,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_MINION,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MODIFY_BOOST_ICONS,
    EFFECT_PREVENT_DAMAGE,
    EFFECT_SPEND,
    OPERATOR_MAX,
    RESOURCE_ANY,
    TARGET_ACTIVATION,
    TARGET_ATTACHED,
    TARGET_CONDITION_CARD,
    TARGET_EFFECT,
    TARGET_THIS,
    TRAIT_ARMOR,
    TRAIT_KREE,
    TRAIT_SOLDIER,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
} from 'mc-shared';

const SET = 'kree-militants';

const combatArmor = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: 'Armadura de combate kree',
        set: SET,
        image: 'sets/kree-militants/16131.png',
        traits: [TRAIT_ARMOR],
        attach: {
            target: TARGET_CONDITION_CARD,
            condition: {
                isEnemy: true,
                attack: {operator: OPERATOR_MAX},
            },
        },
        boost: 2,
        abilities: [
            {
                type: ABILITY_FORCED_INTERRUPT,
                params: {
                    hideDialog: true,
                    trigger: TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
                    triggerParams: {
                        target: TARGET_ATTACHED,
                    },
                    condition: {'effect.isAttack': true},
                    effect: {
                        type: EFFECT_PREVENT_DAMAGE,
                        params: {
                            target: TARGET_EFFECT,
                            damage: 1,
                        },
                    },
                },
            },
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    arrow: {
                        type: EFFECT_SPEND,
                        params: {
                            resources: [
                                RESOURCE_ANY,
                                RESOURCE_ANY,
                                RESOURCE_ANY,
                            ],
                            sameType: true,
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
        ],
    },
};

const kreeCommando = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Comando kree',
        set: SET,
        image: 'sets/kree-militants/16132.png',
        traits: [TRAIT_KREE, TRAIT_SOLDIER],
        keywords: {patrol: true},
        boost: 2,
        attack: 2,
        scheme: 1,
        hitPoints: 6,
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_DO_IF,
                    params: {
                        condition: {'activation.effect.isAttack': true},
                        effect: {
                            type: EFFECT_MODIFY_ATTACK,
                            params: {
                                target: TARGET_ACTIVATION,
                                modify: {
                                    keywords: {piercing: true},
                                },
                            },
                        },
                    },
                },
            },
        },
    },
};

const kreeLieutenant = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Lugarteniente kree',
        set: SET,
        image: 'sets/kree-militants/16133.png',
        traits: [TRAIT_KREE, TRAIT_SOLDIER],
        keywords: {
            guard: true,
            stalwart: true,
        },
        boost: 0,
        attack: 1,
        scheme: 2,
        hitPoints: 7,
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_DO_IF,
                    params: {
                        condition: {'activation.effect.isAttack': true},
                        effect: {
                            type: EFFECT_MODIFY_BOOST_ICONS,
                            params: {
                                count: 3,
                                target: TARGET_EFFECT,
                            },
                        },
                    },
                },
            },
        },
    },
};

const kreeSoldier = {
    type: CARD_TYPE_MINION,
    params: {
        name: 'Soldado kree',
        set: SET,
        image: 'sets/kree-militants/16134.png',
        traits: [TRAIT_KREE, TRAIT_SOLDIER],
        keywords: {quickStrike: true},
        boost: 1,
        attack: 1,
        scheme: 1,
        hitPoints: 5,
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: {
                    type: EFFECT_DO_IF,
                    params: {
                        condition: {'activation.effect.isAttack': true},
                        effect: {
                            type: EFFECT_MODIFY_ATTACK,
                            params: {
                                target: TARGET_ACTIVATION,
                                modify: {
                                    keywords: {overkill: true},
                                },
                            },
                        },
                    },
                },
            },
        },
    },
};

export default {
    _id: SET,
    config: {
        name: 'Militantes Kree',
        standard: false,
        cards: [
            {count: 1, card: combatArmor},
            {count: 3, card: kreeCommando},
            {count: 2, card: kreeLieutenant},
            {count: 3, card: kreeSoldier},
        ],
    },
};
