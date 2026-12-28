import {
    ABILITY_ALTEREGO_ACTION,
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_ACTION,
    ABILITY_HERO_INTERRUPT,
    ABILITY_HERO_RESOURCE,
    ABILITY_HERO_RESPONSE,
    ABILITY_SETUP,
    ABILITY_WHEN_DEFEATED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    BACK_CARD_PLAYER,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_ALTEREGO,
    CARD_TYPE_ALLY,
    CARD_TYPE_EVENT,
    CARD_TYPE_HERO,
    CARD_TYPE_MINION,
    CARD_TYPE_OBLIGATION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    CARD_TYPE_UPGRADE,
    CLASSIFICATION_BASIC,
    CLASSIFICATION_HERO,
    CLASSIFICATION_LEADERSHIP,
    EFFECT_ADD_KEYWORD,
    EFFECT_CANNOT,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF_TARGET,
    EFFECT_DRAW_CARD,
    EFFECT_EXHAUST,
    EFFECT_FLIP,
    EFFECT_FOR_EACH,
    EFFECT_GENERATE_RESOURCES_FROM_CARD,
    EFFECT_HEAL,
    EFFECT_LASTING,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_DEFENSE_VALUE,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_PLACE_THREAT,
    EFFECT_PUT_PLAY,
    EFFECT_READY,
    EFFECT_REMOVE_CARD,
    EFFECT_REMOVE_THREAT,
    EFFECT_SIMULTANEOUS,
    EFFECT_SPEND,
    EFFECT_SWITCH_FACEUP_CARD,
    EFFECT_TAKE_DAMAGE,
    FORM_TYPE_ENERGY,
    KEYWORD_FORM,
    KEYWORD_OVERKILL,
    KEYWORD_PERMANENT,
    KEYWORD_RETALIATE,
    LABEL_ATTACK,
    LABEL_DEFENSE,
    LABEL_THWART,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    TARGET_ALL_CHARACTERS_YOU_CONTROL,
    TARGET_ALL_FRIENDLY_CHARACTERS,
    TARGET_ALL_UPGRADES_YOU_CONTROL,
    TARGET_ALTEREGO,
    TARGET_ATTACHED,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_MAIN_SCHEME,
    TARGET_PARENT,
    TARGET_SCHEME,
    TARGET_SOURCE,
    TARGET_SIDE,
    TARGET_THIS,
    TARGET_UPGRADE_YOU_CONTROL,
    TARGET_YOU,
    TARGET_YOUR_HERO,
    TARGET_YOUR_SUPERHERO,
    TIME_PHASE,
    TRAIT_AERIAL,
    TRAIT_ATTACK,
    TRAIT_AVENGER,
    TRAIT_CIVILIAN,
    TRAIT_DEFENSE,
    TRAIT_ELITE,
    TRAIT_GENIUS,
    TRAIT_SUPERPOWER,
    TRAIT_THWART,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_HERO_DEFENDS_ATTACK,
    TRIGGER_PLAYER_CAN_FLIP,
    TRIGGER_PLAYER_TURN_END,
    TRIGGER_THIS_ACTIVATES,
    TRIGGER_THIS_FLIP,
    TRIGGER_YOUR_HERO_GET_ATTACK,
    TRIGGER_YOUR_HERO_GET_DEFENSE,
    TRIGGER_YOUR_HERO_GET_THWART,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
} from 'mc-shared';

const set = 'Spectrum';
const spectrumName = 'Spectrum';
const alterEgoName = 'Monica Rambeau';
const gammaName = 'Gamma';
const photonsName = 'Fotones';
const pulsarName = 'Púlsar';
const lossOfControlName = 'Pérdida de control';
const radioactiveManName = 'Hombre Radiactivo';
const coreFusionName = 'Fusión de núcleo';
const consumeEnergyName = 'Consumir energía';
const radioactiveDischargeName = 'Descarga radioactiva';

const dealOneDamageToCharactersYouControl = () => ({
    type: EFFECT_DEAL_DAMAGE,
    params: {
        target: TARGET_ALL_CHARACTERS_YOU_CONTROL,
        damage: 1,
    },
});

