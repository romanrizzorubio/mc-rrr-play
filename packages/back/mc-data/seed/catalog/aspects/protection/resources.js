import {
    ABILITY_HERO_RESPONSE,
    CLASSIFICATION_PROTECTION,
    CARD_TYPE_RESOURCE,
    EFFECT_HEAL,
    RESOURCE_WILD,
    TARGET_DECK,
    TARGET_YOUR_HERO,
    TRIGGER_THIS_SPEND,
} from 'mc-shared';

export default [
    {
        '_id': 'protection-el-poder-de-la-proteccion',
        'aspect': 'protection',
        'order': 4,
        'card': {
            'type': CARD_TYPE_RESOURCE,
            'params': {
                'name': 'El poder de la protección',
                'set': CLASSIFICATION_PROTECTION,
                'image': 'aspect/protection/resources/01079.png',
                'resources': [
                    {
                        'condition': {
                            'card.classification': 'protection'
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
                'classification': 'protection'
            }
        }
    },
    {
        _id: 'protection-preservacion',
        aspect: CLASSIFICATION_PROTECTION,
        order: 21064,
        card: {
            type: CARD_TYPE_RESOURCE,
            params: {
                name: 'Preservación',
                set: CLASSIFICATION_PROTECTION,
                image: 'aspect/protection/resources/21064.png',
                resources: [RESOURCE_WILD],
                maximum: {
                    count: 1,
                    target: TARGET_DECK,
                },
                classification: CLASSIFICATION_PROTECTION,
                abilities: [
                    {
                        type: ABILITY_HERO_RESPONSE,
                        params: {
                            trigger: TRIGGER_THIS_SPEND,
                            effect: {
                                type: EFFECT_HEAL,
                                params: {
                                    target: TARGET_YOUR_HERO,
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
