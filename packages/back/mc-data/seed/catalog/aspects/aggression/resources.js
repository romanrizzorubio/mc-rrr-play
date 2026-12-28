import {
    ABILITY_HERO_RESPONSE,
    CLASSIFICATION_AGGRESSION,
    CARD_TYPE_RESOURCE,
    EFFECT_DEAL_DAMAGE,
    RESOURCE_WILD,
    TARGET_DECK,
    TARGET_VILLAIN,
    TRIGGER_THIS_SPEND,
} from 'mc-shared';

export default [
    {
        '_id': 'aggression-the-power-of-aggression',
        'aspect': 'aggression',
        'order': 5,
        'card': {
            'type': CARD_TYPE_RESOURCE,
            'params': {
                'name': 'El poder de la agresividad',
                'set': CLASSIFICATION_AGGRESSION,
                'image': 'aspect/aggression/resources/01055.png',
                'resources': [
                    {
                        'condition': {
                            'card.set': 'aggression'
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
                'classification': 'aggression'
            }
        }
    },
    {
        _id: 'aggression-audacia',
        aspect: CLASSIFICATION_AGGRESSION,
        order: 21046,
        card: {
            type: CARD_TYPE_RESOURCE,
            params: {
                name: 'Audacia',
                set: CLASSIFICATION_AGGRESSION,
                image: 'aspect/aggression/resources/21046.png',
                resources: [RESOURCE_WILD],
                maximum: {
                    count: 1,
                    target: TARGET_DECK,
                },
                classification: CLASSIFICATION_AGGRESSION,
                abilities: [
                    {
                        type: ABILITY_HERO_RESPONSE,
                        params: {
                            trigger: TRIGGER_THIS_SPEND,
                            effect: {
                                type: EFFECT_DEAL_DAMAGE,
                                params: {
                                    target: TARGET_VILLAIN,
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
