import {
    CLASSIFICATION_LEADERSHIP,
    ABILITY_ACTION,
    ABILITY_CONSTANT,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_INTERRUPT,
    ABILITY_RESPONSE,
    CARD_TYPE_ALLY,
    CARD_TYPE_SUPPORT,
    EFFECT_CHAINED,
    EFFECT_DISCARD_GAME,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_PREVENT_DEFEAT,
    EFFECT_MODIFY_HIT_POINTS,
    EFFECT_MODIFY_MAX_ALLIES,
    EFFECT_PLACE_COUNTERS,
    EFFECT_PUT_PLAY,
    EFFECT_RETURN_HAND,
    EFFECT_SEARCH_CARDS,
    PLACE_HAND,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_ANY_PLAYER,
    TARGET_ALL_ALLIES_YOU_CONTROL,
    TARGET_ALL_ALLIES,
    TARGET_EFFECT,
    TARGET_PLAYER,
    TARGET_THIS,
    TARGET_TRIGGERED_CARD,
    TARGET_YOU,
    TRAIT_CONDITION,
    TRAIT_LOCATION,
    TRAIT_SHIELD,
    TRAIT_SKILL,
    TRAIT_AVENGER,
    TRAIT_GROUP,
    TRAIT_TACTIC,
    TRAIT_VEHICLE,
    TRAIT_WEAPON,
    TRIGGER_CHARACTER_WOULD_BE_DEFEATED,
    TRIGGER_CHARACTER_GET_HIT_POINTS,
    TRIGGER_CHARACTER_GET_ATTACK,
    TRIGGER_CHARACTER_GET_THWART,
    TRIGGER_PLAYER_TURN_START,
    TRIGGER_ROUND_ENDS,
    TRIGGER_YOU_ALLY_ATTACK,
    TRIGGER_YOUR_PLAYER_GET_MAX_ALLIES
} from 'mc-shared';