const lossOfControlObligation = {
    type: CARD_TYPE_OBLIGATION,
    params: {
        name: lossOfControlName,
        set,
        image: 'heroes/spectrum/21026.png',
        boost: 2,
        giveToOwner: true,
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_PLAYER_CAN_FLIP,
                    hideDialog: true,
                    effect: {
                        type: EFFECT_CANNOT,
                        params: {
                            target: TARGET_YOU,
                            restriction: 'flip',
                            targetCondition: {form: FORM_TYPE_ENERGY},
                        },
                    },
                },
            },
            {
                type: ABILITY_ALTEREGO_ACTION,
                params: {
                    name: `Agota a ${alterEgoName}`,
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {target: TARGET_ALTEREGO},
                    },
                    effect: {
                        type: EFFECT_REMOVE_CARD,
                        params: {target: TARGET_THIS},
                    },
                },
            },
        ],
    },
};

const radioactiveMan = {
    type: CARD_TYPE_MINION,
    params: {
        name: radioactiveManName,
        set,
        image: 'heroes/spectrum/21027.png',
        unique: true,
        nemesis: true,
        traits: [TRAIT_ELITE, TRAIT_GENIUS],
        attack: 1,
        scheme: 1,
        hitPoints: 6,
        boost: 0,
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_THIS_ACTIVATES,
                    effect: dealOneDamageToCharactersYouControl(),
                },
            },
        ],
        boostAbility: {
            type: ABILITY_BOOST,
            params: {
                effect: dealOneDamageToCharactersYouControl(),
            },
        },
    },
};

const coreFusion = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: coreFusionName,
        set,
        image: 'heroes/spectrum/21028.png',
        startingThreat: [2, true],
        icons: {crisis: true},
        boost: 3,
        abilities: [
            {
                type: ABILITY_WHEN_DEFEATED,
                params: {
                    effect: {
                        type: EFFECT_DEAL_DAMAGE,
                        params: {
                            target: TARGET_ALL_FRIENDLY_CHARACTERS,
                            damage: 1,
                        },
                    },
                },
            },
        ],
    },
};

const consumeEnergy = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: consumeEnergyName,
        set,
        image: 'heroes/spectrum/21029.png',
        boost: 2,
        attach: {target: TARGET_YOUR_SUPERHERO},
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_PLAYER_TURN_END,
                    effect: {
                        type: EFFECT_TAKE_DAMAGE,
                        params: {
                            target: TARGET_ATTACHED,
                            damage: 1,
                        },
                    },
                },
            },
            {
                type: ABILITY_ALTEREGO_ACTION,
                params: {
                    name: `Descartar ${consumeEnergyName}`,
                    arrow: {
                        type: EFFECT_SPEND,
                        params: {
                            target: TARGET_YOU,
                            resources: [RESOURCE_ENERGY, RESOURCE_ENERGY],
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

const radioactiveDischarge = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: radioactiveDischargeName,
        set,
        image: 'heroes/spectrum/21030.png',
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED_ALTEREGO,
                params: {
                    effect: {
                        type: EFFECT_PLACE_THREAT,
                        params: {
                            target: TARGET_MAIN_SCHEME,
                            threat: 2,
                        },
                    },
                },
            },
            {
                type: ABILITY_WHEN_REVEALED_HERO,
                params: {
                    effect: {
                        type: EFFECT_TAKE_DAMAGE,
                        params: {
                            target: TARGET_YOUR_HERO,
                            damage: 2,
                        },
                    },
                },
            },
        ],
    },
};

const energyIdentityFaceDownCondition = {
    selectedSide: 0,
    form: FORM_TYPE_ENERGY,
};
const energyIdentityFaceUpCondition = {
    selectedSide: 1,
    form: FORM_TYPE_ENERGY,
};
const activeIdentityCondition = name => ({
    selectedSide: 1,
    form: FORM_TYPE_ENERGY,
    name,
});
const switchToIdentity = (name, deferTriggers = false) => ({
    type: EFFECT_SWITCH_FACEUP_CARD,
    params: {
        target: TARGET_UPGRADE_YOU_CONTROL,
        condition: {
            ...energyIdentityFaceDownCondition,
            'sides.1.name': name,
        },
        activeCondition: energyIdentityFaceUpCondition,
        ...(deferTriggers ? {deferTriggers: true} : {}),
    },
});
const switchToAnyEnergyIdentity = (deferTriggers = false) => ({
    type: EFFECT_SWITCH_FACEUP_CARD,
    params: {
        target: TARGET_UPGRADE_YOU_CONTROL,
        condition: energyIdentityFaceDownCondition,
        activeCondition: energyIdentityFaceUpCondition,
        ...(deferTriggers ? {deferTriggers: true} : {}),
    },
});
const damageEnemy = (damage, keywords) => ({
    type: EFFECT_DEAL_DAMAGE,
    params: {
        target: TARGET_ENEMY,
        damage,
        ...(keywords ? {keywords} : {}),
    },
});
const removeThreat = (threat, ignoreCrisis = false) => ({
    type: EFFECT_REMOVE_THREAT,
    params: {
        target: TARGET_SCHEME,
        threat,
        ...(ignoreCrisis ? {ignoreCrisis: true} : {}),
    },
});
const simultaneous = (...effects) => ({
    type: EFFECT_SIMULTANEOUS,
    params: {effects},
});

