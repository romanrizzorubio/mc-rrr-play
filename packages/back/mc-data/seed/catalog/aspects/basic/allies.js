import {
    CLASSIFICATION_BASIC,
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_RESPONSE,
    ABILITY_INTERRUPT,
    ABILITY_RESPONSE,
    CARD_TYPE_ALLY,
    CARD_TYPE_ALTEREGO,
    CARD_TYPE_HERO,
    CARD_TYPE_MAIN_SCHEME_A_CARD,
    CARD_TYPE_MAIN_SCHEME_B_CARD,
    CARD_TYPE_VILLAIN,
    EFFECT_CHAINED,
    EFFECT_CANNOT_ATTACK,
    EFFECT_CHOOSE,
    EFFECT_CHOOSE_CARD_TYPE,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DISCARD_UNTIL,
    EFFECT_DO_IF,
    EFFECT_DEAL_ENCOUNTER,
    EFFECT_HEAL,
    EFFECT_SPEND,
    EFFECT_MOVE_TO_HAND,
    EFFECT_DISCARD_GAME,
    EFFECT_DRAW_CARD,
    EFFECT_LASTING,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MODIFY_COST,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_REMOVE_THREAT,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_PREVENT_CONSEQUENTIAL_DAMAGE,
    EFFECT_SELECT_AND_ORDER_TOP_CARDS,
    EFFECT_STUN,
    PLACE_DISCARD_PILE,
    RESOURCE_MENTAL,
    RESOURCE_ENERGY,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    TARGET_CARD,
    TARGET_ANY_DECK,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENEMY,
    TARGET_EFFECT,
    TARGET_PARENT,
    TARGET_SCHEME,
    TARGET_SOURCE,
    TARGET_THIS,
    TARGET_YOU,
    TIME_PHASE,
    TIME_ROUND,
    TRAIT_AVENGER,
    TRAIT_VAMPIRE,
    TRAIT_CHAMPION,
    TRAIT_SHIELD,
    TRAIT_ASGARD,
    TRAIT_GUARDIAN,
    TRAIT_SPY,
    TRAIT_INHUMAN,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_THIS_ATTACK,
    TRIGGER_THIS_PLAY_CARD,
    TRIGGER_THIS_THWARTS,
    TRIGGER_CHARACTER_DEFENDED_ATTACK,
    TRIGGER_YOU_END_PLAY_CARD,
} from 'mc-shared';

