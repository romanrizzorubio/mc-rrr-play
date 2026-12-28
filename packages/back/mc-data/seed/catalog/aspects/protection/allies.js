import {
    CLASSIFICATION_PROTECTION,
    ABILITY_ACTION,
    ABILITY_CONSTANT,
    ABILITY_INTERRUPT,
    ABILITY_RESPONSE,
    CARD_TYPE_ALLY,
    CARD_TYPE_ANY,
    CARD_TYPE_EVENT,
    DECK_POSITION_SHUFFLE,
    EFFECT_CANCEL_ENCOUNTER,
    EFFECT_CHAINED,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_GAME,
    EFFECT_ENEMY_ATTACK,
    EFFECT_RETURN_HAND,
    EFFECT_HEAL,
    EFFECT_EXHAUST,
    EFFECT_MOVE_TO_DECK,
    EFFECT_MOVE_TO_HAND,
    EFFECT_PLACE_COUNTERS,
    EFFECT_PUT_PLAY,
    EFFECT_REMOVE_CARD,
    EFFECT_REMOVE_COUNTER,
    EFFECT_SEARCH_CARDS,
    EFFECT_SPEND,
    EFFECT_STUN,
    EFFECT_SIMULTANEOUS,
    EFFECT_TOUGH,
    KEYWORD_RETALIATE,
    KEYWORD_TOUGHNESS,
    PLACE_DECK,
    PLACE_ENCOUNTER_DECK,
    PLACE_HAND,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_ATTACKER,
    TARGET_ATTACKED,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_MINION,
    TARGET_SOURCE,
    TARGET_THIS,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_ENCOUNTER_REVEAL,
    TRIGGER_ENEMY_ATTACKS_YOU,
    TRIGGER_CHARACTER_TAKES_DAMAGE,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
    TRIGGER_THIS_ATTACK,
    TRIGGER_THIS_DEFEAT,
    TRAIT_AVENGER,
    TRAIT_AERIAL,
    TRAIT_CHAMPION,
    TRAIT_DEFENDER,
    TRAIT_GUARDIAN,
    TRAIT_MYSTIC,
    TRAIT_SHIELD,
    TRAIT_SPY,
    TRAIT_X_FACTOR,
} from 'mc-shared';

import {revealEncounterFrom} from '../../utils/reveal-encounter.js';

