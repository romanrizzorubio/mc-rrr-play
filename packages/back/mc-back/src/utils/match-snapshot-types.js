import {readdir} from 'node:fs/promises';

import {
    EFFECT_CHAINED,
    EFFECT_GET_ENCOUNTER_CARD,
    EFFECT_REVEAL_ENCOUNTER,
    PHASE_PLAYERS,
    PLACE_SCENARIO_EXTRA_DECK,
} from 'mc-shared';
import {Ability} from '../abilities/core/ability.js';
import {Arrow} from '../abilities/core/arrow.js';
import {AttackBasicAbility} from '../abilities/basic/attack-basic-ability.js';
import {RecoveryBasicAbility} from '../abilities/basic/recovery-basic-ability.js';
import {ThwartBasicAbility} from '../abilities/basic/thwart-basic-ability.js';
import {QuickstrikeAbility} from '../abilities/misc/quickstrike-ability.js';
import {EndLastingAbility} from '../abilities/misc/end-lasting-ability.js';
import {LastingAbility} from '../abilities/misc/lasting-ability.js';
import {Activation} from '../activations/activation.js';
import {Delayed} from '../engine/delayed.js';
import {Effect} from '../effects/effect.js';
import {PayPrintedCostEffect} from '../effects/pay-printed-cost-effect.js';
import {Calc} from '../engine/calc.js';
import {Engine} from '../engine/engine.js';
import {Lasting} from '../engine/lasting.js';
import {ACTIVATION_MAP} from '../factory/activations/activations-map.js';
import {ABILITY_MAP} from '../factory/abilities/abilities-map.js';
import {CARD_MAP} from '../factory/cards/cards-map.js';
import {EFFECT_MAP} from '../factory/effects/effects-map.js';
import {TRIGGER_MAP} from '../factory/triggers/triggers-map.js';
import {CharacterGameCard} from '../model/cards/character-game-card.js';
import {FacedownCharacterGameCard} from '../model/cards/facedown-character-game-card.js';
import {GameCard} from '../model/cards/game-card.js';
import {SchemeGameCard} from '../model/cards/scheme-game-card.js';
import {Icons} from '../model/commons/icons.js';
import {Keywords} from '../model/commons/keywords.js';
import {Limit} from '../model/commons/limit.js';
import {Maximum} from '../model/commons/maximum.js';
import {Deck} from '../model/match/deck.js';
import {FaceDown} from '../model/match/facedown.js';
import {GameZone} from '../model/match/game-zone.js';
import {Hand} from '../model/match/hand.js';
import {Match} from '../model/match/match.js';
import {Player} from '../model/match/player.js';
import {PlayerDeck} from '../model/match/player-deck.js';
import {PlayerZone} from '../model/match/player-zone.js';
import {Scenario} from '../model/match/scenario.js';
import {ScenarioZone} from '../model/match/scenario-zone.js';
import {Superhero} from '../model/match/superhero.js';
import {Card} from '../model/printed/card.js';
import {Trigger} from '../triggers/base/trigger.js';
import {ValidTarget} from '../targets/valid-target.js';
import {MatchFactory} from '../factory/match-factory.js';
import {RestoreCardIdentities} from './restore-card-identities.js';

export const VALID_TARGET_FILTER_MARKER = Symbol('valid-target-filter');

const typesByName = new Map();
const typesByConstructor = new Map();

function registerSnapshotType(ModelType, options = {}) {
    const existing = typesByName.get(ModelType.name);
    if (existing && existing.ModelType !== ModelType) {
        throw new Error(`Duplicate match snapshot type "${ModelType.name}"`);
    }

    const registration = existing || {
        ModelType,
        name: ModelType.name,
    };
    if (options.ignoredProperties) {
        registration.ignoredProperties = new Set(options.ignoredProperties);
    }
    if (options.encodeProperty) {
        registration.encodeProperty = options.encodeProperty;
    }
    if (options.restore) {
        registration.restore = options.restore;
    }

    typesByName.set(registration.name, registration);
    typesByConstructor.set(ModelType, registration);
}

const modelTypes = [
    Ability,
    Activation,
    Arrow,
    AttackBasicAbility,
    Calc,
    Card,
    CharacterGameCard,
    Deck,
    Delayed,
    Effect,
    EndLastingAbility,
    Engine,
    FaceDown,
    FacedownCharacterGameCard,
    GameCard,
    GameZone,
    Hand,
    Icons,
    Keywords,
    Lasting,
    LastingAbility,
    Limit,
    Match,
    Maximum,
    Player,
    PlayerDeck,
    PlayerZone,
    QuickstrikeAbility,
    RecoveryBasicAbility,
    Scenario,
    ScenarioZone,
    SchemeGameCard,
    Superhero,
    ThwartBasicAbility,
    Trigger,
    ValidTarget,
    ...Object.values(ACTIVATION_MAP),
    ...Object.values(ABILITY_MAP),
    ...Object.values(CARD_MAP),
    ...Object.values(EFFECT_MAP),
    ...Object.values(TRIGGER_MAP),
];