const spectrumAlterEgo = {
    type: CARD_TYPE_ALTEREGO,
    params: {
        name: alterEgoName,
        set,
        image: 'heroes/spectrum/21001b.png',
        traits: [TRAIT_CIVILIAN],
        unique: true,
        classification: CLASSIFICATION_HERO,
        recovery: 3,
        handSize: 6,
        hitPoints: 11,
        abilities: [
            {
                type: ABILITY_SETUP,
                params: {
                    name: 'Preparación',
                    effect: {
                        type: EFFECT_SIMULTANEOUS,
                        params: {
                            effects: [gammaName, photonsName, pulsarName].map(name => ({
                                type: EFFECT_PUT_PLAY,
                                params: {
                                    cardSource: 'match.scenario.apart',
                                    cardCondition: {
                                        'sides.1.name': name,
                                    },
                                },
                            })),
                        },
                    },
                },
            },
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    name: 'Ahorro de energía',
                    hideDialogIfSoleTrigger: true,
                    trigger: TRIGGER_YOUR_SUPERHERO_FLIPS,
                    condition: {'triggeredCard.isAlterEgo': true},
                    effect: {
                        type: EFFECT_FOR_EACH,
                        params: {
                            target: TARGET_ALL_UPGRADES_YOU_CONTROL,
                            condition: energyIdentityFaceUpCondition,
                            effect: {
                                type: EFFECT_FLIP,
                                params: {
                                    target: TARGET_SOURCE,
                                    source: 'forEachTarget',
                                    sideIndex: 0,
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const spectrumHero = {
    type: CARD_TYPE_HERO,
    params: {
        name: spectrumName,
        set,
        image: 'heroes/spectrum/21001a.png',
        traits: [TRAIT_AERIAL, TRAIT_AVENGER],
        unique: true,
        classification: CLASSIFICATION_HERO,
        thwart: 1,
        attack: 1,
        defense: 1,
        handSize: 5,
        hitPoints: 11,
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    name: 'Transformación de energía',
                    hideDialogIfSoleTrigger: true,
                    trigger: TRIGGER_YOUR_SUPERHERO_FLIPS,
                    condition: {'triggeredCard.isHero': true},
                    effect: {
                        type: EFFECT_FLIP,
                        params: {
                            target: TARGET_UPGRADE_YOU_CONTROL,
                            condition: energyIdentityFaceDownCondition,
                            formTarget: TARGET_SIDE,
                        },
                    },
                },
            },
        ],
    },
};

const energyIdentityUpgrade = ({
    name,
    image,
    resource,
    backId,
    statTrigger,
    statEffect,
    flipEffect,
}) => ({
    type: CARD_TYPE_UPGRADE,
    params: {
        name,
        set,
        image,
        keywords: {
            [KEYWORD_FORM]: FORM_TYPE_ENERGY,
            [KEYWORD_PERMANENT]: true,
        },
        sides: [
            {
                type: CARD_TYPE_UPGRADE,
                params: {
                    id: backId,
                    name: 'Identidad de energía',
                    set,
                    image: BACK_CARD_PLAYER,
                    keywords: {[KEYWORD_PERMANENT]: true},
                    classification: CLASSIFICATION_HERO,
                },
            },
            {
                type: CARD_TYPE_UPGRADE,
                params: {
                    name,
                    set,
                    image,
                    showInTargetDialog: true,
                    resources: [resource],
                    keywords: {
                        [KEYWORD_FORM]: FORM_TYPE_ENERGY,
                        [KEYWORD_PERMANENT]: true,
                    },
                    classification: CLASSIFICATION_HERO,
                    abilities: [
                        {
                            type: ABILITY_CONSTANT,
                            params: {
                                trigger: statTrigger,
                                effect: {
                                    type: statEffect,
                                    params: {
                                        target: TARGET_EFFECT,
                                        count: 2,
                                    },
                                },
                            },
                        },
                        {
                            type: ABILITY_HERO_RESPONSE,
                            params: {
                                trigger: TRIGGER_THIS_FLIP,
                                effect: flipEffect,
                            },
                        },
                    ],
                },
            },
        ],
    },
});

const gammaUpgrade = energyIdentityUpgrade({
    name: gammaName,
    image: 'heroes/spectrum/21002.png',
    resource: RESOURCE_PHYSICAL,
    backId: 'spectrum-energy-identity-back-1',
    statTrigger: TRIGGER_YOUR_HERO_GET_ATTACK,
    statEffect: EFFECT_MODIFY_ATTACK_VALUE,
    flipEffect: damageEnemy(1),
});

const photonsUpgrade = energyIdentityUpgrade({
    name: photonsName,
    image: 'heroes/spectrum/21003.png',
    resource: RESOURCE_MENTAL,
    backId: 'spectrum-energy-identity-back-2',
    statTrigger: TRIGGER_YOUR_HERO_GET_THWART,
    statEffect: EFFECT_MODIFY_THWART_VALUE,
    flipEffect: removeThreat(1),
});

const pulsarUpgrade = energyIdentityUpgrade({
    name: pulsarName,
    image: 'heroes/spectrum/21004.png',
    resource: RESOURCE_ENERGY,
    backId: 'spectrum-energy-identity-back-3',
    statTrigger: TRIGGER_YOUR_HERO_GET_DEFENSE,
    statEffect: EFFECT_MODIFY_DEFENSE_VALUE,
    flipEffect: {
        type: EFFECT_HEAL,
        params: {
            target: TARGET_YOUR_SUPERHERO,
            damage: 1,
        },
    },
});

const blueMarvel = {
    type: CARD_TYPE_ALLY,
    params: {
        name: 'Maravilla Azul',
        subtitle: 'Adam Brashear',
        set,
        image: 'heroes/spectrum/21005.png',
        traits: [TRAIT_AERIAL, TRAIT_AVENGER],
        unique: true,
        cost: 3,
        hitPoints: 3,
        attack: 2,
        attackConsequential: 1,
        thwart: 2,
        thwartConsequential: 1,
        resources: [RESOURCE_WILD],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_RESPONSE,
                params: {
                    trigger: TRIGGER_CARD_ENTER_PLAY,
                    condition: {'triggeredCard.name': 'Maravilla Azul'},
                    effect: switchToAnyEnergyIdentity(),
                },
            },
        ],
    },
};

const energyDuplication = {
    type: CARD_TYPE_UPGRADE,
    params: {
        name: 'Duplicación energética',
        set,
        image: 'heroes/spectrum/21006.png',
        traits: [TRAIT_SUPERPOWER],
        cost: 2,
        resources: [RESOURCE_WILD],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_RESOURCE,
                params: {
                    arrow: {
                        type: EFFECT_EXHAUST,
                        params: {target: TARGET_THIS},
                    },
                    effect: {
                        type: EFFECT_GENERATE_RESOURCES_FROM_CARD,
                        params: {
                            target: TARGET_UPGRADE_YOU_CONTROL,
                            condition: energyIdentityFaceUpCondition,
                        },
                    },
                },
            },
        ],
    },
};

