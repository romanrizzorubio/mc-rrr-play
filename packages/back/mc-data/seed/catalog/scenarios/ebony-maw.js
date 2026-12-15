import {
    ABILITY_CONSTANT,
    ABILITY_FORCED_INTERRUPT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_ACTION,
    ABILITY_WHEN_REVEALED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_ENVIRONMENT,
    CARD_TYPE_MAIN_SCHEME_A_CARD,
    CARD_TYPE_MAIN_SCHEME_B_CARD,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    CARD_TYPE_VILLAIN,
    DECK_POSITION_SHUFFLE,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_CANNOT,
    EFFECT_CONFUSE,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_GAME,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DISCARD_UNTIL,
    EFFECT_DO_IF,
    EFFECT_EXHAUST,
    EFFECT_FOR_EACH,
    EFFECT_MOVE_TO_DECK,
    EFFECT_PLACE_COUNTERS,
    EFFECT_PLACE_THREAT,
    EFFECT_PREVENT_DAMAGE,
    EFFECT_PUT_PLAY,
    EFFECT_REMOVE_COUNTER,
    EFFECT_RESOLVE_CARDS_IN_ORDER,
    EFFECT_SET_CONTROLLER,
    EFFECT_SPEND,
    EFFECT_STUN,
    EFFECT_SURGE,
    EFFECT_TAKE_DAMAGE,
    KEYWORD_SURGE,
    OPERATOR_MAX,
    RESOURCE_ENERGY,
    RESOURCE_PHYSICAL,
    TARGET_ALL_CHARACTERS_YOU_CONTROL,
    TARGET_ALL_PLAYERS,
    TARGET_ALL_UPGRADES_YOU_CONTROL,
    TARGET_ATTACHED,
    TARGET_ENCOUNTER_DECK,
    TARGET_EFFECT,
    TARGET_FRIENDLY_CHARACTER,
    TARGET_MAIN_SCHEME,
    TARGET_SCENARIO,
    TARGET_SOURCE,
    TARGET_THIS,
    TARGET_YOU,
    TARGET_VILLAIN,
    TARGET_YOUR_HERO,
    TARGET_YOUR_SUPERHERO,
    TRAIT_BLACK_ORDER,
    TRAIT_MYSTIC,
    TRAIT_SPELL,
    TRIGGER_CHARACTER_ATTACKED,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
    TRIGGER_THIS_COUNTERS_REMOVED,
    TRIGGER_VILLAIN_ACTIVATES,
    TRIGGER_PLAYER_CAN_READY,
} from 'mc-shared';

const SET = 'ebony-maw';
const IMAGE_FOLDER = `scenarios/${SET}`;
const VILLAIN_NAME = 'Fauces Negras';
const ABJURATION_NAME = 'Abjuración';
const RETENTION_NAME = 'Retención';
const MAIN_SCHEME_STAGE_1_NAME = 'Ataque a Sapiencial';
const MAIN_SCHEME_STAGE_2_NAME = 'La Gema del Poder';
const SPELL_ENTRY_DIALOG_TITLE = 'Hechizo que entra en juego';

const placeInvocationCountersOnEntry = counters => ({
    type: ABILITY_CONSTANT,
    params: {
        trigger: TRIGGER_CARD_ENTER_PLAY,
        effect: {
            type: EFFECT_PLACE_COUNTERS,
            params: {
                target: TARGET_THIS,
                counters,
                maxCounters: counters,
            },
        },
    },
});

const giveSpellToRevealingPlayerOnEntry = () => ({
    type: ABILITY_CONSTANT,
    params: {
        trigger: TRIGGER_CARD_ENTER_PLAY,
        effect: {
            type: EFFECT_SET_CONTROLLER,
            params: {
                target: TARGET_THIS,
                controller: 'player',
            },
        },
    },
});

const lastInvocationCounterRemoved = effects => ({
    type: ABILITY_FORCED_RESPONSE,
    params: {
        trigger: TRIGGER_THIS_COUNTERS_REMOVED,
        condition: {'effect.selectedTarget.counters': 0},
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_DISCARD_GAME,
                        params: {target: TARGET_THIS},
                    },
                    ...effects,
                ],
            },
        },
    },
});

const discardLastSpellEnvironment = () => ({
    type: EFFECT_FOR_EACH,
    params: {
        target: TARGET_ALL_PLAYERS,
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_DISCARD_UNTIL,
                        params: {
                            condition: {isEnvironment: true, traits: TRAIT_SPELL},
                            showDiscardedCards: true,
                            target: TARGET_ENCOUNTER_DECK,
                        },
                    },
                    {
                        type: EFFECT_PUT_PLAY,
                        params: {
                            cardSource: 'selectedCard',
                            controller: 'forEachTarget',
                            putInPlayDialogTitle: SPELL_ENTRY_DIALOG_TITLE,
                            showPutInPlayDialog: true,
                            target: TARGET_YOU,
                        },
                    },
                ],
            },
        },
    },
});

