import {
    ABILITY_WHEN_REVEALED,
    CALC_THREAT,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    EFFECT_ASSIGN_DAMAGE,
    EFFECT_CONFUSE,
    EFFECT_DO_IF_CARD_GAME,
    EFFECT_PLACE_THREAT,
    EFFECT_SURGE,
    TARGET_ALL_HEROES_ALLIES,
    TARGET_CARD,
    TARGET_YOU,
} from 'mc-shared';

import {hydraTerrorist} from '../shared/minions.js';
import {withCardSet} from '../with-card-set.js';

const BOMB_THREAT_NAME = 'Amenaza de bomba';
const hydraTerroristInBombScare = withCardSet(hydraTerrorist, 'bomb-scare');

const bombThreat = {
    'type': CARD_TYPE_SIDE_SCHEME_SCENARIO,
    'params': {
        'name': BOMB_THREAT_NAME,
        'set': 'bomb-scare',
        'image': 'sets/bomb-scare/01109.png',
        'boost': 2,
        'icons': {
            'acceleration': 1
        },
        'startingThreat': 2,
        'abilities': [
            {
                'type': ABILITY_WHEN_REVEALED,
                'params': {
                    'effect': {
                        'type': EFFECT_PLACE_THREAT,
                        'params': {
                            'threat': [
                                1,
                                true
                            ],
                            'target': TARGET_CARD
                        }
                    }
                }
            }
        ]
    }
};

const explosion = {
    'type': CARD_TYPE_TREACHERY,
    'params': {
        'name': 'Explosión',
        'set': 'bomb-scare',
        'image': 'sets/bomb-scare/01111.png',
        'boost': 2,
        'abilities': [
            {
                'type': ABILITY_WHEN_REVEALED,
                'params': {
                    'effect': {
                        'type': EFFECT_DO_IF_CARD_GAME,
                        'params': {
                            'condition': {
                                'name': BOMB_THREAT_NAME
                            },
                            'effect': {
                                'type': EFFECT_ASSIGN_DAMAGE,
                                'params': {
                                    'target': TARGET_ALL_HEROES_ALLIES,
                                    'paramsCalc': {
                                        'target': 'cardCondition',
                                        'formula': CALC_THREAT
                                    }
                                }
                            },
                            'effectNot': {
                                'type': EFFECT_SURGE
                            }
                        }
                    }
                }
            }
        ]
    }
};

const falseAlarm = {
    'type': CARD_TYPE_TREACHERY,
    'params': {
        'name': 'Falsa Alarma',
        'set': 'bomb-scare',
        'image': 'sets/bomb-scare/01112.png',
        'boost': 1,
        'abilities': [
            {
                'type': ABILITY_WHEN_REVEALED,
                'params': {
                    'effect': {
                        'type': EFFECT_CONFUSE,
                        'params': {
                            'target': TARGET_YOU
                        }
                    },
                    'ifNot': {
                        'type': EFFECT_SURGE,
                        'params': {}
                    }
                }
            }
        ]
    }
};

export default {
    '_id': 'bomb-scare',
    'config': {
        'name': BOMB_THREAT_NAME,
        'standard': false,
        'cards': [
            {
                'count': 1,
                'card': bombThreat
            },
            {
                'count': 2,
                'card': hydraTerroristInBombScare
            },
            {
                'count': 1,
                'card': explosion
            },
            {
                'count': 2,
                'card': falseAlarm
            }
        ]
    }
};
