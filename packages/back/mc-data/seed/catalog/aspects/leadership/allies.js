import {
    CLASSIFICATION_LEADERSHIP,
    ABILITY_ACTION,
    ABILITY_CONSTANT,
    ABILITY_INTERRUPT,
    ABILITY_OPTION,
    ABILITY_RESPONSE,
    CARD_TYPE_ALLY,
    CARD_TYPE_EVENT,
    CARD_TYPE_TREACHERY,
    CALC_COUNT,
    CALC_COUNTERS,
    CALC_PRINTED_RESOURCES,
    CALC_STAGE,
    CALC_TRAITS_COUNT,
    EFFECT_ADD_ADDITIONAL_COST,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_DO_IF,
    EFFECT_CHOOSE_ABILITY,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DISCARD_GAME,
    EFFECT_DRAW_CARD,
    EFFECT_EXHAUST,
    EFFECT_HEAL,
    EFFECT_LASTING,
    EFFECT_MOVE_TO_HAND,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_COST,
    EFFECT_MODIFY_HIT_POINTS,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_PLACE_COUNTERS,
    EFFECT_REMOVE_THREAT,
    EFFECT_READY,
    EFFECT_REMOVE_COUNTER,
    EFFECT_SEARCH_CARDS,
    EFFECT_SELECT_DISCARD_CARD,
    EFFECT_SIMULTANEOUS,
    EFFECT_SPEND,
    EFFECT_LOOK_AT_TOP_CARDS,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    KEYWORD_TOUGHNESS,
    PLACE_DECK,
    TARGET_ALL_ENEMIES,
    TARGET_ALL_PLAYERS,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_FRIENDLY_CHARACTER,
    TARGET_HERO,
    TARGET_MAIN_SCHEME,
    TARGET_PARENT,
    TARGET_PHASE,
    TARGET_TRIGGERED_CARD,
    TARGET_THIS,
    TARGET_SOURCE,
    TARGET_SCHEME,
    TARGET_YOU,
    TARGET_VILLAIN,
    TIME_PHASE,
    TARGET_ROUND,
    TRAIT_AERIAL,
    TRAIT_AVENGER,
    TRAIT_DROID,
    TRAIT_GIANT,
    TRAIT_ASGARD,
    TRAIT_GUARDIAN,
    TRAIT_MYSTIC,
    TRAIT_SHIELD,
    TRIGGER_THIS_DEFEAT_MINION,
    TRIGGER_THIS_DEFEAT,
    TRIGGER_THIS_THWARTS,
    TRIGGER_CHARACTER_GET_HIT_POINTS,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_PLAY_CARD,
    TRIGGER_ABILITY_COST,
    TRIGGER_THIS_ATTACK,
    TRIGGER_THIS_GET_ATTACK,
    TRIGGER_THIS_GET_THWART,
    TRIGGER_THIS_END_PLAY_CARD,
    TRIGGER_THIS_PLAY_CARD,
} from 'mc-shared';

