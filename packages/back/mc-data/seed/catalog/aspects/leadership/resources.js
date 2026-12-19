import {
    CLASSIFICATION_LEADERSHIP,
    ABILITY_HERO_RESPONSE,
    ABILITY_RESOURCE,
    CALC_COUNT,
    CARD_TYPE_RESOURCE,
    EFFECT_HEAL,
    EFFECT_GENERATE_RESOURCES_FROM_CALC,
    RESOURCE_WILD,
    TARGET_DECK,
    TARGET_ALLY_YOU_CONTROL,
    TRIGGER_THIS_SPEND,
} from 'mc-shared';

export default [
    {
        '_id': 'leadership-el-poder-del-liderazgo',
        'aspect': 'leadership',
        'order': 5,
        'card': {
            'type': CARD_TYPE_RESOURCE,
            'params': {
                'name': 'El poder del liderazgo',
                'set': CLASSIFICATION_LEADERSHIP,
                'image': 'aspect/leadership/resources/01072.png',
                'resources': [
                    {
                        'condition': {
                            'card.set': 'leadership'
                        },
                        'costOnly': true,
                        'resources': [
                            RESOURCE_WILD,
                            RESOURCE_WILD
                        ]
                    },
                    {
                        'resources': [
                            RESOURCE_WILD
                        ]
                    }
                ],
                'maximum': {
                    'count': 2,
                    'target': TARGET_DECK
                },
                'classification': 'leadership'
            }
        }
    },
    {
        _id: 'leadership-todos-juntos',
        aspect: CLASSIFICATION_LEADERSHIP,
        order: 21018,
        card: {
            type: CARD_TYPE_RESOURCE,
            params: {
                name: 'Todos juntos',
                set: CLASSIFICATION_LEADERSHIP,
                image: 'aspect/leadership/resources/21018.png',
                classification: CLASSIFICATION_LEADERSHIP,
                abilities: [
                    {
                        type: ABILITY_RESOURCE,
                        params: {
                            resource: RESOURCE_WILD,
                            effect: {
                                type: EFFECT_GENERATE_RESOURCES_FROM_CALC,
                                params: {
                                    resourceType: RESOURCE_WILD,
                                    countCalc: {
                                        target: 'player.allies',
                                        formula: CALC_COUNT,
                                        max: 3,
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
        _id: 'leadership-innovacion',
        aspect: CLASSIFICATION_LEADERSHIP,
        order: 21058,
        card: {
            type: CARD_TYPE_RESOURCE,
            params: {
                name: 'Innovación',
                set: CLASSIFICATION_LEADERSHIP,
                image: 'aspect/leadership/resources/21058.png',
                resources: [RESOURCE_WILD],
                maximum: {
                    count: 1,
                    target: TARGET_DECK,
                },
                classification: CLASSIFICATION_LEADERSHIP,
                abilities: [
                    {
                        type: ABILITY_HERO_RESPONSE,
                        params: {
                            trigger: TRIGGER_THIS_SPEND,
                            effect: {
                                type: EFFECT_HEAL,
                                params: {
                                    target: TARGET_ALLY_YOU_CONTROL,
                                    damage: 1,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
];
