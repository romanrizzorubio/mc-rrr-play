import {
    ABILITY_HERO_RESPONSE,
    CLASSIFICATION_JUSTICE,
    CARD_TYPE_RESOURCE,
    EFFECT_REMOVE_THREAT,
    RESOURCE_WILD,
    TARGET_DECK,
    TARGET_MAIN_SCHEME,
    TRIGGER_THIS_SPEND,
} from 'mc-shared';

export default [
    {
        '_id': 'justice-the-power-of-justice',
        'aspect': 'justice',
        'order': 4,
        'card': {
            'type': CARD_TYPE_RESOURCE,
            'params': {
                'name': 'El poder de la justicia',
                'set': CLASSIFICATION_JUSTICE,
                'image': 'aspect/justice/resources/01062.png',
                'resources': [
                    {
                        'condition': {
                            'card.set': 'justice'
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
                'classification': 'justice'
            }
        }
    },
    {
        _id: 'justice-determinacion',
        aspect: CLASSIFICATION_JUSTICE,
        order: 21052,
        card: {
            type: CARD_TYPE_RESOURCE,
            params: {
                name: 'Determinación',
                set: CLASSIFICATION_JUSTICE,
                image: 'aspect/justice/resources/21052.png',
                resources: [RESOURCE_WILD],
                maximum: {
                    count: 1,
                    target: TARGET_DECK,
                },
                classification: CLASSIFICATION_JUSTICE,
                abilities: [
                    {
                        type: ABILITY_HERO_RESPONSE,
                        params: {
                            trigger: TRIGGER_THIS_SPEND,
                            effect: {
                                type: EFFECT_REMOVE_THREAT,
                                params: {
                                    target: TARGET_MAIN_SCHEME,
                                    threat: 1,
                                },
                            },
                        },
                    },
                ],
            },
        },
    },
];