const shuffleEncounterDiscardIntoDeck = () => ({
    type: EFFECT_MOVE_TO_DECK,
    params: {
        cards: 'player.match.scenario.deck.discardPile',
        position: DECK_POSITION_SHUFFLE,
        target: TARGET_SCENARIO,
    },
});

const spellEnvironmentReveal = () => ({
    type: ABILITY_WHEN_REVEALED,
    params: {
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    shuffleEncounterDiscardIntoDeck(),
                    discardLastSpellEnvironment(),
                ],
            },
        },
    },
});

const forEachSpellEnvironment = effectDefinition => ({
    type: EFFECT_FOR_EACH,
    params: {
        target: TARGET_SOURCE,
        source: 'player.gameZone.cards',
        condition: {isEnvironment: true, traits: TRAIT_SPELL},
        effect: effectDefinition,
    },
});

const agentOfThanos = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: 'Agente de Thanos',
        set: SET,
        image: `${IMAGE_FOLDER}/21080.png`,
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED_ALTEREGO,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                forEachSpellEnvironment({
                                    type: EFFECT_PLACE_THREAT,
                                    params: {
                                        target: TARGET_MAIN_SCHEME,
                                        threat: 1,
                                    },
                                }),
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            'effects.0.results': {
                                                some: {
                                                    threat: '>0',
                                                    'placedTargets.length': '>0',
                                                },
                                            },
                                        },
                                        effectNot: {type: EFFECT_SURGE},
                                    },
                                },
                            ],
                        },
                    },
                },
            },
            {
                type: ABILITY_WHEN_REVEALED_HERO,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                forEachSpellEnvironment({
                                    type: EFFECT_DEAL_DAMAGE,
                                    params: {
                                        target: TARGET_YOUR_HERO,
                                        damage: 1,
                                    },
                                }),
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            'effects.0.results': {
                                                some: {dealtDamage: '>0'},
                                            },
                                        },
                                        effectNot: {type: EFFECT_SURGE},
                                    },
                                },
                            ],
                        },
                    },
                },
            },
        ],
    },
};