const gammaBurst = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Estallido gamma',
        set,
        image: 'heroes/spectrum/21007.png',
        traits: [TRAIT_ATTACK, TRAIT_SUPERPOWER],
        cost: 3,
        resources: [RESOURCE_PHYSICAL],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    labels: [LABEL_ATTACK],
                    effect: {
                        type: EFFECT_DO_IF_TARGET,
                        params: {
                            candidateTarget: TARGET_UPGRADE_YOU_CONTROL,
                            condition: activeIdentityCondition(gammaName),
                            effect: damageEnemy(7, {[KEYWORD_OVERKILL]: true}),
                            effectNot: simultaneous(
                                switchToIdentity(gammaName, true),
                                damageEnemy(7)
                            ),
                        },
                    },
                },
            },
        ],
    },
};

const photonSpeed = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Velocidad fotónica',
        set,
        image: 'heroes/spectrum/21008.png',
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
                        type: EFFECT_DO_IF_TARGET,
                        params: {
                            candidateTarget: TARGET_UPGRADE_YOU_CONTROL,
                            condition: activeIdentityCondition(photonsName),
                            effect: removeThreat(4, true),
                            effectNot: simultaneous(
                                switchToIdentity(photonsName, true),
                                removeThreat(4)
                            ),
                        },
                    },
                },
            },
        ],
    },
};

