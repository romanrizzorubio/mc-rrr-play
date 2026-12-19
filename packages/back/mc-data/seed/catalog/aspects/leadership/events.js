import {
    CLASSIFICATION_LEADERSHIP,
    ABILITY_ACTION,
    ABILITY_HERO_ACTION,
    ABILITY_HERO_INTERRUPT,
    ABILITY_HERO_RESPONSE,
    ABILITY_WHEN_REVEALED,
    CALC_ALL,
    CALC_ATTACK,
    CALC_COUNT,
    CALC_STAGE,
    CALC_TRAITS_COUNT,
    CARD_TYPE_ALLY,
    CARD_TYPE_EVENT,
    EFFECT_CHAINED,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DRAW_CARD,
    EFFECT_DELAYED,
    EFFECT_DISCARD_GAME,
    EFFECT_DISCARD_UNTIL,
    EFFECT_EXHAUST,
    EFFECT_HEAL,
    EFFECT_LASTING,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_COST,
    EFFECT_MODIFY_DEFENSE_VALUE,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_MOVE_TO_HAND,
    EFFECT_MOVE_TO_DECK,
    EFFECT_REMOVE_CARD,
    EFFECT_PAY_PRINTED_COST,
    EFFECT_PUT_PLAY,
    EFFECT_READY,
    EFFECT_SEARCH_CARDS,
    EFFECT_SIMULTANEOUS,
    EFFECT_TOUGH,
    LABEL_ATTACK,
    PLACE_DISCARD_PILE,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_ALLY,
    TARGET_ALLY_YOU_CONTROL,
    TARGET_HERO,
    TARGET_ALL_CHARACTERS_YOU_CONTROL,
    TARGET_ALL_ALLIES_YOU_CONTROL,
    TARGET_ALL_PLAYERS,
    TARGET_ALL_FRIENDLY_CHARACTERS,
    TARGET_ANY_PLAYER,
    TARGET_PARENT,
    TARGET_PHASE,
    TARGET_SELECTED_PLAYER_CHARACTERS,
    TARGET_ROUND,
    TARGET_EFFECT,
    TARGET_ENEMY,
    TARGET_ENCOUNTER_DECK,
    TARGET_DECK,
    TARGET_SOURCE,
    TARGET_YOU,
    TARGET_VILLAIN,
    TARGET_SCENARIO,
    TARGET_YOUR_HERO,
    TARGET_THIS,
    TIME_PHASE,
    TIME_ROUND,
    TRAIT_AVENGER,
    TRAIT_ATTACK,
    TRAIT_AERIAL,
    TRAIT_TACTIC,
    TRAIT_GUARDIAN,
    TRAIT_COSMIC_ENTITY,
    TRAIT_MYSTIC,
    TRAIT_SPELL,
    TRIGGER_END_PLAY_CARD,
    TRIGGER_PHASE_ENDS,
    TRIGGER_PLAY_CARD,
    TRIGGER_YOU_BASIC_ATTACK,
    TRIGGER_YOU_BASIC_THWART,
    TRIGGER_YOU_ALLY_ATTACK,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
} from 'mc-shared';