modelTypes.forEach(ModelType => registerSnapshotType(ModelType));

registerSnapshotType(PayPrintedCostEffect, {
    ignoredProperties: ['resourceCostSession'],
});

registerSnapshotType(Match, {
    ignoredProperties: [
        'activationsFactory',
        'effectsFactory',
        'matchFactory',
        'mc',
    ],
    restore: (match, {mc}) => {
        match.mc = mc;
        match.id ??= match.name;
        match.expert ??= false;
        match.removedCards ??= [];
        match.victoryDisplay ??= [];
        match.initializing = false;
        new MatchFactory(match);

        const scenario = match.scenario;
        const scenarioZones = scenario?.zones?.length ?
            scenario.zones :
            [scenario?.gameZone].filter(Boolean);
        scenarioZones.forEach(zone => {
            zone.players = [];
        });
        (match.players ?? []).forEach(player => {
            const zone = scenarioZones.find(candidate =>
                candidate === player.scenarioZone) ??
                (!scenario?.separatePlayAreas ?
                    scenario?.gameZone :
                    undefined);
            zone?.addPlayer(player);
        });

        if (typeof match.turnStartProcessed !== 'boolean') {
            match.turnStartProcessed = match.phase === PHASE_PLAYERS &&
                Boolean(match.currentTurnPlayer);
        }
    },
});

registerSnapshotType(Player, {
    restore: player => {
        player.id ??= player.userId || player.name;
        player.playedCardsThisRound ??= [];
        player.playedEventsThisTurn ??= [];
    },
});

registerSnapshotType(Scenario, {
    restore: scenario => {
        scenario.additionalZones ??= {};
        scenario.apart ??= [];
        const villains = scenario.getVillains();
        if (scenario.match?.playing &&
            (!Array.isArray(villains) ||
                (scenario.zones ?? [scenario.gameZone]).some(zone =>
                    zone?.currentVillain && !villains.includes(zone.currentVillain)))) {
            throw new Error('La partida guardada usa una configuración antigua de Villanos; inicia una nueva partida.');
        }
        delete scenario.allVillains;
        delete scenario.villainSequence;
        delete scenario.remainingVillains;
        delete scenario.nextVillainIndex;
    },
});

registerSnapshotType(ScenarioZone, {
    ignoredProperties: ['players'],
});