export default [
    {
        '_id': 'basic-mockingbird',
        'classification': 'basic',
        'order': 8,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Pájaro Burlón',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/01083.png',
                'traits': [
                    TRAIT_SHIELD,
                    TRAIT_SPY
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'basic',
                'subtitle': 'Bobbi Morse',
                'thwart': 1,
                'attack': 1,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_STUN,
                                'params': {
                                    'target': TARGET_ENEMY
                                }
                            }
                        }
                    }
                ]
            }
        }
    },
    {
        '_id': 'basic-nick-fury',
        'classification': 'basic',
        'order': 9,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Nick Furia',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/01084.png',
                'traits': [
                    TRAIT_SHIELD,
                    TRAIT_SPY
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'basic',
                'thwart': 2,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_FORCED_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_YOU,
                                    'effects': [
                                        {
                                            'type': EFFECT_CHOOSE,
                                            'params': {
                                                'target': TARGET_YOU,
                                                'options': [
                                                    {
                                                        'type': EFFECT_REMOVE_THREAT,
                                                        'params': {
                                                            'title': 'Quita 2 de Amenaza de un Plan',
                                                            'target': TARGET_SCHEME
                                                        }
                                                    },
                                                    {
                                                        'type': EFFECT_DRAW_CARD,
                                                        'params': {
                                                            'title': 'Roba 3 cartas',
                                                            'target': TARGET_YOU,
                                                            'count': 3
                                                        }
                                                    },
                                                    {
                                                        'type': EFFECT_DEAL_DAMAGE,
                                                        'params': {
                                                            'title': 'Inflige 4 de Daño a un enemigo',
                                                            'target': TARGET_ENEMY,
                                                            'damage': 4
                                                        }
                                                    }
                                                ]
                                            }
                                        },
                                        {
                                            'type': EFFECT_LASTING,
                                            'params': {
                                                'target': TARGET_CARD,
                                                'until': TIME_ROUND,
                                                'endEffect': {
                                                    'type': EFFECT_DO_IF,
                                                    'params': {
                                                        'condition': {
                                                            'card.isInPlay': true
                                                        },
                                                        'effect': {
                                                            'type': EFFECT_DISCARD_GAME,
                                                            'params': {
                                                                'target': TARGET_CARD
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
        '_id': 'basic-mandibulas',
        'classification': 'basic',
        'order': 30,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Mandíbulas',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/05018.png',
                'traits': [
                    TRAIT_INHUMAN
                ],
                'unique': true,
                'cost': 4,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'basic',
                'thwart': 2,
                'attack': 2,
                'thwartConsequential': 2,
                'attackConsequential': 2,
                'hitPoints': 4,
                'playFrom': [
                    PLACE_DISCARD_PILE,
                ],
            }
        }
    },
{
    '_id': 'basic-maquina-de-guerra',
    'classification': 'basic',
    'order': 40,
    'card': {
        'type': CARD_TYPE_ALLY,
        'params': {
            'name': 'Máquina de Guerra',
            'subtitle': 'James Rhodes',
            'set': CLASSIFICATION_BASIC,
            'image': 'aspect/basic/allies/04020.png',
            'traits': [
                TRAIT_AVENGER,
                TRAIT_SHIELD,
            ],
            'unique': true,
            'cost': 4,
            'resources': [
                RESOURCE_MENTAL,
            ],
            'classification': 'basic',
            'thwart': 2,
            'attack': 2,
            'thwartConsequential': 1,
            'attackConsequential': 1,
            'hitPoints': 3,
            'keywords': {
                'toughness': true,
            },
            'abilities': [
                {
                    'type': ABILITY_CONSTANT,
                    'params': {
                        'hideDialog': true,
                        'trigger': TRIGGER_THIS_ATTACK,
                        'condition': {
                            'effect.ability.isBasic': true,
                        },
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
        '_id': 'basic-heimdall',
        'classification': 'basic',
        'order': 60,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Heimdall',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/06020.png',
                'traits': [
                    TRAIT_ASGARD
                ],
                'unique': true,
                'cost': 5,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': 'basic',
                'thwart': 2,
                'attack': 3,
                'thwartConsequential': 1,
                'attackConsequential': 2,
                'hitPoints': 4,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CARD_ENTER_PLAY,
                            'effect': {
                                'type': EFFECT_SELECT_AND_ORDER_TOP_CARDS,
                                'params': {
                                    'target': TARGET_ENCOUNTER_DECK,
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
        '_id': 'basic-ironheart',
        'classification': 'basic',
        'order': 13018,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Ironheart',
                'subtitle': 'Riri Williams',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/13018.png',
                'traits': [
                    TRAIT_CHAMPION
                ],
                'unique': true,
                'cost': 2,
                'resources': [
                    RESOURCE_MENTAL
                ],
                'classification': CLASSIFICATION_BASIC,
                'thwart': 1,
                'attack': 1,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_YOU_END_PLAY_CARD,
                            'condition': {
                                'effect.card.name': 'Ironheart',
                                'effect.playedFromHand': true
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
    },
    {
        '_id': 'basic-spiderman-miles-morales',
        'classification': 'basic',
        'order': 13019,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Spiderman',
                'subtitle': 'Miles Morales',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/13019.png',
                'traits': [
                    TRAIT_CHAMPION
                ],
                'unique': true,
                'cost': 3,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': CLASSIFICATION_BASIC,
                'thwart': 1,
                'attack': 2,
                'thwartConsequential': 1,
                'attackConsequential': 1,
                'hitPoints': 3,
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_YOU_END_PLAY_CARD,
                            'condition': {
                                'effect.card.name': 'Spiderman',
                                'effect.playedFromHand': true
                            },
                            'effect': {
                                'type': EFFECT_CHOOSE,
                                'params': {
                                    'target': TARGET_YOU,
                                    'options': [
                                        {
                                            'type': EFFECT_LASTING,
                                            'params': {
                                                'title': 'ATQ +2',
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
                                        },
                                        {
                                            'type': EFFECT_LASTING,
                                            'params': {
                                                'title': 'INT +2',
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
        '_id': 'basic-mapache-cohete',
        'classification': 'basic',
        'order': 16019,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Mapache Cohete',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/16019.png',
                'traits': [TRAIT_GUARDIAN],
                'unique': true,
                'cost': 3,
                'resources': [RESOURCE_WILD],
                'classification': CLASSIFICATION_BASIC,
                'hitPoints': 3,
                'attack': 1,
                'attackConsequential': 1,
                'thwart': 2,
                'thwartConsequential': 1,
                'paramsToPlay': {
                    'superhero.currentSide.traits': TRAIT_GUARDIAN,
                },
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_THIS_ATTACK,
                            'condition': {
                                'effect.selectedTarget.isMinion': true,
                            },
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'effects': [
                                        {
                                            'type': EFFECT_MODIFY_ATTACK_VALUE,
                                            'params': {
                                                'target': TARGET_EFFECT,
                                                'count': 3,
                                            },
                                        },
                                        {
                                            'type': EFFECT_MODIFY_ATTACK,
                                            'params': {
                                                'target': TARGET_EFFECT,
                                                'modify': {
                                                    'keywords': {
                                                        'overkill': true,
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
        '_id': 'basic-groot',
        'classification': CLASSIFICATION_BASIC,
        'order': 16047,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Groot',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/16047.png',
                'traits': [TRAIT_GUARDIAN],
                'unique': true,
                'cost': 3,
                'resources': [RESOURCE_WILD],
                'classification': CLASSIFICATION_BASIC,
                'attack': 2,
                'attackConsequential': 2,
                'thwart': 1,
                'thwartConsequential': 1,
                'hitPoints': 6,
                'paramsToPlay': {
                    'superhero.currentSide.traits': TRAIT_GUARDIAN,
                },
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_CHARACTER_DEFENDED_ATTACK,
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
        '_id': 'basic-cosmo',
        'classification': CLASSIFICATION_BASIC,
        'order': 17020,
        'card': {
            'type': CARD_TYPE_ALLY,
            'params': {
                'name': 'Cosmo',
                'set': CLASSIFICATION_BASIC,
                'image': 'aspect/basic/allies/17020.png',
                'traits': [TRAIT_GUARDIAN],
                'unique': true,
                'cost': 2,
                'resources': [RESOURCE_MENTAL],
                'classification': CLASSIFICATION_BASIC,
                'attack': 1,
                'thwart': 1,
                'attackConsequential': 1,
                'thwartConsequential': 1,
                'hitPoints': 2,
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': [
                                TRIGGER_THIS_ATTACK,
                                TRIGGER_THIS_THWARTS,
                            ],
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'target': TARGET_ANY_DECK,
                                    'dialogTitle': 'Elige un mazo',
                                    'effects': [
                                        {
                                            'type': EFFECT_CHOOSE_CARD_TYPE,
                                            'params': {
                                                'target': TARGET_PARENT,
                                                'excludeCardTypes': [
                                                    CARD_TYPE_VILLAIN,
                                                    CARD_TYPE_HERO,
                                                    CARD_TYPE_ALTEREGO,
                                                    CARD_TYPE_MAIN_SCHEME_A_CARD,
                                                    CARD_TYPE_MAIN_SCHEME_B_CARD,
                                                ],
                                            },
                                        },
                                        {
                                            'type': EFFECT_DISCARD_FROM_DECK,
                                            'params': {
                                                'target': TARGET_PARENT,
                                                'count': 1,
                                                'showDialog': true,
                                            },
                                        },
                                        {
                                            'type': EFFECT_DO_IF,
                                            'params': {
                                                'condition': {
                                                    'effects.1.cards.0.type': {
                                                        'operator': 'eq',
                                                        'path': 'namedCardType',
                                                    },
                                                },
                                                'effect': {
                                                    'type': EFFECT_PREVENT_CONSEQUENTIAL_DAMAGE,
                                                    'params': {},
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
        _id: 'basic-drax',
        classification: CLASSIFICATION_BASIC,
        order: 18019,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Drax',
                set: CLASSIFICATION_BASIC,
                image: 'aspect/basic/allies/18019.png',
                traits: [TRAIT_GUARDIAN],
                unique: true,
                cost: 3,
                resources: [RESOURCE_PHYSICAL],
                classification: CLASSIFICATION_BASIC,
                paramsToPlay: {
                    'superhero.traits': TRAIT_GUARDIAN,
                },
                thwart: 1,
                attack: 3,
                thwartConsequential: 1,
                attackConsequential: 1,
                hitPoints: 4,
                abilities: [
                    {
                        type: ABILITY_CONSTANT,
                        params: {
                            validation: {
                                type: EFFECT_CANNOT_ATTACK,
                                params: {
                                    targetCondition: {isMinion: true},
                                    effectCondition: {
                                        'effect.character.name': 'Drax',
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
        _id: 'basic-gamora',
        classification: CLASSIFICATION_BASIC,
        order: 19020,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Gamora',
                set: CLASSIFICATION_BASIC,
                image: 'aspect/basic/allies/19020.png',
                traits: [TRAIT_GUARDIAN],
                unique: true,
                cost: 3,
                resources: [RESOURCE_ENERGY],
                classification: CLASSIFICATION_BASIC,
                paramsToPlay: {
                    'superhero.currentSide.traits': TRAIT_GUARDIAN,
                },
                attack: 2,
                attackConsequential: 1,
                thwart: 1,
                thwartConsequential: 1,
                hitPoints: 3,
                abilities: [
                    {
                        type: ABILITY_HERO_RESPONSE,
                        params: {
                            trigger: [
                                TRIGGER_THIS_ATTACK,
                                TRIGGER_THIS_THWARTS,
                            ],
                            effect: {
                                type: EFFECT_DISCARD_UNTIL,
                                params: {
                                    target: TARGET_YOU,
                                    condition: {
                                        isEvent: true,
                                    },
                                    showDiscardedCards: true,
                                    thenEffect: {
                                        type: EFFECT_MOVE_TO_HAND,
                                        params: {
                                            target: TARGET_SOURCE,
                                            source: 'selectedCards',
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
        _id: 'basic-starlord',
        classification: CLASSIFICATION_BASIC,
        order: 20016,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Starlord',
                subtitle: 'Peter Quill',
                set: CLASSIFICATION_BASIC,
                image: 'aspect/basic/allies/20016.png',
                traits: [TRAIT_GUARDIAN],
                unique: true,
                cost: 2,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_BASIC,
                hitPoints: 3,
                attack: 2,
                attackConsequential: 1,
                thwart: 2,
                thwartConsequential: 1,
                abilities: [
                    {
                        type: ABILITY_CONSTANT,
                        params: {
                            hideDialog: true,
                            trigger: TRIGGER_THIS_ATTACK,
                            effect: {
                                type: EFFECT_MODIFY_ATTACK,
                                params: {
                                    target: TARGET_EFFECT,
                                    modify: {
                                        keywords: {
                                            ranged: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                    {
                        type: ABILITY_FORCED_RESPONSE,
                        params: {
                            trigger: TRIGGER_CARD_ENTER_PLAY,
                            effect: {
                                type: EFFECT_DEAL_ENCOUNTER,
                                params: {
                                    target: TARGET_YOU,
                                    count: 1,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
    {
        _id: 'basic-blade',
        classification: CLASSIFICATION_BASIC,
        order: 21019,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Blade',
                subtitle: 'Eric Brooks',
                set: CLASSIFICATION_BASIC,
                image: 'aspect/basic/allies/21019.png',
                traits: [TRAIT_AVENGER, TRAIT_VAMPIRE],
                unique: true,
                cost: 1,
                resources: [RESOURCE_PHYSICAL],
                classification: CLASSIFICATION_BASIC,
                hitPoints: 3,
                attack: 2,
                thwart: 1,
                abilities: [TRIGGER_THIS_ATTACK, TRIGGER_THIS_THWARTS].map(trigger => ({
                    type: ABILITY_FORCED_RESPONSE,
                    params: {
                        trigger,
                        effect: {
                            type: EFFECT_CHOOSE,
                            params: {
                                options: [
                                    {
                                        type: EFFECT_SPEND,
                                        params: {
                                            resources: [RESOURCE_PHYSICAL],
                                            excludeGenerators: true,
                                            title: 'Gasta un recurso [p] de tu mano',
                                        },
                                    },
                                    {
                                        type: EFFECT_DISCARD_GAME,
                                        params: {
                                            target: TARGET_THIS,
                                            title: 'Descarta a Blade',
                                        },
                                    },
                                ],
                            },
                        },
                    },
                })),
            },
        },
    },
    {
        _id: 'basic-martinex',
        classification: CLASSIFICATION_BASIC,
        order: 21065,
        card: {
            type: CARD_TYPE_ALLY,
            params: {
                name: 'Martinex',
                subtitle: "T'Naga",
                set: CLASSIFICATION_BASIC,
                image: 'aspect/basic/allies/21065.png',
                traits: [TRAIT_GUARDIAN],
                unique: true,
                cost: 3,
                resources: [RESOURCE_ENERGY],
                classification: CLASSIFICATION_BASIC,
                hitPoints: 4,
                attack: 1,
                attackConsequential: 1,
                thwart: 1,
                thwartConsequential: 1,
                abilities: [
                    {
                        type: ABILITY_CONSTANT,
                        params: {
                            workInHand: true,
                            trigger: TRIGGER_THIS_PLAY_CARD,
                            condition: {
                                'player.superhero.traits': TRAIT_GUARDIAN,
                            },
                            effect: {
                                type: EFFECT_MODIFY_COST,
                                params: {
                                    target: TARGET_EFFECT,
                                    count: -1,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
];
