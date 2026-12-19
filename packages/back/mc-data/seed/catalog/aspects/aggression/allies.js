import {
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_RESPONSE,
    ABILITY_CONSTANT,
    ABILITY_INTERRUPT,
    ABILITY_RESPONSE,
    CARD_TYPE_ALLY,
    CALC_COUNT,
    CALC_COUNTERS,
    CALC_DAMAGE,
    CLASSIFICATION_AGGRESSION,
    EFFECT_CHAINED,
    EFFECT_CONFUSE,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DEAL_ENCOUNTER,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF,
    EFFECT_DO_IF_HAS_PAID,
    EFFECT_ENGAGE,
    EFFECT_HEAL,
    EFFECT_MODIFY_HIT_POINTS,
    EFFECT_MODIFY_COST,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_PLACE_COUNTERS,
    EFFECT_REMOVE_THREAT,
    EFFECT_SEARCH_CARDS,
    EFFECT_SPEND,
    EFFECT_SIMULTANEOUS,
    EFFECT_STUN,
    PLACE_ENCOUNTER_DECK_CARDS,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_ALL_CHARACTERS,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_MINION,
    TARGET_SCHEME,
    TARGET_THIS,
    TARGET_YOU,
    TARGET_VILLAIN,
    TRAIT_AERIAL,
    TRAIT_ASGARD,
    TRAIT_AVENGER,
    TRAIT_CHAMPION,
    TRAIT_GAMMA,
    TRAIT_GUARDIAN,
    TRAIT_KREE,
    TRAIT_OLYMPUS,
    TRIGGER_PLAY_CARD,
    TRIGGER_THIS_ATTACK,
    TRIGGER_THIS_GET_ATTACK,
    TRIGGER_YOU_BASIC_ATTACK,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_CHARACTER_GET_HIT_POINTS,
    TRIGGER_THIS_DEFEAT_MINION,
    TRIGGER_YOU_END_PLAY_CARD
} from 'mc-shared';

