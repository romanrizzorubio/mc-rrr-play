import {
    CLASSIFICATION_JUSTICE,
    CHARACTER_VILLAIN,
    ABILITY_HERO_ACTION,
    ABILITY_HERO_INTERRUPT,
    ABILITY_HERO_RESPONSE,
    ABILITY_INTERRUPT,
    ABILITY_ACTION,
    ABILITY_WHEN_REVEALED,
    CARD_TYPE_EVENT,
    CALC_COUNT,
    CALC_STAGE,
    EFFECT_CHAINED,
    EFFECT_ASSIGN_THREAT,
    EFFECT_CANCEL_BOOST_ICONS,
    EFFECT_CONFUSE,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DRAW_CARD,
    EFFECT_DELAYED,
    EFFECT_DO_IF,
    EFFECT_DO_IF_HAS_PAID,
    EFFECT_ENEMY_SCHEME,
    EFFECT_HEAL,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_PREVENT_PLACE_THREAT,
    EFFECT_REMOVE_THREAT,
    EFFECT_MOVE_TO_DECK,
    EFFECT_REMOVE_CARD,
    EFFECT_RETURN_HAND,
    EFFECT_TAKE_DAMAGE,
    LABEL_THWART,
    LABEL_ATTACK,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_EFFECT,
    TARGET_EFFECT_PLAY_CARD,
    TARGET_DECK,
    TARGET_ALL_SCHEMES,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENEMY,
    TARGET_MAIN_SCHEME,
    TARGET_SCHEME,
    TARGET_THIS,
    TARGET_YOU,
    TARGET_VILLAIN,
    TARGET_YOUR_HERO,
    TRAIT_AVENGER,
    TRAIT_AERIAL,
    TRAIT_GUARDIAN,
    TRAIT_THWART,
    TRAIT_ATTACK,
    TRAIT_COSMIC_ENTITY,
    TRAIT_SPELL,
    TRAIT_MYSTIC,
    TRAIT_SKILL,
    TRIGGER_BOOST_REVEALED,
    TRIGGER_YOU_BASIC_THWART,
    TRIGGER_YOU_ANY_THWART,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
    TRIGGER_WOULD_PLACE_THREAT,
} from 'mc-shared';

