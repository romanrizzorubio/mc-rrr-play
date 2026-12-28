import {
    ABILITY_FORCED_RESPONSE,
    CARD_TYPE_ATTACHMENT,
    EFFECT_ATTACH,
    TARGET_ATTACKER,
    TARGET_ATTACHED,
    TARGET_VILLAIN,
    TRAIT_INFINITY_STONE,
    TRIGGER_CHARACTER_TAKES_DAMAGE,
} from 'mc-shared';

const SET = 'power-stone';

const gemOfPower = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: 'Gema del Poder',
        set: SET,
        image: 'sets/power-stone/16149.png',
        unique: true,
        traits: [TRAIT_INFINITY_STONE],
        keywords: {
            permanent: true,
            setup: true,
        },
        attack: 1,
        scheme: 1,
        attach: TARGET_VILLAIN,
        boost: 0,
        abilities: [
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_CHARACTER_TAKES_DAMAGE,
                    triggerParams: {
                        target: TARGET_ATTACHED,
                    },
                    condition: [
                        {
                            'effect.isAttack': true,
                            'attack.character.isHero': true,
                            triggeredTargetDamage: '>2',
                        },
                        {
                            'effect.isAttack': true,
                            'attack.character.isVillain': true,
                            triggeredTargetDamage: '>2',
                        },
                    ],
                    effect: {
                        type: EFFECT_ATTACH,
                        params: {
                            target: TARGET_ATTACKER,
                        },
                    },
                },
            },
        ],
    },
};

export default {
    _id: SET,
    config: {
        name: 'Gema del poder',
        standard: false,
        cards: [
            {count: 1, card: gemOfPower},
        ],
    },
};