[
    Ability,
    ...Object.values(ABILITY_MAP),
].forEach(AbilityType => registerSnapshotType(AbilityType, {
    restore: ability => {
        const effect = ability.effectDefinition;
        const revealEffects = [];
        const visited = new Set();
        const pending = effect ? [effect] : [];
        while (pending.length) {
            const currentEffect = pending.pop();
            if (!currentEffect || visited.has(currentEffect)) {
                continue;
            }
            visited.add(currentEffect);
            if (currentEffect.effectType === EFFECT_REVEAL_ENCOUNTER &&
                currentEffect.cardSource === undefined) {
                revealEffects.push(currentEffect);
            }
            if (currentEffect.effectType === EFFECT_CHAINED &&
                Array.isArray(currentEffect.effects)) {
                currentEffect.effects.forEach((sourceEffect, index) => {
                    const revealEffect = currentEffect.effects[index + 1];
                    if (sourceEffect.effectType !== EFFECT_GET_ENCOUNTER_CARD ||
                        sourceEffect.from !== PLACE_SCENARIO_EXTRA_DECK ||
                        !sourceEffect.resolved ||
                        revealEffect?.effectType !== EFFECT_REVEAL_ENCOUNTER ||
                        revealEffect.resolved ||
                        !sourceEffect.card?.isEncounterCard) {
                        return;
                    }

                    const scenario = ability.match?.scenario;
                    const extraDeck = scenario?.extraDecks?.[sourceEffect.deckId];
                    if (!extraDeck) {
                        throw new Error(
                            `Cannot restore drawn card from scenario deck "${sourceEffect.deckId}".`
                        );
                    }

                    const card = sourceEffect.card;
                    const cardZones = [
                        extraDeck.cards,
                        extraDeck.discardPile,
                        scenario.deck?.cards,
                        scenario.deck?.discardPile,
                        scenario.apart,
                        scenario.gameZone?.cards,
                        ability.match.inPlayCards,
                        ability.match.removedCards,
                    ];
                    const isInZone = cardZones.some(zone =>
                        Array.isArray(zone) && zone.includes(card));
                    if (!isInZone) {
                        extraDeck.cards.unshift(card);
                    }
                });
            }
            currentEffect.getResolutionChildEffects?.().forEach(child =>
                pending.push(child));
        }

        if (!revealEffects.length) {
            return;
        }

        const gameCards = [
            ability.card,
            ...(ability.card?.sides || []),
        ];
        let abilityConfig;
        for (const gameCard of gameCards) {
            const abilityIndex = gameCard?.abilities?.indexOf(ability) ?? -1;
            if (abilityIndex >= 0) {
                abilityConfig = gameCard.card?.abilities?.[abilityIndex];
                break;
            }
        }
        const effectConfig = abilityConfig?.params?.effect;
        const effectsFactory = ability.match?.effectsFactory;
        if (!effectConfig || typeof effectsFactory?.parseEffect !== 'function') {
            return;
        }

        const configuredEffect = effectsFactory.parseEffect(effectConfig);
        const configuredRevealEffects = [];
        const configuredVisited = new Set();
        const configuredPending = configuredEffect ? [configuredEffect] : [];
        while (configuredPending.length) {
            const currentEffect = configuredPending.pop();
            if (!currentEffect || configuredVisited.has(currentEffect)) {
                continue;
            }
            configuredVisited.add(currentEffect);
            if (currentEffect.effectType === EFFECT_REVEAL_ENCOUNTER) {
                configuredRevealEffects.push(currentEffect);
            }
            currentEffect.getResolutionChildEffects?.().forEach(child =>
                configuredPending.push(child));
        }

        revealEffects.forEach((revealEffect, index) => {
            const configuredCardSource = configuredRevealEffects[index]?.cardSource;
            if (configuredCardSource !== undefined) {
                revealEffect.cardSource = configuredCardSource;
            }
        });
    },
}));

registerSnapshotType(ValidTarget, {
    encodeProperty: (validTarget, propertyName, value, encodeValue) => {
        if (propertyName === '_filter' && typeof value === 'function') {
            if (!validTarget.effect || value.name !== 'bound filterTarget') {
                throw new Error(`Cannot persist ValidTarget filter "${value.name}"`);
            }
            return {kind: 'valid-target-filter'};
        }
        return encodeValue(value, validTarget, propertyName);
    },
    restore: validTarget => {
        if (validTarget._filter === VALID_TARGET_FILTER_MARKER) {
            if (!validTarget.effect || typeof validTarget.effect.filterTarget !== 'function') {
                throw new Error('Cannot restore the match target filter');
            }
            validTarget._filter = validTarget.effect.filterTarget.bind(validTarget.effect);
        }
    },
});

async function registerSubclassesFromDirectory(directory, BaseType) {
    const entries = await readdir(directory, {withFileTypes: true});
    const modules = await Promise.all(entries
        .filter(entry => entry.isFile() && entry.name.endsWith('.js'))
        .map(entry => import(new URL(entry.name, directory).href)));

    modules
        .flatMap(module => Object.values(module))
        .filter(ModelType => typeof ModelType === 'function' &&
            ModelType.prototype &&
            BaseType.prototype.isPrototypeOf(ModelType.prototype))
        .forEach(ModelType => {
            const options = {};
            if (Ability.prototype.isPrototypeOf(ModelType.prototype)) {
                options.restore = AbilityType_restore;
            }
            registerSnapshotType(ModelType, options);
        });
}