export default [
    {
        '_id': 'justice-for-justice',
        'aspect': 'justice',
        'order': 2,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Por la justicia',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/01060.png',
                'traits': [
                    TRAIT_THWART
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'justice',
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_THWART
                            ],
                            'effect': {
                                'type': EFFECT_DO_IF_HAS_PAID,
                                'params': {
                                    'resources': [
                                        RESOURCE_MENTAL
                                    ],
                                    'effect': {
                                        'type': EFFECT_REMOVE_THREAT,
                                        'params': {
                                            'target': TARGET_SCHEME,
                                            'threat': 4
                                        }
                                    },
                                    'effectNot': {
                                        'type': EFFECT_REMOVE_THREAT,
                                        'params': {
                                            'target': TARGET_SCHEME,
                                            'threat': 3
                                        }
                                    }
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-great-responsability',
        'aspect': 'justice',
        'order': 3,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Una gran responsabilidad',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/01061.png',
                'cost': 0,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'justice',
                'abilities': [
                    {
                        'type': ABILITY_HERO_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_WOULD_PLACE_THREAT,
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_PREVENT_PLACE_THREAT,
                                            'params': {
                                                'target': TARGET_EFFECT
                                            }
                                        },
                                        {
                                            'type': EFFECT_TAKE_DAMAGE,
                                            'params': {
                                                'target': TARGET_YOU,
                                                'paramsCalc': {
                                                    'target': 'effects.0.preventThreat'
                                                }
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-golpe-contundente',
        'aspect': 'justice',
        'order': 30,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Golpe contundente',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/05031.png',
                'traits': [
                    TRAIT_ATTACK
                ],
                'cost': 3,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'justice',
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_ATTACK
                            ],
                            'effect': {
                                'type': EFFECT_CONFUSE,
                                'params': {
                                    'target': TARGET_ENEMY,
                                    'thenEffect': {
                                        'type': EFFECT_DO_IF_HAS_PAID,
                                        'params': {
                                            'target': TARGET_ENEMY,
                                            'resources': [
                                                RESOURCE_PHYSICAL
                                            ],
                                            'effect': {
                                                'type': EFFECT_DEAL_DAMAGE,
                                                'params': {
                                                    'target': TARGET_ENEMY,
                                                    'damage': 3
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-ataque-sigiloso',
        'aspect': 'justice',
        'order': 31,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Ataque sigiloso',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/08013.png',
                'traits': [
                    TRAIT_ATTACK
                ],
                'cost': 3,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'justice',
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_ATTACK
                            ],
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_DEAL_DAMAGE,
                                            'params': {
                                                'target': TARGET_ENEMY,
                                                'damage': 4
                                            }
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.defeated': true
                                                },
                                                'effect': {
                                                    'type': EFFECT_REMOVE_THREAT,
                                                    'params': {
                                                        'target': TARGET_SCHEME,
                                                        'threat': 2
                                                    }
                                                }
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-despejar-la-zona',
        'aspect': 'justice',
        'order': 32,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Despejar la zona',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/04049.png',
                'traits': [
                    TRAIT_THWART
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_JUSTICE,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_THWART
                            ],
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_SCHEME,
                                    'effects': [
                                        {
                                            'type': EFFECT_REMOVE_THREAT,
                                            'params': {
                                                'target': TARGET_SCHEME,
                                                'threat': 2
                                            }
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.selectedTarget.threat': 0
                                                },
                                                'effect': {
                                                    'type': EFFECT_DRAW_CARD,
                                                    'params': {
                                                        'target': TARGET_YOU,
                                                        'count': 1
                                                    }
                                                }
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-no-tan-deprisa',
        'aspect': 'justice',
        'order': 90,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': '¡No tan deprisa!',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/09038.png',
                'cost': 0,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'justice',
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_BOOST_REVEALED,
                            'condition': {'effect.enemyActivation.isScheme': true},
                            'effect': {
                                'type': EFFECT_CANCEL_BOOST_ICONS,
                                'params': {
                                    'target': TARGET_EFFECT
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-imponer-la-ley',
        'aspect': 'justice',
        'order': 91,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Imponer la ley',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/12031.png',
                'traits': [
                    TRAIT_THWART
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_JUSTICE,
                'abilities': [
                    {
                        'type': ABILITY_HERO_RESPONSE,
                        'params': {
                            'labels': [
                                LABEL_THWART
                            ],
                            'trigger': TRIGGER_YOUR_SUPERHERO_FLIPS,
                            'effect': {
                                'type': EFFECT_DO_IF_HAS_PAID,
                                'params': {
                                    'target': TARGET_SCHEME,
                                    'resources': [
                                        RESOURCE_MENTAL
                                    ],
                                    'effect': {
                                        'type': EFFECT_REMOVE_THREAT,
                                        'params': {
                                            'target': TARGET_SCHEME,
                                            'threat': 4
                                        }
                                    },
                                    'effectNot': {
                                        'type': EFFECT_REMOVE_THREAT,
                                        'params': {
                                            'target': TARGET_SCHEME,
                                            'threat': 3
                                        }
                                    }
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-impedimentos',
        'aspect': 'justice',
        'order': 92,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Impedimentos',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/13031.png',
                'traits': [
                    TRAIT_THWART
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': CLASSIFICATION_JUSTICE,
                'paramsToPlay': {
                    'superhero.traits': TRAIT_AVENGER
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_THWART
                            ],
                            'effect': {
                                'type': EFFECT_REMOVE_THREAT,
                                'params': {
                                    'target': TARGET_MAIN_SCHEME,
                                    'threat': 2,
                                    'additionalThreatCalc': {
                                        'target': TARGET_VILLAIN,
                                        'formula': CALC_STAGE,
                                        'max': 3
                                    }
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-crisis-resuelta',
        'aspect': 'justice',
        'order': 93,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Crisis resuelta',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/15012.png',
                'traits': [
                    TRAIT_THWART
                ],
                'cost': 3,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_JUSTICE,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_THWART
                            ],
                            'effect': {
                                'type': EFFECT_DO_IF_HAS_PAID,
                                'params': {
                                    'target': TARGET_MAIN_SCHEME,
                                    'resources': [
                                        RESOURCE_MENTAL
                                    ],
                                    'effect': {
                                        'type': EFFECT_REMOVE_THREAT,
                                        'params': {
                                            'target': TARGET_MAIN_SCHEME,
                                            'threat': 6,
                                            'ignoreCrisis': true
                                        }
                                    },
                                    'effectNot': {
                                        'type': EFFECT_REMOVE_THREAT,
                                        'params': {
                                            'target': TARGET_MAIN_SCHEME,
                                            'threat': 6
                                        }
                                    }
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-multitarea',
        'aspect': 'justice',
        'order': 94,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Multitarea',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/15013.png',
                'traits': [
                    TRAIT_THWART
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': CLASSIFICATION_JUSTICE,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_THWART
                            ],
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_REMOVE_THREAT,
                                            'params': {
                                                'target': TARGET_SCHEME,
                                                'threat': 2
                                            }
                                        },
                                        {
                                            'type': EFFECT_DO_IF_HAS_PAID,
                                            'params': {
                                                'resources': [
                                                    RESOURCE_MENTAL
                                                ],
                                                'effect': {
                                                    'type': EFFECT_REMOVE_THREAT,
                                                    'params': {
                                                        'target': TARGET_SCHEME,
                                                        'threat': 2,
                                                        'condition': {
                                                            'exclude': 'effects.0.selectedTarget'
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-castigo-inmediato',
        'aspect': 'justice',
        'order': 95,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Castigo inmediato',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/15014.png',
                'traits': [
                    TRAIT_ATTACK
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_JUSTICE,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_ATTACK
                            ],
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_ENEMY_SCHEME,
                                            'params': {
                                                'enemyType': CHARACTER_VILLAIN
                                            }
                                        },
                                        {
                                            'type': EFFECT_DEAL_DAMAGE,
                                            'params': {
                                                'target': TARGET_VILLAIN,
                                                'damage': 4
                                            }
                                        }
                                    ]
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-cambiar-la-situacion',
        'aspect': 'justice',
        'order': 96,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Cambiar la situación',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/15015.png',
                'traits': [
                    TRAIT_ATTACK
                ],
                'cost': 0,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': CLASSIFICATION_JUSTICE,
                'abilities': [
                    {
                        'type': ABILITY_HERO_RESPONSE,
                        'params': {
                            'labels': [
                                LABEL_ATTACK
                            ],
                            'trigger': TRIGGER_YOU_ANY_THWART,
                            'condition': {
                                'effect.character.isHero': true,
                                'effect.selectedTarget.threat': 0
                            },
                            'effect': {
                                'type': EFFECT_DEAL_DAMAGE,
                                'params': {
                                    'target': TARGET_ENEMY,
                                    'damage': 3
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'justice-vuelo-agil',
        'aspect': CLASSIFICATION_JUSTICE,
        'order': 17029,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Vuelo ágil',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/events/17029.png',
                'traits': [
                    TRAIT_AERIAL,
                    TRAIT_THWART,
                ],
                'cost': 3,
                'resources': [
                    RESOURCE_MENTAL,
                ],
                'classification': CLASSIFICATION_JUSTICE,
                'paramsToPlay': {
                    'superhero.traits': TRAIT_AERIAL,
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [
                                LABEL_THWART,
                            ],
                            'effect': {
                                'type': EFFECT_ASSIGN_THREAT,
                                'params': {
                                    'target': TARGET_ALL_SCHEMES,
                                    'threat': 5,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        _id: 'justice-cortar-el-paso',
        aspect: CLASSIFICATION_JUSTICE,
        order: 18016,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Cortar el paso',
                set: CLASSIFICATION_JUSTICE,
                image: 'aspect/justice/events/18016.png',
                traits: [TRAIT_THWART],
                cost: 2,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_JUSTICE,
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
                                                target: TARGET_MAIN_SCHEME,
                                                threat: 3,
                                            },
                                        },
                                        {
                                            type: EFFECT_DO_IF,
                                            params: {
                                                condition: {
                                                    'playCardEffect.isFirstCardThisRound': true,
                                                },
                                                effect: {
                                                    type: EFFECT_DELAYED,
                                                    params: {
                                                        target: TARGET_EFFECT_PLAY_CARD,
                                                        effect: {
                                                            type: EFFECT_RETURN_HAND,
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
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        _id: 'justice-punto-de-inflexion',
        aspect: CLASSIFICATION_JUSTICE,
        order: 18029,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Punto de inflexión',
                set: CLASSIFICATION_JUSTICE,
                image: 'aspect/justice/events/18029.png',
                traits: [TRAIT_ATTACK],
                cost: 2,
                resources: [RESOURCE_PHYSICAL],
                classification: CLASSIFICATION_JUSTICE,
                abilities: [
                    {
                        type: ABILITY_HERO_ACTION,
                        params: {
                            labels: [LABEL_ATTACK],
                            effect: {
                                type: EFFECT_DO_IF,
                                params: {
                                    target: TARGET_VILLAIN,
                                    condition: {
                                        'player.scenarioZone.currentScheme.currentSide.threat': 0,
                                    },
                                    effect: {
                                        type: EFFECT_DEAL_DAMAGE,
                                        params: {
                                            target: TARGET_VILLAIN,
                                            damage: 5,
                                        },
                                    },
                                    effectNot: {
                                        type: EFFECT_DEAL_DAMAGE,
                                        params: {
                                            target: TARGET_VILLAIN,
                                            damage: 2,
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
    {
        _id: 'justice-espabila',
        aspect: CLASSIFICATION_JUSTICE,
        order: 19031,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: '¡Espabila!',
                set: CLASSIFICATION_JUSTICE,
                image: 'aspect/justice/events/19031.png',
                cost: 1,
                resources: [RESOURCE_ENERGY],
                classification: CLASSIFICATION_JUSTICE,
                paramsToPlay: {
                    'superhero.traits': TRAIT_GUARDIAN,
                },
                abilities: [
                    {
                        type: ABILITY_HERO_ACTION,
                        params: {
                            effect: {
                                type: EFFECT_CHAINED,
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
                                            type: EFFECT_CONFUSE,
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
        },
    },
    {
        _id: 'justice-tactica-intimidatoria',
        aspect: CLASSIFICATION_JUSTICE,
        order: 20012,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Táctica intimidatoria',
                set: CLASSIFICATION_JUSTICE,
                image: 'aspect/justice/events/20012.png',
                traits: [TRAIT_ATTACK],
                cost: 1,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_JUSTICE,
                abilities: [
                    {
                        type: ABILITY_HERO_ACTION,
                        params: {
                            labels: [LABEL_ATTACK],
                            effect: {
                                type: EFFECT_DEAL_DAMAGE,
                                params: {
                                    target: TARGET_ENEMY,
                                    condition: {isConfused: true},
                                    damage: 3,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        _id: 'justice-entrada-espectacular',
        aspect: CLASSIFICATION_JUSTICE,
        order: 20013,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Entrada espectacular',
                set: CLASSIFICATION_JUSTICE,
                image: 'aspect/justice/events/20013.png',
                traits: [TRAIT_SKILL],
                cost: 1,
                resources: [RESOURCE_PHYSICAL],
                classification: CLASSIFICATION_JUSTICE,
                abilities: [
                    {
                        type: ABILITY_HERO_INTERRUPT,
                        params: {
                            trigger: TRIGGER_YOU_BASIC_THWART,
                            effect: {
                                type: EFFECT_CHAINED,
                                params: {
                                    effects: [
                                        {
                                            type: EFFECT_MODIFY_THWART_VALUE,
                                            params: {
                                                target: TARGET_EFFECT,
                                                count: 2,
                                            },
                                        },
                                        {
                                            type: EFFECT_DELAYED,
                                            params: {
                                                target: TARGET_EFFECT,
                                                effect: {
                                                    type: EFFECT_DO_IF,
                                                    params: {
                                                        condition: {
                                                            'effect.selectedTarget.threat': 0,
                                                        },
                                                        effect: {
                                                            type: EFFECT_HEAL,
                                                            params: {
                                                                target: TARGET_YOUR_HERO,
                                                                damage: 2,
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
        },
    },
    {
        _id: 'justice-tribunal-viviente',
        aspect: CLASSIFICATION_JUSTICE,
        order: 21048,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Tribunal Viviente',
                set: CLASSIFICATION_JUSTICE,
                image: 'aspect/justice/events/21048.png',
                traits: [TRAIT_COSMIC_ENTITY],
                unique: true,
                cost: 2,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_JUSTICE,
                abilities: [
                    {
                        type: ABILITY_ACTION,
                        params: {
                            effect: {
                                type: EFFECT_MOVE_TO_DECK,
                                params: {
                                    target: TARGET_ENCOUNTER_DECK,
                                },
                            },
                        },
                    },
                    {
                        type: ABILITY_WHEN_REVEALED,
                        params: {
                            uncancellable: true,
                            effect: {
                                type: EFFECT_CHAINED,
                                params: {
                                    effects: [
                                        {
                                            type: EFFECT_REMOVE_THREAT,
                                            params: {
                                                target: TARGET_MAIN_SCHEME,
                                                threat: 2,
                                            },
                                        },
                                        {
                                            type: EFFECT_REMOVE_CARD,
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
    {
        _id: 'justice-zona-de-silencio',
        aspect: CLASSIFICATION_JUSTICE,
        order: 21050,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Zona de silencio',
                set: CLASSIFICATION_JUSTICE,
                image: 'aspect/justice/events/21050.png',
                traits: [TRAIT_SPELL, TRAIT_THWART],
                cost: 1,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_JUSTICE,
                paramsToPlay: {
                    'superhero.traits': TRAIT_MYSTIC,
                },
                maximum: {
                    count: 1,
                    target: TARGET_DECK,
                },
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
                                                target: TARGET_SCHEME,
                                                threat: 0,
                                                paramsCalc: {
                                                    target: 'effects.0.cards',
                                                    formula: CALC_COUNT,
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
        },
    },
];