export default [
    {
        '_id': 'leadership-maria-hill',
        'aspect': 'leadership',
        'order': 0,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Maria Hill',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/01067.png',
                'traits': [
                    TRAIT_SHIELD
                ],
                'unique': true,
                'cost': 2,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'leadership',
                'thwart': 2,
                'attack': 1,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_DRAW_CARD,
                                'params': {
                                    'count': 1,
                                    'target': TARGET_ALL_PLAYERS
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'leadership-vision',
        'aspect': 'leadership',
        'order': 1,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Visión',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/01068.png',
                'traits': [
                    TRAIT_DROID,
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'leadership',
                'thwart': 1,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'name': 'Aumentar atributo',
                            'limit': {
                                'count': 1,
                                'target': TARGET_ROUND
                            },
                            'arrow': {
                                'type': EFFECT_SPEND,
                                'params': {
                                    'resources': [
                                        RESOURCE_ENERGY
                                    ]
                                }
                            },
                            'effect': {
                                'type': EFFECT_CHOOSE_ABILITY,
                                'params': {
                                    'options': [
                                        {
                                            'type': ABILITY_OPTION,
                                            'params': {
                                                'name': 'Recibe +2 de INT',
                                                'effect': {
                                                    'type': EFFECT_LASTING,
                                                    'params': {
                                                        'target': TARGET_THIS,
                                                        'until': TIME_PHASE,
                                                        'effect': {
                                                            'type': EFFECT_MODIFY_THWART_VALUE,
                                                            'params': {
                                                                'target': TARGET_THIS,
                                                                'count': 2
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        },
                                        {
                                            'type': ABILITY_OPTION,
                                            'params': {
                                                'name': 'Recibe +2 de ATQ',
                                                'effect': {
                                                    'type': EFFECT_LASTING,
                                                    'params': {
                                                        'target': TARGET_THIS,
                                                        'until': TIME_PHASE,
                                                        'effect': {
                                                            'type': EFFECT_MODIFY_ATTACK_VALUE,
                                                            'params': {
                                                                'target': TARGET_THIS,
                                                                'count': 2
                                                            }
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
        '_id': 'leadership-ojo-de-halcon',
        'aspect': 'leadership',
        'order': 2,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Ojo de Halcón',
                'subtitle': 'Clint Barton',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/01066.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'leadership',
                'thwart': 1,
                'attack': 1,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_PLACE_COUNTERS,
                                'params': {
                                    'counters': 4,
                                    'target': TARGET_THIS
                                }
                            }
                        }
                    },
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'triggerParams': {
                                'cardCondition': {
                                    'isMinion': true
                                }
                            },
                            'arrow': {
                                'type': EFFECT_REMOVE_COUNTER,
                                'params': {
                                    'count': 1,
                                    'target': TARGET_THIS
                                }
                            },
                            'effect': {
                                'type': EFFECT_DEAL_DAMAGE,
                                'params': {
                                    'damage': 2,
                                    'target': TARGET_TRIGGERED_CARD
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'leadership-ojo-de-halcon-kate-bishop',
        'aspect': 'leadership',
        'order': 3,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Ojo de Halcón',
                'subtitle': 'Kate Bishop',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/04011.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 2,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'leadership',
                'thwart': 1,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'name': 'Descarta una carta para infligir daño',
                            'arrow': {
                                'type': EFFECT_SIMULTANEOUS,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_EXHAUST,
                                            'params': {
                                                'target': TARGET_THIS
                                            }
                                        },
                                        {
                                            'type': EFFECT_SELECT_DISCARD_CARD,
                                            'params': {
                                                'target': TARGET_YOU,
                                                'count': 1,
                                                'title': 'Descarta una carta de tu mano'
                                            }
                                        }
                                    ]
                                }
                            },
                            'effect': {
                                'type': EFFECT_DEAL_DAMAGE,
                                'params': {
                                    'target': TARGET_ENEMY,
                                    'damage': 0,
                                    'paramsCalc': {
                                        'target': 'effect.ability.arrow.cost.effects.1.cards',
                                        'formula': CALC_PRINTED_RESOURCES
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
        _id: 'leadership-mayor-victoria',
        aspect: CLASSIFICATION_LEADERSHIP,
        order: 21053,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Mayor Victoria',
                subtitle: 'Vance Astro',
                set: CLASSIFICATION_LEADERSHIP,
                image: 'aspect/leadership/allies/21053.png',
                traits: [TRAIT_GUARDIAN],
                unique: true,
                cost: 2,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_LEADERSHIP,
                hitPoints: 2,
                attack: 1,
                attackConsequential: 1,
                thwart: 1,
                thwartConsequential: 1,
                abilities: [
                    {
                        type: ABILITY_INTERRUPT,
                        params: {
                            trigger: TRIGGER_THIS_DEFEAT,
                            effect: {
                                type: EFFECT_READY,
                                params: {
                                    target: TARGET_FRIENDLY_CHARACTER,
                                    condition: {
                                        traits: TRAIT_GUARDIAN,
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
        '_id': 'leadership-caballero-negro',
        'aspect': 'leadership',
        'order': 4,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Caballero Negro',
                'subtitle': 'Dane Whitman',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/04012.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'leadership',
                'thwart': 1,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_THIS_ATTACK,
                            'condition': {
                                'effect.ability.isBasic': true
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_ATTACK,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'modify': {
                                        'keywords': {
                                            'piercing': true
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
        '_id': 'leadership-goliat',
        'aspect': 'leadership',
        'order': 5,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Goliat',
                'subtitle': 'Bill Foster',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/04013.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'leadership',
                'attack': 1,
                'attackConsequential': 2,
                'thwart': 2,
                'thwartConsequential': 1,
                'hitPoints': 4,
                'keywords': {
                    [KEYWORD_TOUGHNESS]: true,
                },
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'name': 'Recibe +4 de ATQ y descarta a Goliat al final de la fase',
                            'maximum': {
                                'count': 1,
                                'target': TARGET_PHASE
                            },
                            'effect': {
                                'type': EFFECT_LASTING,
                                'params': {
                                    'target': TARGET_THIS,
                                    'until': TIME_PHASE,
                                    'effect': {
                                        'type': EFFECT_MODIFY_ATTACK_VALUE,
                                        'params': {
                                            'target': TARGET_THIS,
                                            'count': 4
                                        }
                                    },
                                    'endEffect': {
                                        'type': EFFECT_DISCARD_GAME,
                                        'params': {
                                            'target': TARGET_THIS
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
        '_id': 'leadership-usagente',
        'aspect': 'leadership',
        'order': 6,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'USAgente',
                'subtitle': 'John Walker',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/04014.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'leadership',
                'attack': 1,
                'attackConsequential': 1,
                'thwart': 1,
                'thwartConsequential': 1,
                'hitPoints': 5,
                'keywords': {
                    'retaliate': 1
                }
            }
        }
    },
    {
        '_id': 'leadership-falcon',
        'aspect': 'leadership',
        'order': 20,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Halcón',
                'subtitle': 'Sam Wilson',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/03011.png',
                'traits': [
                    TRAIT_AERIAL,
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'leadership',
                'thwart': 2,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_LOOK_AT_TOP_CARDS,
                                            'params': {
                                                'target': TARGET_ENCOUNTER_DECK,
                                                'count': 3,
                                                'filter': {
                                                    'type': CARD_TYPE_TREACHERY
                                                }
                                            }
                                        },
                                        {
                                            'type': EFFECT_REMOVE_THREAT,
                                            'params': {
                                                'target': TARGET_SCHEME,
                                                'threat': 0,
                                                'paramsCalc': {
                                                    'target': 'effects.0.matchingCards',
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
        '_id': 'leadership-squirrel-girl',
        'aspect': 'leadership',
        'order': 21,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Chica Ardilla',
                'subtitle': 'Doreen Green',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/03013.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 2,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'leadership',
                'thwart': 1,
                'attack': 1,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_DEAL_DAMAGE,
                                'params': {
                                    'target': TARGET_ALL_ENEMIES,
                                    'damage': 1
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'leadership-wonder-man',
        'aspect': 'leadership',
        'order': 22,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Hombre Maravilla',
                'subtitle': 'Simon Williams',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/03014.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 2,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'leadership',
                'thwart': 1,
                'attack': 3,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_ABILITY_COST,
                            'effect': {
                                'type': EFFECT_ADD_ADDITIONAL_COST,
                                'params': {
                                    'sourceCardOnly': true,
                                    'abilityCondition': {
                                        'isBasic': true,
                                        'isAttack': true
                                    },
                                    'cost': {
                                        'type': EFFECT_SELECT_DISCARD_CARD,
                                        'params': {
                                            'target': TARGET_YOU,
                                            'count': 1,
                                            'title': 'Descarta una carta de tu mano'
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
        '_id': 'leadership-iron-man',
        'aspect': 'leadership',
        'order': 90,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Iron Man',
                'subtitle': 'Tony Stark',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/09039.png',
                'unique': true,
                'traits': [
                    TRAIT_AVENGER
                ],
                'cost': 4,
                'resources': [
                    RESOURCE_WILD
                ],
                'classification': 'leadership',
                'attack': 2,
                'thwart': 2,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_PLAY_CARD,
                            'condition': {
                                'effect.card.isUpgrade': true,
                                'effect.selectedTarget.name': 'Iron Man'
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_COST,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': -1
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'leadership-hombre-hormiga',
        'aspect': 'leadership',
        'order': 91,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Hombre Hormiga',
                'subtitle': 'Hank Pym',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/12011.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 0,
                'allowOverpay': true,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 2,
                'thwart': 2,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 0,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_CHARACTER_GET_HIT_POINTS,
                            'effect': {
                                'type': EFFECT_MODIFY_HIT_POINTS,
                                'params': {
                                    'target': TARGET_THIS,
                                    'paramsCalc': {
                                        'target': 'effect.ability.card',
                                        'formula': CALC_COUNTERS
                                    }
                                }
                            }
                        }
                    },
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'workInHand': true,
                            'workBeforeEnterPlay': true,
                            'condition': {
                                'playCardEffect.resourcesOverpaid': '>0'
                            },
                            'effect': {
                                'type': EFFECT_PLACE_COUNTERS,
                                'params': {
                                    'target': TARGET_THIS,
                                    'maxCounters': 4,
                                    'paramsCalc': {
                                        'target': 'playCardEffect.resourcesOverpaid'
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
        '_id': 'leadership-hombre-gigante',
        'aspect': 'leadership',
        'order': 92,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Hombre Gigante',
                'subtitle': 'Raz Malhotra',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/12012.png',
                'traits': [
                    TRAIT_AVENGER,
                    TRAIT_GIANT,
                ],
                'unique': true,
                'cost': 5,
                'resources': [
                    RESOURCE_PHYSICAL,
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 2,
                'thwart': 2,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 4,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_THIS_GET_ATTACK,
                            'condition': {
                                'card.life': '>2',
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_ATTACK_VALUE,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': 2,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        '_id': 'leadership-ronin',
        'aspect': 'leadership',
        'order': 93,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Ronin',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/12013.png',
                'traits': [
                    TRAIT_AVENGER,
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_ENERGY,
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 2,
                'thwart': 1,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_THIS_GET_ATTACK,
                            'condition': {
                                'card.attached.*.isUpgrade': true,
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_ATTACK_VALUE,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': 1,
                                },
                            },
                        },
                    },
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_THIS_GET_THWART,
                            'condition': {
                                'card.attached.*.isUpgrade': true,
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_THWART_VALUE,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': 1,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        '_id': 'leadership-aguijon',
        'aspect': 'leadership',
        'order': 94,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Aguijón',
                'subtitle': 'Cassie Lang',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/12014.png',
                'traits': [
                    TRAIT_AVENGER,
                ],
                'unique': true,
                'cost': 1,
                'resources': [
                    RESOURCE_ENERGY,
                ],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 1,
                'thwart': 1,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 2,
                'paramsToPlay': {
                    'superhero.traits': TRAIT_AVENGER,
                },
                'countsTowardAllyLimit': false,
            },
        },
    },
    {
        '_id': 'leadership-adam-warlock',
        'aspect': 'leadership',
        'order': 100,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Adam Warlock',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/17011.png',
                'traits': [TRAIT_AERIAL, TRAIT_MYSTIC],
                'unique': true,
                'cost': 3,
                'resources': [RESOURCE_PHYSICAL],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 1,
                'thwart': 1,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': [
                                TRIGGER_THIS_ATTACK,
                                TRIGGER_THIS_THWARTS,
                            ],
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_DISCARD_RANDOM,
                                            'params': {
                                                'target': TARGET_YOU,
                                                'count': 1,
                                            },
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.cards.0.resources': RESOURCE_PHYSICAL,
                                                },
                                                'effect': {
                                                    'type': EFFECT_REMOVE_THREAT,
                                                    'params': {
                                                        'target': TARGET_SCHEME,
                                                        'threat': 3,
                                                    },
                                                },
                                            },
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.cards.0.resources': RESOURCE_ENERGY,
                                                },
                                                'effect': {
                                                    'type': EFFECT_HEAL,
                                                    'params': {
                                                        'target': TARGET_HERO,
                                                        'condition': {
                                                            'isHero': true,
                                                        },
                                                        'damage': 3,
                                                    },
                                                },
                                            },
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.cards.0.resources': RESOURCE_MENTAL,
                                                },
                                                'effect': {
                                                    'type': EFFECT_DEAL_DAMAGE,
                                                    'params': {
                                                        'target': TARGET_ENEMY,
                                                        'damage': 3,
                                                    },
                                                },
                                            },
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.cards.0.resources': RESOURCE_WILD,
                                                },
                                                'effect': {
                                                    'type': EFFECT_CHOOSE,
                                                    'params': {
                                                        'target': TARGET_YOU,
                                                        'options': [
                                                            {
                                                                'type': EFFECT_REMOVE_THREAT,
                                                                'params': {
                                                                    'title': 'Quita 3 de Amenaza de un Plan',
                                                                    'target': TARGET_SCHEME,
                                                                    'threat': 3,
                                                                },
                                                            },
                                                            {
                                                                'type': EFFECT_HEAL,
                                                                'params': {
                                                                    'title': 'Cura 3 de Daño a un Superhéroe',
                                                                    'target': TARGET_HERO,
                                                                    'condition': {
                                                                        'isHero': true,
                                                                    },
                                                                    'damage': 3,
                                                                },
                                                            },
                                                            {
                                                                'type': EFFECT_DEAL_DAMAGE,
                                                                'params': {
                                                                    'title': 'Inflige 3 de Daño a un enemigo',
                                                                    'target': TARGET_ENEMY,
                                                                    'damage': 3,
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
        },
    },
    {
        '_id': 'leadership-bill-rayos-beta',
        'aspect': 'leadership',
        'order': 101,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Bill Rayos Beta',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/17012.png',
                'traits': [TRAIT_ASGARD],
                'unique': true,
                'cost': 5,
                'resources': [RESOURCE_PHYSICAL],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 3,
                'thwart': 1,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 4,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_THIS_DEFEAT_MINION,
                            'condition': {
                                'effect.isAttack': true,
                            },
                            'effect': {
                                'type': EFFECT_REMOVE_THREAT,
                                'params': {
                                    'target': TARGET_MAIN_SCHEME,
                                    'threat': 2,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        '_id': 'leadership-yondu',
        'aspect': 'leadership',
        'order': 102,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Yondu',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/17013.png',
                'traits': [TRAIT_GUARDIAN],
                'unique': true,
                'cost': 4,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 1,
                'thwart': 2,
                'attackConsequential': 0,
                'thwartConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_THIS_ATTACK,
                            'effect': {
                                'type': EFFECT_MODIFY_ATTACK,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'modify': {
                                        'keywords': {
                                            'ranged': true,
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
        '_id': 'leadership-capitan-america',
        'aspect': 'leadership',
        'order': 21011,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Capitán América',
                'subtitle': 'Steve Rogers',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/21011.png',
                'traits': [TRAIT_AVENGER],
                'unique': true,
                'cost': 6,
                'resources': [RESOURCE_PHYSICAL],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 2,
                'attackConsequential': 1,
                'thwart': 2,
                'thwartConsequential': 1,
                'hitPoints': 4,
                'keywords': {
                    [KEYWORD_TOUGHNESS]: true,
                },
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'workInHand': true,
                            'trigger': TRIGGER_THIS_PLAY_CARD,
                            'effect': {
                                'type': EFFECT_MODIFY_COST,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': 0,
                                    'paramsCalc': {
                                        'target': 'player.friends',
                                        'formula': CALC_TRAITS_COUNT,
                                        'trait': TRAIT_AVENGER,
                                        'multiply': -1,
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
        '_id': 'leadership-power-man',
        'aspect': 'leadership',
        'order': 21012,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Power Man',
                'subtitle': 'Víctor Álvarez',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/21012.png',
                'traits': [TRAIT_AVENGER],
                'unique': true,
                'cost': 3,
                'resources': [RESOURCE_MENTAL],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 0,
                'attackConsequential': 2,
                'thwart': 1,
                'thwartConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_PLACE_COUNTERS,
                                'params': {
                                    'target': TARGET_THIS,
                                    'counters': 2,
                                },
                            },
                        },
                    },
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'name': 'Chi',
                            'arrow': {
                                'type': EFFECT_REMOVE_COUNTER,
                                'params': {
                                    'target': TARGET_THIS,
                                    'upTo': true,
                                    'paramsCalc': {
                                        'target': 'ability.card',
                                        'formula': CALC_COUNTERS,
                                    },
                                },
                            },
                            'effect': {
                                'type': EFFECT_LASTING,
                                'params': {
                                    'target': TARGET_THIS,
                                    'until': TIME_PHASE,
                                    'effect': {
                                        'type': EFFECT_MODIFY_ATTACK_VALUE,
                                        'params': {
                                            'target': TARGET_PARENT,
                                            'paramsCalc': {
                                                'target': 'effect.ability.arrow.cost.removedCounters',
                                                'multiply': 2,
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
        '_id': 'leadership-tigre-blanco',
        'aspect': 'leadership',
        'order': 21013,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Tigre Blanco',
                'subtitle': 'Ava Ayala',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/21013.png',
                'traits': [TRAIT_AVENGER],
                'unique': true,
                'cost': 3,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 2,
                'attackConsequential': 1,
                'thwart': 2,
                'thwartConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_THIS_END_PLAY_CARD,
                            'condition': {'effect.playedFromHand': true},
                            'effect': {
                                'type': EFFECT_DRAW_CARD,
                                'params': {
                                    'target': TARGET_YOU,
                                    'count': 0,
                                    'paramsCalc': {
                                        'target': TARGET_VILLAIN,
                                        'formula': CALC_STAGE,
                                        'defaultValue': 1,
                                        'max': 3,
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
        '_id': 'leadership-kaluu',
        'aspect': 'leadership',
        'order': 21014,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Kaluu',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/allies/21014.png',
                'traits': [TRAIT_AVENGER, TRAIT_MYSTIC],
                'unique': true,
                'cost': 2,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_LEADERSHIP,
                'attack': 1,
                'attackConsequential': 1,
                'thwart': 1,
                'thwartConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_SEARCH_CARDS,
                                            'params': {
                                                'locations': [PLACE_DECK],
                                                'topCount': 5,
                                                'count': 1,
                                                'filter': {
                                                    'type': CARD_TYPE_EVENT,
                                                },
                                                'title': 'Busca un Evento entre las 5 primeras cartas de tu mazo',
                                                'showCancel': false,
                                            },
                                        },
                                        {
                                            'type': EFFECT_MOVE_TO_HAND,
                                            'params': {
                                                'target': TARGET_SOURCE,
                                                'source': 'selectedCards',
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