const channelingTrance = {
    type: CARD_TYPE_TREACHERY,
    params: {
        name: 'Trance canalizador',
        set: SET,
        image: `${IMAGE_FOLDER}/21081.png`,
        boost: 1,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_CHAINED,
                        params: {
                            effects: [
                                forEachSpellEnvironment({
                                    type: EFFECT_REMOVE_COUNTER,
                                    params: {
                                        target: TARGET_SOURCE,
                                        source: 'card',
                                        count: 1,
                                        allowZero: true,
                                    },
                                }),
                                {
                                    type: EFFECT_DO_IF,
                                    params: {
                                        condition: {
                                            'effects.0.results.length': 0,
                                        },
                                        effect: {
                                            type: EFFECT_CHAINED,
                                            params: {
                                                effects: [
                                                    {
                                                        type: EFFECT_DISCARD_UNTIL,
                                                        params: {
                                                            condition: {
                                                                isEnvironment: true,
                                                                traits: TRAIT_SPELL,
                                                            },
                                                            target: TARGET_ENCOUNTER_DECK,
                                                            showDiscardedCards: true,
                                                        },
                                                    },
                                                    {
                                                        type: EFFECT_PUT_PLAY,
                                                        params: {
                                                            cardSource: 'selectedCard',
                                                            controller: 'player',
                                                            target: TARGET_YOU,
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
            },
        ],
    },
};

const abjuration = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: ABJURATION_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21082.png`,
        boost: 3,
        attach: {
            target: TARGET_VILLAIN,
            condition: {name: VILLAIN_NAME},
        },
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
                    triggerParams: {target: TARGET_ATTACHED},
                    effect: {
                        type: EFFECT_PREVENT_DAMAGE,
                        params: {
                            target: TARGET_EFFECT,
                            preventAll: true,
                        },
                    },
                },
            },
            {
                type: ABILITY_FORCED_RESPONSE,
                params: {
                    trigger: TRIGGER_CHARACTER_ATTACKED,
                    triggerParams: {target: TARGET_ATTACHED},
                    condition: {
                        'effect.isAttack': true,
                        'triggerAbility.card.abilities.0.effect.preventedDamage': '>1',
                        'triggerAbility.card.abilities.0.effect.preventedDamageTriggerEffect': {
                            path: 'effect',
                            operator: 'eq',
                        },
                    },
                    effect: {
                        type: EFFECT_DISCARD_GAME,
                        params: {target: TARGET_THIS},
                    },
                },
            },
        ],
    },
};

const retention = {
    type: CARD_TYPE_ATTACHMENT,
    params: {
        name: RETENTION_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21083.png`,
        boost: 2,
        attach: {
            target: TARGET_FRIENDLY_CHARACTER,
            condition: {
                attack: {operator: OPERATOR_MAX},
            },
        },
        abilities: [
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_CARD_ENTER_PLAY,
                    effect: {
                        type: EFFECT_EXHAUST,
                        params: {target: TARGET_ATTACHED},
                    },
                },
            },
            {
                type: ABILITY_CONSTANT,
                params: {
                    trigger: TRIGGER_PLAYER_CAN_READY,
                    hideDialog: true,
                    effect: {
                        type: EFFECT_CANNOT,
                        params: {
                            restriction: 'ready',
                            sourceIn: 'triggeredCard.attached',
                            targetCondition: {isCharacter: true},
                        },
                    },
                },
            },
            {
                type: ABILITY_HERO_ACTION,
                params: {
                    arrow: {
                        type: EFFECT_SPEND,
                        params: {
                            resources: [RESOURCE_ENERGY, RESOURCE_PHYSICAL],
                        },
                    },
                    effect: {
                        type: EFFECT_DISCARD_GAME,
                        params: {target: TARGET_THIS},
                    },
                },
            },
        ],
    },
};

const reactorOverload = {
    type: CARD_TYPE_SIDE_SCHEME_SCENARIO,
    params: {
        name: 'Sobrecarga del reactor',
        set: SET,
        image: `${IMAGE_FOLDER}/21084.png`,
        startingThreat: 3,
        icons: {crisis: true},
        boost: 3,
        abilities: [
            {
                type: ABILITY_WHEN_REVEALED,
                params: {
                    effect: {
                        type: EFFECT_FOR_EACH,
                        params: {
                            target: TARGET_ALL_PLAYERS,
                            effect: {
                                type: EFFECT_CHOOSE,
                                params: {
                                    options: [
                                        {
                                            type: EFFECT_TAKE_DAMAGE,
                                            params: {
                                                damage: 2,
                                                target: TARGET_YOU,
                                            },
                                        },
                                        {
                                            type: EFFECT_PLACE_THREAT,
                                            params: {
                                                title: 'Colocar 2 de Amenaza sobre esta carta',
                                                threat: 2,
                                                target: TARGET_THIS,
                                            },
                                        },
                                    ],
                                },
                            },
                        },
                    },
                },
            },
        ],
    },
};

const stageOneMainSchemeReveal = {
    type: ABILITY_WHEN_REVEALED,
    params: {
        effect: {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    discardLastSpellEnvironment(),
                    shuffleEncounterDiscardIntoDeck(),
                ],
            },
        },
    },
};

const villainActivationInterrupt = () => ({
    type: ABILITY_FORCED_INTERRUPT,
    params: {
        hideDialog: true,
        trigger: TRIGGER_VILLAIN_ACTIVATES,
        condition: {'effect.character.name': VILLAIN_NAME},
        effect: {
            type: EFFECT_RESOLVE_CARDS_IN_ORDER,
            params: {
                cards: 'player.gameZone.cards',
                cardCondition: {
                    traits: TRAIT_SPELL,
                },
                title: 'Elige el próximo Hechizo al que quitar un contador',
                effectDefinition: {
                    type: EFFECT_REMOVE_COUNTER,
                    params: {
                        target: TARGET_SOURCE,
                        source: 'card',
                        count: 1,
                    },
                },
            },
        },
    },
});

const revealSpell = () => ({
    type: ABILITY_WHEN_REVEALED,
    params: {
        effect: {
            type: EFFECT_FOR_EACH,
            params: {
                target: TARGET_ALL_PLAYERS,
                effect: {
                    type: EFFECT_CHAINED,
                    params: {
                        effects: [
                            {
                                type: EFFECT_DISCARD_UNTIL,
                                params: {
                                    condition: {traits: TRAIT_SPELL},
                                    showDiscardedCards: true,
                                    target: TARGET_ENCOUNTER_DECK,
                                },
                            },
                            {
                                type: EFFECT_PUT_PLAY,
                                params: {
                                    cardSource: 'selectedCard',
                                    controller: 'forEachTarget',
                                    putInPlayDialogTitle: SPELL_ENTRY_DIALOG_TITLE,
                                    showPutInPlayDialog: true,
                                    target: TARGET_YOU,
                                },
                            },
                        ],
                    },
                },
            },
        },
    },
});

const spellEnvironmentCard = ({
    name,
    image,
    counters,
    effects,
}) => ({
    type: CARD_TYPE_ENVIRONMENT,
    params: {
        name,
        set: SET,
        image: `${IMAGE_FOLDER}/${image}`,
        traits: [TRAIT_SPELL],
        keywords: {[KEYWORD_SURGE]: true},
        boost: 2,
        abilities: [
            placeInvocationCountersOnEntry(counters),
            giveSpellToRevealingPlayerOnEntry(),
            lastInvocationCounterRemoved(effects),
        ],
    },
});

const fireball = spellEnvironmentCard({
    name: 'Bola de fuego',
    image: '21076.png',
    counters: 4,
    effects: [
        {
            type: EFFECT_DEAL_DAMAGE,
            params: {
                target: TARGET_YOUR_SUPERHERO,
                damage: 4,
            },
        },
    ],
});

const manipulation = spellEnvironmentCard({
    name: 'Manipulación',
    image: '21077.png',
    counters: 2,
    effects: [
        {
            type: EFFECT_DISCARD_RANDOM,
            params: {target: TARGET_YOU},
        },
        {
            type: EFFECT_CONFUSE,
            params: {target: TARGET_YOUR_SUPERHERO},
        },
    ],
});

const pacification = spellEnvironmentCard({
    name: 'Pacificación',
    image: '21078.png',
    counters: 3,
    effects: [
        {
            type: EFFECT_CHAINED,
            params: {
                effects: [
                    {
                        type: EFFECT_EXHAUST,
                        params: {target: TARGET_ALL_UPGRADES_YOU_CONTROL},
                    },
                    {
                        type: EFFECT_STUN,
                        params: {target: TARGET_YOUR_SUPERHERO},
                    },
                ],
            },
        },
    ],
});

const rubbleShower = spellEnvironmentCard({
    name: 'Rociada de escombros',
    image: '21079.png',
    counters: 3,
    effects: [
        {
            type: EFFECT_DEAL_DAMAGE,
            params: {
                target: TARGET_ALL_CHARACTERS_YOU_CONTROL,
                damage: 2,
            },
        },
    ],
});

const villainStage = ({stage, image, attack, scheme, hitPoints, abilities = []}) => ({
    type: CARD_TYPE_VILLAIN,
    params: {
        name: VILLAIN_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/${image}`,
        unique: true,
        traits: [TRAIT_BLACK_ORDER, TRAIT_MYSTIC],
        stage,
        attack,
        scheme,
        hitPoints: [hitPoints, true],
        abilities: [villainActivationInterrupt(), ...abilities],
    },
});

const villainI = villainStage({
    stage: 1,
    image: '21071.png',
    attack: 1,
    scheme: 2,
    hitPoints: 14,
});

const villainII = villainStage({
    stage: 2,
    image: '21072.png',
    attack: 2,
    scheme: 2,
    hitPoints: 18,
    abilities: [revealSpell()],
});

const villainIII = villainStage({
    stage: 3,
    image: '21073.png',
    attack: 2,
    scheme: 3,
    hitPoints: 23,
    abilities: [revealSpell()],
});

const mainSchemeStage1A = {
    type: CARD_TYPE_MAIN_SCHEME_A_CARD,
    params: {
        name: MAIN_SCHEME_STAGE_1_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21074a.png`,
        stage: 1,
    },
};

const mainSchemeStage1B = {
    type: CARD_TYPE_MAIN_SCHEME_B_CARD,
    params: {
        name: MAIN_SCHEME_STAGE_1_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21074b.jpg`,
        stage: 1,
        startingThreat: [1, true],
        acceleration: [1, true],
        value: [6, true],
        abilities: [stageOneMainSchemeReveal],
    },
};

const mainSchemeStage2A = {
    type: CARD_TYPE_MAIN_SCHEME_A_CARD,
    params: {
        name: MAIN_SCHEME_STAGE_2_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21075a.png`,
        stage: 2,
        abilities: [spellEnvironmentReveal()],
    },
};

const mainSchemeStage2B = {
    type: CARD_TYPE_MAIN_SCHEME_B_CARD,
    params: {
        name: MAIN_SCHEME_STAGE_2_NAME,
        set: SET,
        image: `${IMAGE_FOLDER}/21075b.jpg`,
        stage: 2,
        startingThreat: [1, true],
        acceleration: [1, true],
        value: [9, true],
        final: true,
    },
};

export default {
    _id: SET,
    order: 7,
    name: 'Fauces Negras',
    folder: SET,
    config: {
        name: SET,
        villains: [villainI, villainII],
        expertVillains: [villainII, villainIII],
        mainSchemes: [
            [mainSchemeStage1A, mainSchemeStage1B],
            [mainSchemeStage2A, mainSchemeStage2B],
        ],
        sets: ['standard'],
        defaultSets: ['armies-of-titan', 'black-order'],
        cards: [
            {count: 2, card: fireball},
            {count: 2, card: manipulation},
            {count: 2, card: pacification},
            {count: 2, card: rubbleShower},
            {count: 2, card: agentOfThanos},
            {count: 3, card: channelingTrance},
            {count: 1, card: abjuration},
            {count: 1, card: retention},
            {count: 2, card: reactorOverload},
        ],
    },
};
