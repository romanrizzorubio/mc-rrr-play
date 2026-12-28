import {
    CLASSIFICATION_BASIC,
    ABILITY_ACTION,
    ABILITY_HERO_ACTION,
    ABILITY_HERO_INTERRUPT,
    ABILITY_CONSTANT,
    ABILITY_HERO_RESOURCE,
    ABILITY_HERO_RESPONSE,
    ABILITY_INTERRUPT,
    ABILITY_RESOURCE,
    CALC_SUM,
    CARD_TYPE_UPGRADE,
    EFFECT_CHAINED,
    EFFECT_ADD_TRAIT,
    EFFECT_CANCEL_BOOST_ABILITY,
    EFFECT_COUNT_BOOST_ICONS,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_GAME,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DRAW_CARD,
    EFFECT_EXHAUST,
    EFFECT_MODIFY_HIT_POINTS,
    EFFECT_MODIFY_HAND_SIZE,
    EFFECT_MODIFY_COST,
    EFFECT_MODIFY_MAX_RESTRICTED,
    EFFECT_MODIFY_RECOVERY_VALUE,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_LASTING,
    EFFECT_MAY,
    EFFECT_PREVENT_DAMAGE,
    EFFECT_SIMULTANEOUS,
    EFFECT_REMOVE_COUNTER,
    EFFECT_READY,
    EFFECT_RESOLVE_CARDS_IN_ORDER,
    EFFECT_SPEND,
    LABEL_ATTACK,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    TARGET_ATTACHED,
    TARGET_CARD,
    TARGET_ANY_PLAYER,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_FRIENDLY_CHARACTER,
    TARGET_PARENT,
    TARGET_PLAYER,
    TARGET_PHASE,
    TARGET_THIS,
    TARGET_YOU,
    TARGET_YOUR_SUPERHERO,
    TARGET_YOUR_HERO,
    TIME_PHASE,
    TRAIT_AVENGER,
    TRAIT_ARMOR,
    TRAIT_CONDITION,
    TRAIT_GUARDIAN,
    TRAIT_PREPARATION,
    TRAIT_SKILL,
    TRAIT_SPY,
    TRAIT_SUPERPOWER,
    TRAIT_TACTIC,
    TRAIT_TECH,
    TRAIT_TITLE,
    TRAIT_WEAPON,
    TRAIT_MYSTIC,
    TRAIT_ITEM,
    TRIGGER_CHARACTER_GET_HIT_POINTS,
    TRIGGER_BOOST_REVEALED,
    TRIGGER_CONDITION_GET_TRAITS,
    TRIGGER_YOUR_HERO_GET_HIT_POINTS,
    TRIGGER_GET_HAND_SIZE,
    TRIGGER_YOUR_ALTEREGO_GET_RECOVERY,
    TRIGGER_SURGE,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
    TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
    TRIGGER_YOU_PLAY_CARD,
} from 'mc-shared';