const pulsarShield = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Escudo púlsar',
        set,
        image: 'heroes/spectrum/21009.png',
        traits: [TRAIT_DEFENSE, TRAIT_SUPERPOWER],
        cost: 1,
        resources: [RESOURCE_ENERGY],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_INTERRUPT,
                params: {
                    labels: [LABEL_DEFENSE],
                    trigger: TRIGGER_HERO_DEFENDS_ATTACK,
                    effect: simultaneous(
                        {
                            type: EFFECT_DO_IF_TARGET,
                            params: {
                                candidateTarget: TARGET_UPGRADE_YOU_CONTROL,
                                condition: activeIdentityCondition(pulsarName),
                                effect: {
                                    type: EFFECT_LASTING,
                                    params: {
                                        target: TARGET_YOUR_SUPERHERO,
                                        until: TIME_PHASE,
                                        effect: {
                                            type: EFFECT_ADD_KEYWORD,
                                            params: {
                                                target: TARGET_PARENT,
                                                keyword: {
                                                    [KEYWORD_RETALIATE]: 1,
                                                },
                                            },
                                        },
                                    },
                                },
                                effectNot: switchToIdentity(pulsarName, true),
                            },
                        },
                        {
                            type: EFFECT_READY,
                            params: {target: TARGET_YOUR_SUPERHERO},
                        }
                    ),
                },
            },
        ],
    },
};

const lightSpeed = {
    type: CARD_TYPE_EVENT,
    params: {
        name: 'Velocidad de la luz',
        set,
        image: 'heroes/spectrum/21010.png',
        traits: [TRAIT_SUPERPOWER],
        cost: 0,
        resources: [RESOURCE_WILD],
        classification: CLASSIFICATION_HERO,
        abilities: [
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    effect: simultaneous(
                        switchToAnyEnergyIdentity(true),
                        {
                            type: EFFECT_DRAW_CARD,
                            params: {
                                target: TARGET_YOU,
                                count: 1,
                            },
                        }
                    ),
                },
            },
        ],
    },
};

export default {
    _id: 'spectrum',
    order: 23,
    name: spectrumName,
    folder: 'spectrum',
    config: {
        sides: [spectrumAlterEgo, spectrumHero],
        cards: [
            {count: 1, card: gammaUpgrade},
            {count: 1, card: photonsUpgrade},
            {count: 1, card: pulsarUpgrade},
            {count: 1, card: blueMarvel},
            {count: 2, card: energyDuplication},
            {count: 3, card: gammaBurst},
            {count: 3, card: photonSpeed},
            {count: 3, card: pulsarShield},
            {count: 3, card: lightSpeed},
        ],
        obligation: {count: 1, card: lossOfControlObligation},
        nemesis: [
            {count: 1, card: radioactiveMan},
            {count: 1, card: coreFusion},
            {count: 2, card: consumeEnergy},
            {count: 1, card: radioactiveDischarge},
        ],
        precon: [
            {
                aspect: CLASSIFICATION_LEADERSHIP,
                cardRefs: [
                    {id: 'leadership-aplomo', count: 3},
                    {id: 'leadership-capitan-america', count: 1},
                    {id: 'leadership-power-man', count: 1},
                    {id: 'leadership-tigre-blanco', count: 1},
                    {id: 'leadership-kaluu', count: 1},
                    {id: 'leadership-poderosos-vengadores', count: 3},
                    {id: 'leadership-ataque-masivo', count: 3},
                    {id: 'leadership-todos-juntos', count: 3},
                ],
            },
            {
                classification: CLASSIFICATION_BASIC,
                cardRefs: [
                    {id: 'basic-avengers-tower', count: 1},
                    {id: 'basic-avengers-mansion', count: 1},
                    {id: 'basic-blade', count: 1},
                    {id: 'basic-energy', count: 1},
                    {id: 'basic-strength', count: 1},
                    {id: 'basic-genius', count: 1},
                    {id: 'basic-en-pie-de-guerra', count: 3},
                ],
            },
        ],
    },
};