const AbilityType_restore = ability => {
    const effect = ability.effectDefinition;
    const revealEffects = [];
    const visited = new Set();
    const pending = effect ? [effect] : [];
    while (pending.length) {
        const currentEffect = pending.pop();
        if (!currentEffect || visited.has(currentEffect)) {
            continue;
        }
        visited.add(currentEffect);
        if (currentEffect.effectType === EFFECT_REVEAL_ENCOUNTER &&
            currentEffect.cardSource === undefined) {
            revealEffects.push(currentEffect);
        }
        if (currentEffect.effectType === EFFECT_CHAINED &&
            Array.isArray(currentEffect.effects)) {
            currentEffect.effects.forEach((sourceEffect, index) => {
                const revealEffect = currentEffect.effects[index + 1];
                if (sourceEffect.effectType !== EFFECT_GET_ENCOUNTER_CARD ||
                    sourceEffect.from !== PLACE_SCENARIO_EXTRA_DECK ||
                    !sourceEffect.resolved ||
                    revealEffect?.effectType !== EFFECT_REVEAL_ENCOUNTER ||
                    revealEffect.resolved ||
                    !sourceEffect.card?.isEncounterCard) {
                    return;
                }

                const scenario = ability.match?.scenario;
                const extraDeck = scenario?.extraDecks?.[sourceEffect.deckId];
                if (!extraDeck) {
                    throw new Error(
                        `Cannot restore drawn card from scenario deck "${sourceEffect.deckId}".`
                    );
                }

                const card = sourceEffect.card;
                const cardZones = [
                    extraDeck.cards,
                    extraDeck.discardPile,
                    scenario.deck?.cards,
                    scenario.deck?.discardPile,
                    scenario.apart,
                    scenario.gameZone?.cards,
                    ability.match.inPlayCards,
                    ability.match.removedCards,
                ];
                const isInZone = cardZones.some(zone =>
                    Array.isArray(zone) && zone.includes(card));
                if (!isInZone) {
                    extraDeck.cards.unshift(card);
                }
            });
        }
        currentEffect.getResolutionChildEffects?.().forEach(child =>
            pending.push(child));
    }

    if (!revealEffects.length) {
        return;
    }

    const gameCards = [
        ability.card,
        ...(ability.card?.sides || []),
    ];
    let abilityConfig;
    for (const gameCard of gameCards) {
        const abilityIndex = gameCard?.abilities?.indexOf(ability) ?? -1;
        if (abilityIndex >= 0) {
            abilityConfig = gameCard.card?.abilities?.[abilityIndex];
            break;
        }
    }
    const effectConfig = abilityConfig?.params?.effect;
    const effectsFactory = ability.match?.effectsFactory;
    if (!effectConfig || typeof effectsFactory?.parseEffect !== 'function') {
        return;
    }

    const configuredEffect = effectsFactory.parseEffect(effectConfig);
    const configuredRevealEffects = [];
    const configuredVisited = new Set();
    const configuredPending = configuredEffect ? [configuredEffect] : [];
    while (configuredPending.length) {
        const currentEffect = configuredPending.pop();
        if (!currentEffect || configuredVisited.has(currentEffect)) {
            continue;
        }
        configuredVisited.add(currentEffect);
        if (currentEffect.effectType === EFFECT_REVEAL_ENCOUNTER) {
            configuredRevealEffects.push(currentEffect);
        }
        currentEffect.getResolutionChildEffects?.().forEach(child =>
            configuredPending.push(child));
    }

    revealEffects.forEach((revealEffect, index) => {
        const configuredCardSource = configuredRevealEffects[index]?.cardSource;
        if (configuredCardSource !== undefined) {
            revealEffect.cardSource = configuredCardSource;
        }
    });
};

await registerSubclassesFromDirectory(new URL('../effects/', import.meta.url), Effect);
await registerSubclassesFromDirectory(new URL('../engine/', import.meta.url), Engine);
await registerSubclassesFromDirectory(new URL('../model/costs/', import.meta.url), Engine);
await registerSubclassesFromDirectory(new URL('../abilities/actions/', import.meta.url), Ability);
await registerSubclassesFromDirectory(new URL('../abilities/basic/', import.meta.url), Ability);
await registerSubclassesFromDirectory(new URL('../abilities/core/', import.meta.url), Ability);
await registerSubclassesFromDirectory(new URL('../abilities/interrupt/', import.meta.url), Ability);
await registerSubclassesFromDirectory(new URL('../abilities/misc/', import.meta.url), Ability);
await registerSubclassesFromDirectory(new URL('../abilities/resource/', import.meta.url), Ability);
await registerSubclassesFromDirectory(new URL('../abilities/response/', import.meta.url), Ability);
await registerSubclassesFromDirectory(new URL('../abilities/when/', import.meta.url), Ability);

export const getSnapshotType = value => {
    const constructor = Object.getPrototypeOf(value)?.constructor;

    return typesByConstructor.get(constructor);
};

export const getSnapshotTypeByName = name => typesByName.get(name);

export const isMatchSnapshot = value => value instanceof Match;

export const shouldIgnoreSnapshotProperty = (value, propertyName) =>
    getSnapshotType(value)?.ignoredProperties?.has(propertyName) || false;

export const encodeSnapshotProperty = (value, propertyName, propertyValue, encodeValue) => {
    const registration = getSnapshotType(value);

    return registration?.encodeProperty ?
        registration.encodeProperty(value, propertyName, propertyValue, encodeValue) :
        encodeValue(propertyValue, value, propertyName);
};

export function restoreSnapshotTypes(objects, context) {
    RestoreCardIdentities.restore(objects);
    objects.forEach(object => {
        getSnapshotType(object)?.restore?.(object, context);
    });
}