export default [
    {
        '_id': 'leadership-el-triskelion',
        'aspect': 'leadership',
        'order': 6,
        'card': {
            'type': CARD_TYPE_SUPPORT,
            'params': {
                'name': 'El Triskelion',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/supports/01073.png',
                'traits': [
                    TRAIT_LOCATION,
                    TRAIT_SHIELD
                ],
                'unique': true,
                'cost': 1,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'name': 'El Triskelion',
                            'trigger': TRIGGER_YOUR_PLAYER_GET_MAX_ALLIES,
                            'effect': {
                                'type': EFFECT_MODIFY_MAX_ALLIES,
                                'params': {
                                    'count': 1
                                }
                            }
                        }
                    }
                ]
            }
        }
    }
    ,
    {
        '_id': 'leadership-quinjet',
        'aspect': 'leadership',
        'order': 20,
        'card': {
            'type': CARD_TYPE_SUPPORT,
            'params': {
                'name': 'Quinjet',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/supports/03019.png',
                'traits': [
                    TRAIT_AVENGER,
                    TRAIT_VEHICLE
                ],
                'cost': 1,
                'resources': [
                    RESOURCE_ENERGY
                ],
                'classification': 'leadership',
                'abilities': [
                    {
                        'type': ABILITY_RESPONSE,
                        'params': {
                            'trigger': TRIGGER_PLAYER_TURN_START,
                            'effect': {
                                'type': EFFECT_PLACE_COUNTERS,
                                'params': {
                                    'target': TARGET_THIS,
                                    'counters': 1
                                }
                            }
                        }
                    },
                    {
                        'type': ABILITY_ACTION,
                        'params': {
                            'name': 'Poner en juego un Aliado Vengador',
                            'effect': {
                                'type': EFFECT_CHAINED,
                                'params': {
                                    'outputParams': [
                                        'selectedCard'
                                    ],
                                    'effects': [
                                        {
                                            'type': EFFECT_SEARCH_CARDS,
                                            'params': {
                                                'locations': [
                                                    PLACE_HAND
                                                ],
                                                'filter': {
                                                    'type': CARD_TYPE_ALLY,
                                                    'traits': TRAIT_AVENGER,
                                                    'cost': {
                                                        'operator': '<=',
                                                        'paramsCalc': {
                                                            'target': 'card.counters'
                                                        },
                                                        'defaultValue': 0
                                                    }
                                                },
                                                'onlyPlayable': true,
                                                'showCancel': true,
                                                'requireMatch': true
                                            }
                                        },
                                        {
                                            'type': EFFECT_PUT_PLAY,
                                            'params': {
                                                'target': TARGET_YOU,
                                                'requirePlayable': true
                                            }
                                        }
                                    ],
                                    'thenEffect': {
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
    }
    ,
    {
        '_id': 'leadership-entrenamiento-en-equipo',
        'aspect': 'leadership',
        'order': 40,
        'card': {
            'type': CARD_TYPE_SUPPORT,
            'params': {
                'name': 'Entrenamiento en equipo',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/supports/04016.png',
                'traits': [
                    TRAIT_CONDITION
                ],
                'cost': 2,
                'resources': [
                    RESOURCE_PHYSICAL
                ],
                'classification': 'leadership',
                'controllerTarget': TARGET_ANY_PLAYER,
                'maximum': {
                    'count': 1,
                    'target': TARGET_PLAYER
                },
                'abilities': [
                    {
                        'type': ABILITY_CONSTANT,
                        'params': {
                            'trigger': TRIGGER_CHARACTER_GET_HIT_POINTS,
                            'effect': {
                                'type': EFFECT_MODIFY_HIT_POINTS,
                                'params': {
                                    'target': TARGET_ALL_ALLIES_YOU_CONTROL,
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
        '_id': 'leadership-practicas-de-tiro',
        'aspect': 'leadership',
        'order': 17017,
        'card': {
            'type': CARD_TYPE_SUPPORT,
            'params': {
                'name': 'Prácticas de tiro',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/supports/17017.png',
                'traits': [TRAIT_SKILL],
                'cost': 0,
                'resources': [RESOURCE_MENTAL],
                'classification': CLASSIFICATION_LEADERSHIP,
                'abilities': [
                    {
                        'type': ABILITY_INTERRUPT,
                        'params': {
                            'trigger': TRIGGER_YOU_ALLY_ATTACK,
                            'condition': {
                                'effect.character.attached': {
                                    'some': {
                                        'isUpgrade': true,
                                        'traits': TRAIT_WEAPON,
                                    },
                                },
                            },
                            'arrow': {
                                'type': EFFECT_DISCARD_GAME,
                                'params': {
                                    'target': TARGET_THIS,
                                },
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
        _id: 'leadership-reagrupamiento',
        aspect: CLASSIFICATION_LEADERSHIP,
        order: 19032,
        card: {
            type: CARD_TYPE_SUPPORT,
            params: {
                name: 'Reagrupamiento',
                set: CLASSIFICATION_LEADERSHIP,
                image: 'aspect/leadership/supports/19032.png',
                traits: [TRAIT_TACTIC],
                cost: 1,
                resources: [RESOURCE_MENTAL],
                classification: CLASSIFICATION_LEADERSHIP,
                abilities: [
                    {
                        type: ABILITY_INTERRUPT,
                        params: {
                            trigger: TRIGGER_CHARACTER_WOULD_BE_DEFEATED,
                            triggerParams: {
                                target: TARGET_ALL_ALLIES,
                            },
                            condition: {
                                'effect.activation.effect.isEnemyAttack': true,
                            },
                            effect: {
                                type: EFFECT_CHAINED,
                                params: {
                                    effects: [
                                        {
                                            type: EFFECT_PREVENT_DEFEAT,
                                            params: {
                                                target: TARGET_EFFECT,
                                            },
                                        },
                                        {
                                            type: EFFECT_RETURN_HAND,
                                            params: {
                                                target: TARGET_TRIGGERED_CARD,
                                                toOwner: true,
                                            },
                                        },
                                    ],
                                },
                            },
                        },
                    },
                    {
                        type: ABILITY_FORCED_INTERRUPT,
                        params: {
                            trigger: TRIGGER_ROUND_ENDS,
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
    {
        _id: 'leadership-poderosos-vengadores',
        aspect: CLASSIFICATION_LEADERSHIP,
        order: 21015,
        card: {
            type: CARD_TYPE_SUPPORT,
            params: {
                name: 'Poderosos Vengadores',
                set: CLASSIFICATION_LEADERSHIP,
                image: 'aspect/leadership/supports/21015.png',
                traits: [TRAIT_GROUP],
                cost: 3,
                resources: [RESOURCE_ENERGY],
                classification: CLASSIFICATION_LEADERSHIP,
                controllerTarget: TARGET_ANY_PLAYER,
                maximum: {
                    count: 1,
                    target: TARGET_PLAYER,
                    condition: {
                        traits: TRAIT_GROUP,
                    },
                },
                abilities: [
                    {
                        type: ABILITY_CONSTANT,
                        params: {
                            hideDialog: true,
                            trigger: TRIGGER_CHARACTER_GET_ATTACK,
                            triggerParams: {
                                target: TARGET_ALL_ALLIES_YOU_CONTROL,
                            },
                            condition: {
                                'player.friends': {
                                    every: {traits: TRAIT_AVENGER},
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
                        type: ABILITY_CONSTANT,
                        params: {
                            hideDialog: true,
                            trigger: TRIGGER_CHARACTER_GET_THWART,
                            triggerParams: {
                                target: TARGET_ALL_ALLIES_YOU_CONTROL,
                            },
                            condition: {
                                'player.friends': {
                                    every: {traits: TRAIT_AVENGER},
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
                ],
            },
        },
    },
];