export default [
    {
        '_id': 'basic-tenacity',
        'classification': 'basic',
        'order': 10,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Tenacidad',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/01093.png',
                'traits': [
                    TRAIT_CONDITION
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'basic',
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'arrow': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_CARD,
                                    'effects': [
                                        {
                                            'type': EFFECT_SPEND,
                                            'params': {
                                                'resources': [
                                                    RESOURCE_PHYSICAL
                                                ]
                                            }
                                        },
                                        {
                                            'type': EFFECT_DISCARD_GAME,
                                            'params': {
                                                'target': TARGET_CARD
                                            }
                                        }
                                    ]
                                }
                            },
                            'effect': {
                                'type': EFFECT_READY,
                                'params': {
                                    'target': TARGET_PLAYER
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'basic-honorary-avenger',
        'classification': 'basic',
        'order': 20,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Vengador honorario',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/03025.png',
                'traits': [
                    TRAIT_TITLE
                ],
                'cost': 0,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'basic',
                'attach': TARGET_FRIENDLY_CHARACTER,
                'maxAttach': 1,
                'paramsToPlay': {
                    'traits': TRAIT_AVENGER
                },
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_CHARACTER_GET_HIT_POINTS,
                            'effect': {
                                'type': EFFECT_MODIFY_HIT_POINTS,
                                'params': {
                                    'target': TARGET_ATTACHED,
                                    'count': 1
                                }
                            }
                        }
                    },
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_CONDITION_GET_TRAITS,
                            'effect': {
                                'type': EFFECT_ADD_TRAIT,
                                'params': {
                                    'target': TARGET_ATTACHED,
                                    'trait': TRAIT_AVENGER
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'basic-enhanced-awareness',
        'classification': 'basic',
        'order': 21,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Consciencia mejorada',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/03034.png',
                'traits': [
                    TRAIT_CONDITION
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'basic',
                'keywords': {
                    'uses': 3
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_RESOURCE,
                        'params': {
                            'resource': RESOURCE_MENTAL,
                            'arrow': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_THIS,
                                    'effects': [
                                        {
                                            'type': EFFECT_EXHAUST,
                                            'params': {
                                                'target': TARGET_THIS
                                            }
                                        },
                                        {
                                            'type': EFFECT_REMOVE_COUNTER,
                                            'params': {
                                                'target': TARGET_THIS,
                                                'count': 1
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
        '_id': 'basic-aguante',
        'classification': 'basic',
        'order': 30,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Aguante',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/05023.png',
                'traits': [
                    TRAIT_CONDITION
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'basic',
                'controllerTarget': TARGET_ANY_PLAYER,
                'maximum': {
                    'count': 1,
                    'target': TARGET_PLAYER
                },
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_YOUR_HERO_GET_HIT_POINTS,
                            'effect': {
                                'type': EFFECT_MODIFY_HIT_POINTS,
                                'params': {
                                    'target': TARGET_YOUR_SUPERHERO,
                                    'count': 3
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'basic-reflejos-mejorados',
        'classification': 'basic',
        'order': 31,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Reflejos mejorados',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/05024.png',
                'traits': [
                    TRAIT_CONDITION
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'basic',
                'keywords': {
                    'uses': 3
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_RESOURCE,
                        'params': {
                            'resource': RESOURCE_ENERGY,
                            'arrow': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_THIS,
                                    'effects': [
                                        {
                                            'type': EFFECT_EXHAUST,
                                            'params': {
                                                'target': TARGET_THIS
                                            }
                                        },
                                        {
                                            'type': EFFECT_REMOVE_COUNTER,
                                            'params': {
                                                'target': TARGET_THIS,
                                                'count': 1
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
        '_id': 'basic-tomarse-un-respiro',
        'classification': 'basic',
        'order': 32,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Tomarse un respiro',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/05033.png',
                'traits': [
                    TRAIT_CONDITION
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'basic',
                'controllerTarget': TARGET_ANY_PLAYER,
                'maximum': {
                    'count': 1,
                    'target': TARGET_PLAYER
                },
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_YOUR_ALTEREGO_GET_RECOVERY,
                            'effect': {
                                'type': EFFECT_MODIFY_RECOVERY_VALUE,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': 2
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
{
        '_id': 'basic-vigor-mejorado',
        'classification': 'basic',
        'order': 62,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Vigor mejorado',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/06034.png',
                'traits': [
                    TRAIT_CONDITION
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'basic',
                'keywords': {
                    'uses': 3
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_RESOURCE,
                        'params': {
                            'resource': RESOURCE_PHYSICAL,
                            'arrow': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_THIS,
                                    'effects': [
                                        {
                                            'type': EFFECT_EXHAUST,
                                            'params': {
                                                'target': TARGET_THIS
                                            }
                                        },
                                        {
                                            'type': EFFECT_REMOVE_COUNTER,
                                            'params': {
                                                'target': TARGET_THIS,
                                                'count': 1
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
        '_id': 'basic-objetivo-fijado',
        'classification': 'basic',
        'order': 63,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Objetivo fijado',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/08024.png',
                'traits': [
                    TRAIT_PREPARATION,
                    TRAIT_SKILL
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'basic',
                'maximum': {
                    'count': 1,
                    'target': TARGET_PLAYER
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_BOOST_REVEALED,
                            'condition': {
                                'effect.hasBoostAbility': true
                            },
                            'arrow': {
                                'type': EFFECT_DISCARD_GAME,
                                'params': {
                                    'target': TARGET_THIS
                                }
                            },
                            'effect': {
                                'type': EFFECT_CANCEL_BOOST_ABILITY,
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
        '_id': 'basic-espionaje',
        'classification': 'basic',
        'order': 64,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Espionaje',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/08033.png',
                'traits': [
                    TRAIT_PREPARATION,
                    TRAIT_SKILL
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'basic',
                'paramsToPlay': {
                    'friends.*.traits': TRAIT_SPY
                },
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_SURGE,
                            'arrow': {
                                'type': EFFECT_DISCARD_GAME,
                                'params': {
                                    'target': TARGET_THIS
                                }
                            },
                            'effect': {
                                'type': EFFECT_DRAW_CARD,
                                'params': {
                                    'target': TARGET_YOU,
                                    'count': 2
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'basic-el-hechicero-supremo',
        'classification': 'basic',
        'order': 90,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'El Hechicero Supremo',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/09026.png',
                'unique': true,
                'traits': [
                    TRAIT_TITLE
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'basic',
                'paramsToPlay': {
                    'traits': TRAIT_MYSTIC
                },
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_GET_HAND_SIZE,
                            'triggerParams': {
                                'target': TARGET_YOUR_HERO
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_HAND_SIZE,
                                'params': {
                                    'target': TARGET_YOUR_HERO,
                                    'count': 1
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'basic-ingenio',
        'classification': 'basic',
        'order': 91,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Ingenio',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/10032.png',
                'traits': [
                    TRAIT_SKILL
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_WILD
                ],
                'classification': 'basic',
                'abilities': [
                    {
                        'type': ABILITY_RESOURCE,
                        'params': {
                            'resource': RESOURCE_WILD,
                            'arrow': {
                                'type': EFFECT_DISCARD_GAME,
                                'params': {
                                    'target': TARGET_THIS
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'basic-descarga-adrenalina',
        'classification': 'basic',
        'order': 140,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Descarga de adrenalina',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/14022.png',
                'traits': [TRAIT_CONDITION],
                'cost': 1,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_BASIC,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'arrow': {
                                'type': EFFECT_DISCARD_GAME,
                                'params': {
                                    'target': TARGET_THIS,
                                },
                            },
                            'effect': {
                                'type': EFFECT_MAY,
                                'params': {
                                    'requiresPrePlayConfirmation': true,
                                    'title': '¿Quieres descartar Descarga de adrenalina para recibir +1 ATQ?',
                                    'effect': {
                                        'type': EFFECT_LASTING,
                                        'params': {
                                            'target': TARGET_YOUR_HERO,
                                            'until': TIME_PHASE,
                                            'effect': {
                                                'type': EFFECT_MODIFY_ATTACK_VALUE,
                                                'params': {
                                                    'target': TARGET_YOUR_HERO,
                                                    'count': 1,
                                                },
                                            },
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
        '_id': 'basic-deber-civico',
        'classification': 'basic',
        'order': 141,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Deber cívico',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/14023.png',
                'traits': [TRAIT_TACTIC],
                'cost': 1,
                'resources': [RESOURCE_MENTAL],
                'classification': CLASSIFICATION_BASIC,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'arrow': {
                                'type': EFFECT_DISCARD_GAME,
                                'params': {
                                    'target': TARGET_THIS,
                                },
                            },
                            'effect': {
                                'type': EFFECT_MAY,
                                'params': {
                                    'requiresPrePlayConfirmation': true,
                                    'title': '¿Quieres descartar Deber cívico para recibir +1 INT?',
                                    'effect': {
                                        'type': EFFECT_LASTING,
                                        'params': {
                                            'target': TARGET_YOUR_HERO,
                                            'until': TIME_PHASE,
                                            'effect': {
                                                'type': EFFECT_MODIFY_THWART_VALUE,
                                                'params': {
                                                    'target': TARGET_YOUR_HERO,
                                                    'count': 1,
                                                },
                                            },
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
        '_id': 'basic-concentracion-eficaz',
        'classification': 'basic',
        'order': 16024,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Concentración eficaz',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/16024.png',
                'traits': [TRAIT_SKILL],
                'cost': 1,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_BASIC,
                'maximum': {
                    'count': 1,
                    'target': TARGET_PLAYER,
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'arrow': {
                                'type': EFFECT_EXHAUST,
                                'params': {
                                    'target': TARGET_THIS,
                                },
                            },
                            'effect': {
                                'type': EFFECT_LASTING,
                                'params': {
                                    'target': TARGET_YOU,
                                    'until': TIME_PHASE,
                                    'triggerType': TRIGGER_YOU_PLAY_CARD,
                                    'limit': {
                                        'count': 1,
                                        'target': TARGET_PHASE,
                                    },
                                    'condition': {
                                        'effect.card.traits': TRAIT_SUPERPOWER,
                                    },
                                    'hideDialog': true,
                                    'effect': {
                                        'type': EFFECT_MODIFY_COST,
                                        'params': {
                                            'target': TARGET_EFFECT,
                                            'count': -1,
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
        '_id': 'basic-botas-impulsoras',
        'classification': CLASSIFICATION_BASIC,
        'order': 16052,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Botas impulsoras',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/16052.png',
                'traits': [TRAIT_ARMOR, TRAIT_TECH],
                'cost': 1,
                'resources': [RESOURCE_MENTAL],
                'classification': CLASSIFICATION_BASIC,
                'paramsToPlay': {
                    'superhero.currentSide.traits': TRAIT_GUARDIAN,
                },
                'maximum': {
                    'count': 1,
                    'target': TARGET_PLAYER,
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
                            'triggerParams': {
                                'target': TARGET_YOUR_SUPERHERO,
                            },
                            'condition': {
                                'effect.isAttack': true,
                            },
                            'arrow': {
                                'type': EFFECT_SIMULTANEOUS,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_EXHAUST,
                                            'params': {
                                                'target': TARGET_THIS,
                                            },
                                        },
                                        {
                                            'type': EFFECT_DISCARD_FROM_DECK,
                                            'params': {
                                                'target': TARGET_YOU,
                                                'count': 1,
                                            },
                                        },
                                    ],
                                },
                            },
                            'effect': {
                                'type': EFFECT_PREVENT_DAMAGE,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'damage': 1,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        '_id': 'basic-granada-de-pulsos',
        'classification': CLASSIFICATION_BASIC,
        'order': 17023,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Granada de pulsos',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/17023.png',
                'traits': [TRAIT_WEAPON],
                'cost': 2,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_BASIC,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [LABEL_ATTACK],
                            'arrow': {
                                'type': EFFECT_DISCARD_GAME,
                                'params': {
                                    'target': TARGET_THIS,
                                },
                            },
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_ENEMY,
                                    'effects': [
                                        {
                                            'type': EFFECT_DISCARD_FROM_DECK,
                                            'params': {
                                                'target': TARGET_ENCOUNTER_DECK,
                                                'count': 2,
                                            },
                                        },
                                        {
                                            'type': EFFECT_RESOLVE_CARDS_IN_ORDER,
                                            'params': {
                                                'cards': 'effects.0.cards',
                                                'chooseOrder': false,
                                                'effectDefinition': {
                                                    'type': EFFECT_COUNT_BOOST_ICONS,
                                                    'params': {
                                                        'card': 'card',
                                                        'showDialog': false,
                                                    },
                                                },
                                            },
                                        },
                                        {
                                            'type': EFFECT_DEAL_DAMAGE,
                                            'params': {
                                                'target': TARGET_PARENT,
                                                'isAttack': true,
                                                'paramsCalc': {
                                                    'target': 'effects.1.results',
                                                    'formula': CALC_SUM,
                                                    'property': 'value',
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
        '_id': 'basic-pistolera-de-cinto',
        'classification': 'basic',
        'order': 20021,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Pistolera de cinto',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/20021.png',
                'traits': [TRAIT_ITEM],
                'cost': 0,
                'resources': [RESOURCE_PHYSICAL],
                'classification': CLASSIFICATION_BASIC,
                'controllerTarget': TARGET_ANY_PLAYER,
                'maximum': {
                    'count': 1,
                    'target': TARGET_PLAYER,
                },
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'hideDialog': true,
                            'trigger': TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
                            'effect': {
                                'type': EFFECT_MODIFY_MAX_RESTRICTED,
                                'params': {
                                    'count': 1,
                                    'requiredTraits': [TRAIT_WEAPON],
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        '_id': 'basic-pistola-de-plasma',
        'classification': 'basic',
        'order': 20022,
        'card': {
            'type': CARD_TYPE_UPGRADE,
            'params': {
                'name': 'Pistola de plasma',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/upgrades/20022.png',
                'traits': [TRAIT_TECH, TRAIT_WEAPON],
                'cost': 2,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_BASIC,
                'keywords': {
                    'restricted': true,
                    'uses': 3,
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'name': 'Disparar',
                            'arrow': {
                                'type': EFFECT_SIMULTANEOUS,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_EXHAUST,
                                            'params': {
                                                'target': TARGET_THIS,
                                            },
                                        },
                                        {
                                            'type': EFFECT_REMOVE_COUNTER,
                                            'params': {
                                                'target': TARGET_THIS,
                                                'count': 1,
                                            },
                                        },
                                    ],
                                },
                            },
                            'effect': {
                                'type': EFFECT_DEAL_DAMAGE,
                                'params': {
                                    'target': TARGET_ENEMY,
                                    'damage': 1,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        _id: 'basic-en-pie-de-guerra',
        classification: CLASSIFICATION_BASIC,
        order: 21022,
        card: {
            type: CARD_TYPE_UPGRADE,
            params: {
                name: 'En pie de guerra',
                set: CLASSIFICATION_BASIC,
                image: 'aspect/basic/resources/21022.png',
                traits: [TRAIT_CONDITION],
                cost: 1,
                resources: [RESOURCE_ENERGY],
                classification: CLASSIFICATION_BASIC,
                controllerTarget: TARGET_ANY_PLAYER,
                maximum: {
                    count: 1,
                    target: TARGET_PLAYER,
                },
                abilities: [
                    {
                        type: ABILITY_HERO_RESPONSE,
                        params: {
                            trigger: TRIGGER_YOUR_SUPERHERO_FLIPS,
                            arrow: {
                                type: EFFECT_DISCARD_GAME,
                                params: {target: TARGET_THIS},
                            },
                            effect: {
                                type: EFFECT_READY,
                                params: {target: TARGET_YOUR_HERO},
                            },
                        },
                    },
                ],
            },
        },
    },
];