export default [
    {
        '_id': 'aggression-hulk',
        'aspect': 'aggression',
        'order': 0,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Hulk',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/01050.png',
                'traits': [
                    TRAIT_AVENGER,
                    TRAIT_GAMMA
                ],
                'unique': true,
                'cost': 2,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'aggression',
                'subtitle': 'Bruce Banner',
                'thwart': null,
                'attack': 3,
                'thwartConsequential': null,
                'attackConsequential': 1,
                'hitPoints': 5,
                'abilities': [
                    {
                        'type': ABILITY_FORCED_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_THIS_ATTACK,
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_DISCARD_FROM_DECK
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.cards.0.resources': [
                                                        'p'
                                                    ]
                                                },
                                                'effect': {
                                                    'type': EFFECT_DEAL_DAMAGE,
                                                    'params': {
                                                        'target': TARGET_ENEMY,
                                                        'damage': 2
                                                    }
                                                }
                                            }
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.cards.0.resources': [
                                                        'e'
                                                    ]
                                                },
                                                'effect': {
                                                    'type': EFFECT_DEAL_DAMAGE,
                                                    'params': {
                                                        'target': TARGET_ALL_CHARACTERS,
                                                        'damage': 1
                                                    }
                                                }
                                            }
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.cards.0.resources': [
                                                        'm'
                                                    ]
                                                },
                                                'effect': {
                                                    'type': EFFECT_DISCARD_GAME,
                                                    'params': {
                                                        'target': TARGET_THIS
                                                    }
                                                }
                                            }
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.0.cards.0.resources': [
                                                        'w'
                                                    ]
                                                },
                                                'effect': {
                                                    'type': EFFECT_SIMULTANEOUS,
                                                    'params': {
                                                        'effects': [
                                                            {
                                                                'type': EFFECT_DEAL_DAMAGE,
                                                                'params': {
                                                                    'target': TARGET_ENEMY,
                                                                    'damage': 2
                                                                }
                                                            },
                                                            {
                                                                'type': EFFECT_DEAL_DAMAGE,
                                                                'params': {
                                                                    'target': TARGET_ALL_CHARACTERS,
                                                                    'damage': 1
                                                                }
                                                            },
                                                            {
                                                                'type': EFFECT_DISCARD_GAME,
                                                                'params': {
                                                                    'target': TARGET_THIS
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
        '_id': 'aggression-tigra',
        'aspect': 'aggression',
        'order': 1,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Tigra',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/01051.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'aggression',
                'subtitle': 'Greer Grant Nelson',
                'thwart': 1,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_THIS_DEFEAT_MINION,
                            'effect': {
                                'type': EFFECT_HEAL,
                                'params': {
                                    'target': TARGET_THIS,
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
        '_id': 'aggression-hercules',
        'aspect': 'aggression',
        'order': 60,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Hércules',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/06011.png',
                'traits': [
                    TRAIT_AVENGER,
                    TRAIT_OLYMPUS
                ],
                'unique': true,
                'cost': 6,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'aggression',
                'thwart': 1,
                'attack': 3,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 4,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'hideDialog': true,
                            'workInHand': true,
                            'trigger': TRIGGER_PLAY_CARD,
                            'condition': {
                                'card.name': 'Hércules'
                            },
                            'effect': {
                                'type': EFFECT_MODIFY_COST,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'count': 0,
                                    'paramsCalc': {
                                        'target': 'player.minions',
                                        'formula': CALC_COUNT,
                                        'multiply': -1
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
        '_id': 'aggression-valquiria',
        'aspect': 'aggression',
        'order': 61,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Valquiria',
                'unique': true,
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/06012.png',
                'traits': [
                    TRAIT_ASGARD,
                    TRAIT_AVENGER
                ],
                'cost': 3,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'aggression',
                'thwart': 1,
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
                                'type': EFFECT_DO_IF_HAS_PAID,
                                'params': {
                                    'resources': [
                                        RESOURCE_ENERGY
                                    ],
                                    'target': TARGET_MINION,
                                    'effect': {
                                        'type': EFFECT_DEAL_DAMAGE,
                                        'params': {
                                            'target': TARGET_MINION,
                                            'damage': 3
                                        }
                                    },
                                    'effectNot': {
                                        'type': EFFECT_DEAL_DAMAGE,
                                        'params': {
                                            'target': TARGET_MINION,
                                            'damage': 2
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
        '_id': 'aggression-vigor',
        'aspect': 'aggression',
        'order': 100,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Vigor',
                'subtitle': 'Amadeus Cho',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/10011.png',
                'traits': [
                    TRAIT_CHAMPION,
                    TRAIT_GAMMA
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'aggression',
                'thwart': 1,
                'attack': 1,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 5,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_THIS_ATTACK,
                            'effect': {
                                'type': EFFECT_REMOVE_THREAT,
                                'params': {
                                    'target': TARGET_SCHEME,
                                    'threat': 1
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'aggression-el-vigia',
        'aspect': 'aggression',
        'order': 101,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'El Vigía',
                'subtitle': 'Robert Reynolds',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/10012.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'aggression',
                'thwart': 2,
                'attack': 3,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 5,
                'abilities': [
                    {
                        'type': ABILITY_FORCED_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_DEAL_ENCOUNTER,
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
    },
    {
        '_id': 'aggression-hulka',
        'aspect': 'aggression',
        'order': 102,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Hulka',
                'subtitle': 'Jennifer Walters',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/10013.png',
                'traits': [
                    TRAIT_AVENGER,
                    TRAIT_GAMMA
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'aggression',
                'thwart': 2,
                'attack': 1,
                'thwartConsequential': 2,
                'attackConsequential': 1,
                'hitPoints': 4,
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_THIS_GET_ATTACK,
                            'effect': {
                                'type': EFFECT_MODIFY_ATTACK_VALUE,
                                'params': {
                                    'target': TARGET_EFFECT,
                                    'paramsCalc': {
                                        'target': 'card',
                                        'formula': CALC_DAMAGE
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
        '_id': 'aggression-spidergirl',
        'aspect': CLASSIFICATION_AGGRESSION,
        'order': 103,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Spidergirl',
                'subtitle': 'Anya Corazon',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/04040.png',
                'traits': [
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 2,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': CLASSIFICATION_AGGRESSION,
                'thwart': 1,
                'thwartConsequential': 1,
                'attack': 2,
                'attackConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_YOU_END_PLAY_CARD,
                            'condition': {
                                'effect.card.name': 'Spidergirl'
                            },
                            'effect': {
                                'type': EFFECT_SIMULTANEOUS,
                                'params': {
                                    'target': TARGET_MINION,
                                    'effects': [
                                        {
                                            'type': EFFECT_STUN,
                                            'params': {
                                                'target': TARGET_MINION
                                            }
                                        },
                                        {
                                            'type': EFFECT_CONFUSE,
                                            'params': {
                                                'target': TARGET_MINION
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
        '_id': 'aggression-thor',
        'aspect': CLASSIFICATION_AGGRESSION,
        'order': 104,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Thor',
                'subtitle': 'Jane Foster',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/13011.png',
                'traits': [
                    TRAIT_ASGARD,
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': CLASSIFICATION_AGGRESSION,
                'thwart': 1,
                'thwartConsequential': 1,
                'attack': 2,
                'attackConsequential': 1,
                'hitPoints': 4,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_YOU_END_PLAY_CARD,
                            'condition': {
                                'effect.card.name': 'Thor'
                            },
                            'effect': {
                                'type': EFFECT_DO_IF,
                                'params': {
                                    'condition': {
                                        'triggeredEffect.resourcesPaid': RESOURCE_PHYSICAL
                                    },
                                    'effect': {
                                        'type': EFFECT_DEAL_DAMAGE,
                                        'params': {
                                            'target': TARGET_VILLAIN,
                                            'damage': 3
                                        }
                                    },
                                    'effectNot': {
                                        'type': EFFECT_DEAL_DAMAGE,
                                        'params': {
                                            'target': TARGET_VILLAIN,
                                            'damage': 2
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
        '_id': 'aggression-wasp',
        'aspect': CLASSIFICATION_AGGRESSION,
        'order': 105,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Avispa',
                'subtitle': 'Janet Van Dyne',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/13012.png',
                'traits': [
                    TRAIT_AERIAL,
                    TRAIT_AVENGER
                ],
                'unique': true,
                'cost': 0,
                'allowOverpay': true,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_AGGRESSION,
                'thwart': 1,
                'thwartConsequential': 1,
                'attack': 3,
                'attackConsequential': 1,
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
                                'playCardEffect.resourcesOverpaid': '>0',
                                'playCardEffect.resourcesPaid': RESOURCE_ENERGY
                            },
                            'effect': {
                                'type': EFFECT_DO_IF_HAS_PAID,
                                'params': {
                                    'resources': [
                                        RESOURCE_ENERGY
                                    ],
                                    'effect': {
                                        'type': EFFECT_PLACE_COUNTERS,
                                        'params': {
                                            'target': TARGET_THIS,
                                            'maxCounters': 3,
                                            'paramsCalc': {
                                                'target': 'playCardEffect.resourcesPaid',
                                                'formula': CALC_COUNT,
                                                'conditions': RESOURCE_ENERGY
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
        '_id': 'aggression-bicho',
        'aspect': CLASSIFICATION_AGGRESSION,
        'order': 16040,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Bicho',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/allies/16040.png',
                'traits': [TRAIT_GUARDIAN],
                'cost': 2,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_AGGRESSION,
                'attack': 1,
                'attackConsequential': 1,
                'thwart': 1,
                'thwartConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_HERO_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_YOU_BASIC_ATTACK,
                            'condition': {
                                'effect.character.isHero': true,
                            },
                            'effect': {
                                'type': EFFECT_HEAL,
                                'params': {
                                    'target': TARGET_THIS,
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
        _id: 'aggression-angela',
        aspect: CLASSIFICATION_AGGRESSION,
        order: 18011,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Angela',
                subtitle: 'Aldrif Odinsdottir',
                set: CLASSIFICATION_AGGRESSION,
                image: 'aspect/aggression/allies/18011.png',
                traits: [TRAIT_ASGARD, TRAIT_GUARDIAN],
                unique: true,
                cost: 0,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_AGGRESSION,
                attack: 2,
                attackConsequential: 1,
                thwart: 0,
                thwartConsequential: 0,
                hitPoints: 3,
                abilities: [
                    {
                        type: ABILITY_FORCED_RESPONSE,
                        params: {
                            trigger: TRIGGER_CARD_ENTER_PLAY,
                            effect: {
                                type: EFFECT_CHAINED,
                                params: {
                                    effects: [
                                        {
                                            type: EFFECT_SEARCH_CARDS,
                                            params: {
                                                locations: [
                                                    PLACE_ENCOUNTER_DECK_CARDS,
                                                ],
                                                filter: {isMinion: true},
                                                topCount: 10,
                                                title: 'Busca un Esbirro entre las 10 primeras cartas del mazo de Encuentros',
                                            },
                                        },
                                        {
                                            type: EFFECT_ENGAGE,
                                            params: {
                                                target: TARGET_YOU,
                                                cardSource: 'selectedCards',
                                            },
                                        },
                                        {
                                            type: EFFECT_DO_IF,
                                            params: {
                                                condition: {
                                                    'effects.1.didEngage': false,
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
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        _id: 'aggression-marvel-boy',
        aspect: CLASSIFICATION_AGGRESSION,
        order: 21041,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Marvel Boy',
                subtitle: 'Noh-Var',
                set: CLASSIFICATION_AGGRESSION,
                image: 'aspect/aggression/allies/21041.png',
                traits: [TRAIT_GUARDIAN, TRAIT_KREE],
                unique: true,
                cost: 2,
                resources: [RESOURCE_PHYSICAL],
                classification: CLASSIFICATION_AGGRESSION,
                hitPoints: 2,
                attack: 2,
                attackConsequential: 1,
                thwart: 0,
                thwartConsequential: 1,
                abilities: [
                    {
                        type: ABILITY_INTERRUPT,
                        params: {
                            trigger: TRIGGER_THIS_ATTACK,
                            arrow: {
                                type: EFFECT_SPEND,
                                params: {
                                    target: TARGET_YOU,
                                    resources: [RESOURCE_PHYSICAL],
                                },
                            },
                            effect: {
                                type: EFFECT_MODIFY_ATTACK,
                                params: {
                                    target: TARGET_EFFECT,
                                    modify: {
                                        keywords: {
                                            ranged: true,
                                            piercing: true,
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