export default [
    {
        '_id': 'leadership-bienvenido-a-bordo',
        'aspect': CLASSIFICATION_LEADERSHIP,
        'order': 20027,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Bienvenido a bordo',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/20027.png',
                'cost': 0,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'paramsToPlay': {
                    'superhero.traits': TRAIT_GUARDIAN,
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'maximum': {
                                'count': 1,
                                'target': TARGET_ROUND,
                            },
                            'effect': {
                                'type': EFFECT_LASTING,
                                'params': {
                                    'target': TARGET_YOU,
                                    'until': [
                                        TRIGGER_END_PLAY_CARD,
                                        TRIGGER_PHASE_ENDS,
                                    ],
                                    'triggerType': TRIGGER_PLAY_CARD,
                                    'limit': {
                                        'count': 1,
                                        'target': TARGET_PHASE,
                                    },
                                    'condition': {
                                        'effect.card.isAlly': true,
                                    },
                                    'hideDialog': true,
                                    'effect': {
                                        'type': EFFECT_MODIFY_COST,
                                        'params': {
                                            'target': TARGET_EFFECT,
                                            'cardType': CARD_TYPE_ALLY,
                                            'count': -2,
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
        '_id': 'leadership-hacer-la-llamada',
        'aspect': 'leadership',
        'order': 3,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Hacer la llamada',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/01071.png',
                'cost': 0,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_PUT_PLAY,
                                'params': {}
                            },
                            'arrow': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'outputParams': [
                                        'selectedCard',
                                        'playCardEffect'
                                    ],
                                    'effects': [
                                        {
                                            'type': EFFECT_SEARCH_CARDS,
                                            'params': {
                                                'locations': [
                                                    PLACE_DISCARD_PILE
                                                ],
                                                'players': TARGET_ALL_PLAYERS,
                                                'filter': {
                                                    'type': CARD_TYPE_ALLY
                                                },
                                                'title': 'Elige un Aliado de una pila de descartes',
                                                'requireMatch': true,
                                                'showCancel': true
                                            }
                                        },
                                        {
                                            'type': EFFECT_PAY_PRINTED_COST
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
        '_id': 'leadership-liderar-en-vanguardia',
        'aspect': 'leadership',
        'order': 4,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Liderar en vanguardia',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/01070.png',
                'traits': [
                    TRAIT_TACTIC
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_LASTING,
                                'params': {
                                    'target': TARGET_ANY_PLAYER,
                                    'until': TIME_PHASE,
                                    'effect': {
                                        'type': EFFECT_SIMULTANEOUS,
                                        'params': {
                                            'target': TARGET_ANY_PLAYER,
                                            'effects': [
                                                {
                                                    'type': EFFECT_MODIFY_THWART_VALUE,
                                                    'params': {
                                                        'target': TARGET_SELECTED_PLAYER_CHARACTERS,
                                                        'count': 1,
                                                    }
                                                },
                                                {
                                                    'type': EFFECT_MODIFY_ATTACK_VALUE,
                                                    'params': {
                                                        'target': TARGET_SELECTED_PLAYER_CHARACTERS,
                                                        'count': 1,
                                                    }
                                                }
                                            ]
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
        '_id': 'leadership-preparacion',
        'aspect': 'leadership',
        'order': 8,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Preparación',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/01069.png',
                'cost': 0,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_READY,
                                'params': {
                                    'target': TARGET_ALLY
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'leadership-pedir-ayuda',
        'aspect': 'leadership',
        'order': 15,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Pedir ayuda',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/12015.png',
                'cost': 0,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_DISCARD_UNTIL,
                                'params': {
                                    'target': TARGET_YOU,
                                    'condition': {
                                        'isAlly': true,
                                        'traits': TRAIT_AVENGER
                                    },
                                    'showDiscardedCards': true,
                                    'thenEffect': {
                                        'type': EFFECT_MOVE_TO_HAND,
                                        'params': {
                                            'target': TARGET_SOURCE,
                                            'source': 'selectedCards'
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
        '_id': 'leadership-aplomo',
        'aspect': 'leadership',
        'order': 16,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Aplomo',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/12016.png',
                'cost': 0,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'abilities': [
                    {
                        'type': ABILITY_HERO_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_YOUR_SUPERHERO_FLIPS,
                            'effect': {
                                'type': EFFECT_LASTING,
                                'params': {
                                    'target': TARGET_YOUR_HERO,
                                    'until': TIME_ROUND,
                                    'effect': {
                                        'type': EFFECT_SIMULTANEOUS,
                                        'params': {
                                            'target': TARGET_YOUR_HERO,
                                            'effects': [
                                                {
                                                    'type': EFFECT_MODIFY_THWART_VALUE,
                                                    'params': {
                                                        'target': TARGET_YOUR_HERO,
                                                        'count': 1
                                                    }
                                                },
                                                {
                                                    'type': EFFECT_MODIFY_ATTACK_VALUE,
                                                    'params': {
                                                        'target': TARGET_YOUR_HERO,
                                                        'count': 1
                                                    }
                                                },
                                                {
                                                    'type': EFFECT_MODIFY_DEFENSE_VALUE,
                                                    'params': {
                                                        'target': TARGET_YOUR_HERO,
                                                        'count': 1
                                                    }
                                                }
                                            ]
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
        '_id': 'leadership-avengers-assemble',
        'aspect': 'leadership',
        'order': 20,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': '¡Vengadores, reuníos!',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/03015.png',
                'cost': 4,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'maximum': {
                                'count': 1,
                                'target': TARGET_ROUND
                            },
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_READY,
                                            'params': {
                                                'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                'condition': {
                                                    'traits': TRAIT_AVENGER
                                                }
                                            }
                                        },
                                        {
                                            'type': EFFECT_LASTING,
                                            'params': {
                                                'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                'condition': {
                                                    'traits': TRAIT_AVENGER
                                                },
                                                'until': TIME_PHASE,
                                                'effect': {
                                                    'type': EFFECT_SIMULTANEOUS,
                                                    'params': {
                                                        'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                        'effects': [
                                                            {
                                                                'type': EFFECT_MODIFY_THWART_VALUE,
                                                                'params': {
                                                                    'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                                    'count': 1
                                                                }
                                                            },
                                                            {
                                                                'type': EFFECT_MODIFY_ATTACK_VALUE,
                                                                'params': {
                                                                    'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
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
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'leadership-superioridad-numerica',
        'aspect': 'leadership',
        'order': 21,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Superioridad numérica',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/03017.png',
                'cost': 0,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'arrow': {
                                'type': EFFECT_EXHAUST,
                                'params': {
                                    'target': TARGET_ALL_ALLIES_YOU_CONTROL,
                                    'selectUpTo': true
                                }
                            },
                            'effect': {
                                'type': EFFECT_DRAW_CARD,
                                'params': {
                                    'target': TARGET_YOU,
                                    'count': 0,
                                    'paramsCalc': {
                                        'target': 'effect.ability.arrow.cost.selectedTarget',
                                        'formula': CALC_COUNT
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
        '_id': 'leadership-moral-elevada',
        'aspect': 'leadership',
        'order': 30,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Moral elevada',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/05032.png',
                'cost': 1,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_LASTING,
                                'params': {
                                    'target': TARGET_HERO,
                                    'until': TIME_ROUND,
                                    'effect': {
                                        'type': EFFECT_SIMULTANEOUS,
                                        'params': {
                                            'target': TARGET_HERO,
                                            'effects': [
                                                {
                                                    'type': EFFECT_MODIFY_THWART_VALUE,
                                                    'params': {
                                                        'target': TARGET_HERO,
                                                        'count': 1
                                                    }
                                                },
                                                {
                                                    'type': EFFECT_MODIFY_ATTACK_VALUE,
                                                    'params': {
                                                        'target': TARGET_HERO,
                                                        'count': 1
                                                    }
                                                },
                                                {
                                                    'type': EFFECT_MODIFY_DEFENSE_VALUE,
                                                    'params': {
                                                        'target': TARGET_HERO,
                                                        'count': 1
                                                    }
                                                }
                                            ]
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
        '_id': 'leadership-listo-para-la-accion',
        'aspect': 'leadership',
        'order': 40,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Listo para la acción',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/04017.png',
                'traits': [
                    TRAIT_TACTIC
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_TOUGH,
                                'params': {
                                    'target': TARGET_ALLY_YOU_CONTROL
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
{
        '_id': 'leadership-trabajo-en-equipo',
        'aspect': 'leadership',
        'order': 60,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Trabajo en equipo',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/06032.png',
                'traits': [
                    TRAIT_TACTIC
                ],
                'cost': 0,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_HERO_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_YOU_BASIC_THWART,
                            'arrow': {
                                'type': EFFECT_EXHAUST,
                                'params': {
                                    'target': TARGET_ALLY_YOU_CONTROL
                                }
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_THWART_VALUE,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': 0,
                                    'paramsCalc': {
                                        'target': 'effect.ability.arrow.cost.selectedTarget.thwart',
                                        'formula': CALC_ALL
                                    }
                                }
                            }
                        }
                    },
                    {
                        'type': ABILITY_HERO_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_YOU_BASIC_ATTACK,
                            'arrow': {
                                'type': EFFECT_EXHAUST,
                                'params': {
                                    'target': TARGET_ALLY_YOU_CONTROL
                                }
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_ATTACK_VALUE,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': 0,
                                    'paramsCalc': {
                                        'target': 'effect.ability.arrow.cost.selectedTarget',
                                        'formula': CALC_ATTACK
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
        '_id': 'leadership-presencia-inspiradora',
        'aspect': 'leadership',
        'order': 100,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Presencia inspiradora',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/10030.png',
                'cost': 1,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'leadership',
                'paramsToPlay': {
                    'superhero.traits': TRAIT_AVENGER
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_SIMULTANEOUS,
                                'params': {
                                    'target': TARGET_ALLY,
                                    'effects': [
                                        {
                                            'type': EFFECT_HEAL,
                                            'params': {
                                                'target': TARGET_PARENT,
                                                'damage': 1
                                            }
                                        },
                                        {
                                            'type': EFFECT_READY,
                                            'params': {
                                                'target': TARGET_PARENT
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
        '_id': 'leadership-todos-para-uno',
        'aspect': 'leadership',
        'order': 130,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Todos para uno',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/13032.png',
                'traits': [
                    TRAIT_ATTACK
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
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
                                    'target': TARGET_ENEMY,
                                    'effects': [
                                        {
                                            'type': EFFECT_EXHAUST,
                                            'params': {
                                                'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                'condition': {
                                                    'traits': TRAIT_AVENGER
                                                },
                                                'multipleTarget': true,
                                                'selectUpTo': true
                                            }
                                        },
                                        {
                                            'type': EFFECT_DEAL_DAMAGE,
                                            'params': {
                                                'target': TARGET_ENEMY,
                                                'damage': 3,
                                                'additionalDamageCalc': {
                                                    'target': 'effects.0.selectedTarget',
                                                    'formula': CALC_COUNT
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
        '_id': 'leadership-unidos-resistimos',
        'aspect': 'leadership',
        'order': 140,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Unidos resistimos',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/14031.png',
                'cost': 0,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'paramsToPlay': {
                    'superhero.traits': TRAIT_AVENGER
                },
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_HEAL,
                                'params': {
                                    'target': TARGET_ALL_FRIENDLY_CHARACTERS,
                                    'damage': 1,
                                    'multipleTarget': true,
                                    'selectUpTo': true,
                                    'targetCountCalc': {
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
        '_id': 'leadership-un-ultimo-asalto',
        'aspect': 'leadership',
        'order': 150,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Un último asalto',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/15029.png',
                'traits': [
                    TRAIT_TACTIC
                ],
                'cost': 0,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'abilities': [
                    {
                        'type': ABILITY_HERO_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_YOU_ALLY_ATTACK,
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_MODIFY_ATTACK_VALUE,
                                            'params': {
                                                'target': TARGET_EFFECT,
                                                'count': 3
                                            }
                                        },
                                        {
                                            'type': EFFECT_DELAYED,
                                            'params': {
                                                'target': TARGET_EFFECT,
                                                'effect': {
                                                    'type': EFFECT_DISCARD_GAME,
                                                    'params': {
                                                        'target': TARGET_SOURCE,
                                                        'source': 'effect.character'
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
        '_id': 'leadership-supremacia-aerea',
        'aspect': 'leadership',
        'order': 151,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Supremacía aérea',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/17014.png',
                'traits': [
                    TRAIT_AERIAL,
                    TRAIT_TACTIC
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'effect': {
                                'type': EFFECT_DEAL_DAMAGE,
                                'params': {
                                    'target': TARGET_ENEMY,
                                    'damage': 3,
                                    'multipleTarget': true,
                                    'selectUpTo': true,
                                    'targetCountCalc': {
                                        'target': 'player.friends',
                                        'formula': CALC_TRAITS_COUNT,
                                        'trait': TRAIT_AERIAL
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
        '_id': 'leadership-heroismo-suicida',
        'aspect': 'leadership',
        'order': 152,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Heroísmo suicida',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/17015.png',
                'cost': 2,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'maximum': {
                                'count': 1,
                                'target': TARGET_ROUND
                            },
                            'effect': {
                                'type': EFFECT_SIMULTANEOUS,
                                'params': {
                                    'target': TARGET_YOU,
                                    'effects': [
                                        {
                                            'type': EFFECT_LASTING,
                                            'params': {
                                                'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                'condition': {
                                                    'traits': TRAIT_GUARDIAN
                                                },
                                                'until': TIME_PHASE,
                                                'effect': {
                                                    'type': EFFECT_SIMULTANEOUS,
                                                    'params': {
                                                        'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                        'condition': {
                                                            'traits': TRAIT_GUARDIAN
                                                        },
                                                        'effects': [
                                                            {
                                                                'type': EFFECT_MODIFY_THWART_VALUE,
                                                                'params': {
                                                                    'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                                    'condition': {
                                                                        'traits': TRAIT_GUARDIAN
                                                                    },
                                                                    'count': 2
                                                                }
                                                            },
                                                            {
                                                                'type': EFFECT_MODIFY_ATTACK_VALUE,
                                                                'params': {
                                                                    'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                                    'condition': {
                                                                        'traits': TRAIT_GUARDIAN
                                                                    },
                                                                    'count': 2
                                                                }
                                                            }
                                                        ]
                                                    }
                                                }
                                            }
                                        },
                                        {
                                            'type': EFFECT_DELAYED,
                                            'params': {
                                                'target': TARGET_SCENARIO,
                                                'at': TRIGGER_PHASE_ENDS,
                                                'effect': {
                                                    'type': EFFECT_DEAL_DAMAGE,
                                                    'params': {
                                                        'target': TARGET_ALL_CHARACTERS_YOU_CONTROL,
                                                        'condition': {
                                                            'traits': TRAIT_GUARDIAN
                                                        },
                                                        'damage': 1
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
        '_id': 'leadership-ataque-masivo',
        'aspect': CLASSIFICATION_LEADERSHIP,
        'order': 21016,
        'card': {
            'type': CARD_TYPE_EVENT,
            'params': {
                'name': 'Ataque masivo',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/events/21016.png',
                'traits': [TRAIT_ATTACK],
                'cost': 3,
                'resources': [RESOURCE_PHYSICAL],
                'classification': CLASSIFICATION_LEADERSHIP,
                'abilities': [
                    {
                        'type': ABILITY_HERO_ACTION,
                        'params': {
                            'labels': [LABEL_ATTACK],
                            'arrow': {
                                'type': EFFECT_EXHAUST,
                                'params': {
                                    'target': TARGET_ALL_ALLIES_YOU_CONTROL,
                                    'condition': {
                                        'sharedTraitsWith': TARGET_YOUR_HERO,
                                    },
                                    'multipleTarget': true,
                                    'selectCount': 3,
                                },
                            },
                            'effect': {
                                'type': EFFECT_DEAL_DAMAGE,
                                'params': {
                                    'target': TARGET_ENEMY,
                                    'damage': 0,
                                    'paramsCalc': {
                                        'target': 'effect.ability.arrow.cost.selectedTarget',
                                        'formula': CALC_ATTACK,
                                    },
                                    'additionalDamageCalc': {
                                        'target': 'player.superhero',
                                        'formula': CALC_ATTACK,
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
        _id: 'leadership-eternidad',
        aspect: CLASSIFICATION_LEADERSHIP,
        order: 21054,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Eternidad',
                set: CLASSIFICATION_LEADERSHIP,
                image: 'aspect/leadership/events/21054.png',
                traits: [TRAIT_COSMIC_ENTITY],
                unique: true,
                cost: 2,
                resources: [RESOURCE_ENERGY],
                classification: CLASSIFICATION_LEADERSHIP,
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
                                            type: EFFECT_DRAW_CARD,
                                            params: {
                                                target: TARGET_YOU,
                                                count: 1,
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
        _id: 'leadership-hechizo-de-convocacion',
        aspect: CLASSIFICATION_LEADERSHIP,
        order: 21055,
        card: {
            type: CARD_TYPE_EVENT,
            params: {
                name: 'Hechizo de convocación',
                set: CLASSIFICATION_LEADERSHIP,
                image: 'aspect/leadership/events/21055.png',
                traits: [TRAIT_SPELL],
                cost: 2,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_LEADERSHIP,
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
                            effect: {
                                type: EFFECT_DISCARD_UNTIL,
                                params: {
                                    target: TARGET_YOU,
                                    condition: {
                                        isAlly: true,
                                    },
                                    showDiscardedCards: true,
                                    thenEffect: {
                                        type: EFFECT_PUT_PLAY,
                                        params: {
                                            cardSource: 'selectedCard',
                                            controller: 'player',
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
];