export default [
    {
        '_id': 'protection-viuda-negra',
        'aspect': 'protection',
        'order': 0,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Viuda Negra',
                'subtitle': 'Natasha Romanoff',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/01075.png',
                'traits': [
                    TRAIT_SHIELD,
                    TRAIT_SPY
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'protection',
                'thwart': 2,
                'attack': 1,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_ENCOUNTER_REVEAL,
                            'arrow': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_EXHAUST,
                                            'params': {
                                                'target': TARGET_THIS
                                            }
                                        },
                                        {
                                            'type': EFFECT_SPEND,
                                            'params': {
                                                'resources': [
                                                    RESOURCE_MENTAL
                                                ]
                                            }
                                        }
                                    ]
                                }
                            },
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_CANCEL_ENCOUNTER,
                                            'params': {
                                                'target': TARGET_EFFECT,
                                                'type': CARD_TYPE_ANY,
                                                'full': true,
                                                'thenEffect': revealEncounterFrom({
                                                    from: PLACE_ENCOUNTER_DECK,
                                                })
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
        '_id': 'protection-luke-cage',
        'aspect': 'protection',
        'order': 1,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Luke Cage',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/01076.png',
                'traits': [
                    TRAIT_DEFENDER
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'protection',
                'thwart': 1,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 5,
                'keywords': {
                    'toughness': true
                }
            }
        }
    },
    {
        '_id': 'protection-nova',
        'aspect': 'protection',
        'order': 30,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Nova',
                'subtitle': 'Sam Alexander',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/05012.png',
                'traits': [
                    TRAIT_CHAMPION
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'protection',
                'thwart': 1,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_ENEMY_ATTACKS_YOU,
                            'arrow': {
                                'type': EFFECT_SPEND,
                                'params': {
                                    'resources': [
                                        RESOURCE_ENERGY
                                    ]
                                }
                            },
                            'effect': {
                                'type': EFFECT_DEAL_DAMAGE,
                                'params': {
                                    'target': TARGET_ATTACKER,
                                    'damage': 2
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'protection-hermano-vudu',
        'aspect': 'protection',
        'order': 90,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Hermano Vudú',
                'subtitle': 'Jericho Drumm',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/09012.png',
                'unique': true,
                'traits': [
                    TRAIT_AVENGER,
                    TRAIT_MYSTIC
                ],
                'cost': 3,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'protection',
                'attack': 1,
                'thwart': 2,
                'thwartConsequential': 2,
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
                                            'type': EFFECT_SEARCH_CARDS,
                                            'params': {
                                                'locations': [PLACE_DECK],
                                                'topCount': 5,
                                                'count': 1,
                                                'filter': {
                                                    'type': CARD_TYPE_EVENT,
                                                },
                                                'title': 'Busca un Evento entre las 5 primeras cartas de tu mazo',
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
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'protection-clea',
        'aspect': 'protection',
        'order': 91,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Clea',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/09013.png',
                'unique': true,
                'traits': [
                    TRAIT_MYSTIC
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'protection',
                'attack': 1,
                'thwart': 1,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_THIS_DEFEAT,
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_REMOVE_CARD,
                                            'params': {
                                                'target': TARGET_THIS
                                            }
                                        },
                                        {
                                            'type': EFFECT_MOVE_TO_DECK,
                                            'params': {
                                                'position': DECK_POSITION_SHUFFLE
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
        '_id': 'protection-puno-de-hierro',
        'aspect': 'protection',
        'order': 92,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Puño de Hierro',
                'subtitle': 'Danny Rand',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/09014.png',
                'unique': true,
                'traits': [
                    TRAIT_DEFENDER
                ],
                'cost': 4,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'protection',
                'attack': 2,
                'thwart': 1,
                'attackConsequential': 1,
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
                                    'counters': 2
                                }
                            }
                        }
                    },
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_THIS_ATTACK,
                            'arrow': {
                                'type': EFFECT_REMOVE_COUNTER,
                                'params': {
                                    'target': TARGET_THIS,
                                    'count': 1
                                }
                            },
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_ATTACKED,
                                    'effects': [
                                        {
                                            'type': EFFECT_STUN,
                                            'params': {
                                                'target': TARGET_ATTACKED
                                            }
                                        },
                                        {
                                            'type': EFFECT_DEAL_DAMAGE,
                                            'params': {
                                                'target': TARGET_ATTACKED,
                                                'damage': 1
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
        '_id': 'protection-hombre-multiple',
        'aspect': 'protection',
        'order': 140,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Hombre Múltiple',
                'subtitle': 'Jamie Madrox',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/14012.png',
                'traits': [TRAIT_X_FACTOR],
                'cost': 4,
                'resources': [RESOURCE_MENTAL],
                'classification': CLASSIFICATION_PROTECTION,
                'hitPoints': 2,
                'attack': 1,
                'attackConsequential': 1,
                'thwart': 1,
                'thwartConsequential': 1,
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
                                                'locations': [PLACE_DECK, PLACE_HAND],
                                                'filter': {name: 'Hombre Múltiple'},
                                                'count': 1,
                                                'title': 'Busca una copia de Hombre Múltiple en tu mazo y tu mano',
                                            },
                                        },
                                        {
                                            'type': EFFECT_PUT_PLAY,
                                            'params': {
                                                'cardSource': 'selectedCards',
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
        '_id': 'protection-warlock',
        'aspect': 'protection',
        'order': 141,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Warlock',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/14013.png',
                'unique': true,
                'traits': [TRAIT_X_FACTOR],
                'cost': 3,
                'resources': [RESOURCE_PHYSICAL],
                'classification': CLASSIFICATION_PROTECTION,
                'hitPoints': 3,
                'attack': 1,
                'attackConsequential': 1,
                'thwart': 1,
                'thwartConsequential': 1,
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'name': 'Gasta un recurso [m]: cura hasta 2 de Daño a Warlock',
                            'arrow': {
                                'type': EFFECT_SPEND,
                                'params': {
                                    'resources': [RESOURCE_MENTAL],
                                },
                            },
                            'effect': {
                                'type': EFFECT_HEAL,
                                'params': {
                                    'target': TARGET_THIS,
                                    'damage': 2,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        '_id': 'protection-halcon-estelar',
        'aspect': 'protection',
        'order': 16012,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Halcón Estelar',
                'subtitle': 'Stakar Ogord',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/16012.png',
                'traits': [TRAIT_AERIAL, TRAIT_GUARDIAN],
                'unique': true,
                'cost': 2,
                'resources': [RESOURCE_PHYSICAL],
                'classification': CLASSIFICATION_PROTECTION,
                'hitPoints': 3,
                'attack': 2,
                'attackConsequential': 2,
                'thwart': 1,
                'thwartConsequential': 1,
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
                            'condition': {
                                'triggeredTargetDamage': {
                                    'operator': 'eq',
                                    'path': 'triggeredTarget.life',
                                },
                            },
                            'effect': {
                                'type': EFFECT_RETURN_HAND,
                                'params': {
                                    'target': TARGET_THIS,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        '_id': 'protection-martir',
        'aspect': CLASSIFICATION_PROTECTION,
        'order': 19012,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Mártir',
                'subtitle': 'Phyla-Vell',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/19012.png',
                'traits': [TRAIT_GUARDIAN],
                'unique': true,
                'cost': 4,
                'resources': [RESOURCE_ENERGY],
                'classification': CLASSIFICATION_PROTECTION,
                'attack': 2,
                'attackConsequential': 1,
                'thwart': 1,
                'thwartConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CHARACTER_TAKES_DAMAGE,
                            'triggerParams': {
                                'target': TARGET_THIS,
                            },
                            'condition': {
                                'effect.isConsequential': true,
                                'effect.ability.isAttack': true,
                                'effect.ability.effect.defeated': true,
                            },
                            'effect': {
                                'type': EFFECT_TOUGH,
                                'params': {
                                    'target': TARGET_THIS,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        '_id': 'protection-dragon-lunar',
        'aspect': CLASSIFICATION_PROTECTION,
        'order': 19013,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Dragón Lunar',
                'subtitle': 'Heather Douglas',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/allies/19013.png',
                'traits': [TRAIT_GUARDIAN],
                'unique': true,
                'cost': 3,
                'resources': [RESOURCE_MENTAL],
                'classification': CLASSIFICATION_PROTECTION,
                'attack': 1,
                'attackConsequential': 1,
                'thwart': 1,
                'thwartConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'name': 'Haz que un Esbirro ataque a otro enemigo.',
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
                                            'type': EFFECT_DISCARD_GAME,
                                            'params': {
                                                'target': TARGET_THIS,
                                            },
                                        },
                                    ],
                                },
                            },
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_MINION,
                                    'effects': [
                                        {
                                            'type': EFFECT_ENEMY_ATTACK,
                                            'params': {
                                                'enemyType': TARGET_SOURCE,
                                                'target': TARGET_ENEMY,
                                                'source': 'parentTargets',
                                                'condition': {
                                                    'exclude': 'effect.enemy',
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
        _id: 'protection-charlie-27',
        aspect: CLASSIFICATION_PROTECTION,
        order: 21059,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Charlie-27',
                set: CLASSIFICATION_PROTECTION,
                image: 'aspect/protection/allies/21059.png',
                traits: [TRAIT_GUARDIAN],
                unique: true,
                cost: 4,
                resources: [RESOURCE_PHYSICAL],
                classification: CLASSIFICATION_PROTECTION,
                hitPoints: 4,
                attack: 1,
                attackConsequential: 1,
                thwart: 1,
                thwartConsequential: 1,
                keywords: {
                    [KEYWORD_RETALIATE]: 1,
                    [KEYWORD_TOUGHNESS]: true,
                },
            },
        },
    },
];
