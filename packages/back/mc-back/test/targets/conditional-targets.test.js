import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    PLACE_SCENARIO_ZONE,
    TARGET_ACTIVATION,
    TARGET_ALTEREGO,
    TARGET_ALTEREGO_SIDE,
    TARGET_ALL_ALLIES_YOU_CONTROL,
    TARGET_ALL_CHARACTERS,
    TARGET_ALL_CHARACTERS_YOU_CONTROL,
    TARGET_ALL_ENGAGED_MINIONS,
    TARGET_ALL_FRIENDLY_CHARACTERS,
    TARGET_ALL_SUPPORTS,
    TARGET_ALL_UPGRADES_YOU_CONTROL,
    TARGET_ALLY,
    TARGET_ANY_CHARACTER_YOU_CONTROL,
    TARGET_ATTACKED,
    TARGET_ATTACKER,
    TARGET_ATTACHED,
    TARGET_BY_TITLE,
    TARGET_CARD,
    TARGET_CONDITION_CARD,
    TARGET_EFFECT,
    TARGET_EFFECT_PLAY_CARD,
    TARGET_ENCOUNTER_DECK,
    TARGET_ENCOUNTER_DECK_CARDS,
    TARGET_ENCOUNTER_DISCARD,
    TARGET_ENEMY_HIGHEST_PRINTED_HP,
    TARGET_ENGAGED,
    TARGET_ENGAGED_HERO,
    TARGET_HERO_SIDE,
    TARGET_INITIAL_PLAYER,
    TARGET_INITIAL_PLAYER_SUPERHERO,
    TARGET_MAIN_SCHEME,
    TARGET_OUTSIDE_NEMESIS,
    TARGET_PARENT,
    TARGET_PLAYER,
    TARGET_PLAYER_DECK,
    TARGET_PLAYER_DISCARD,
    TARGET_PLAYER_EXTRA_DECK,
    TARGET_PLAYER_EXTRA_DECK_DISCARD,
    TARGET_PLAYER_FEWEST_MINIONS,
    TARGET_PLAYER_LOWEST_HERO_LIFE,
    TARGET_REVEALED_ABILITY,
    TARGET_SCENARIO,
    TARGET_SELECTED_PLAYER_CHARACTERS,
    TARGET_SIDE,
    TARGET_SOURCE,
    TARGET_SUPPORT_YOU_CONTROL,
    TARGET_THIS,
    TARGET_TOP_CARD,
    TARGET_TRIGGERED_CARD,
    TARGET_TRIGGERED_TARGET,
    TARGET_UPGRADE_ATTACHED_TO_YOUR_SUPERHERO,
    TARGET_UPGRADE_YOU_CONTROL,
    TARGET_UNUSED_MAIN_SCHEME,
    TARGET_YOU,
    TARGET_VILLAIN,
    TARGET_YOUR_HERO,
    TARGET_YOUR_SUPERHERO,
    TRAIT_AVENGER,
    TRAIT_CAPTIVE,
    TRAIT_WEAPON,
} from 'mc-shared';
import {basicTargets} from '../../src/targets/basic.js';
import {cardStateTargets} from '../../src/targets/card-state.js';
import {deckAndDeckTargets} from '../../src/targets/deck.js';
import {encounterTargets} from '../../src/targets/encounter.js';
import {groupTargets} from '../../src/targets/groups.js';
import {playerControlledTargets} from '../../src/targets/player-controlled.js';
import {specialTargets} from '../../src/targets/special.js';

describe('Conditional target resolution', () => {
test('character targets apply trait conditions', () => {
    const avenger = {
        id: 'avenger',
        traits: [TRAIT_AVENGER],
    };
    const nonAvenger = {
        id: 'non-avenger',
        traits: [],
    };
    const match = {
        enemies: [avenger],
        friends: [nonAvenger],
    };
    const player = {
        friends: [avenger, nonAvenger],
    };

    assert.deepEqual(
        groupTargets[TARGET_ALL_CHARACTERS]({
            match,
            condition: {traits: TRAIT_AVENGER},
        }),
        [avenger]
    );
    assert.deepEqual(
        playerControlledTargets[TARGET_ALL_CHARACTERS_YOU_CONTROL]({
            player,
            condition: {traits: TRAIT_AVENGER},
        }),
        [avenger]
    );
});

test('player-controlled targets return no candidates without player context', () => {
    for (const target of [
        TARGET_ALL_ALLIES_YOU_CONTROL,
        TARGET_ALL_CHARACTERS_YOU_CONTROL,
        TARGET_ALL_ENGAGED_MINIONS,
        TARGET_ALL_UPGRADES_YOU_CONTROL,
        TARGET_ALLY,
        TARGET_ANY_CHARACTER_YOU_CONTROL,
        TARGET_SUPPORT_YOU_CONTROL,
        TARGET_UPGRADE_YOU_CONTROL,
    ]) {
        assert.deepEqual(playerControlledTargets[target]({}), []);
    }
});

test('source targets apply configured conditions', () => {
    const captive = {
        isAlly: true,
        traits: [TRAIT_CAPTIVE],
    };
    const otherCard = {
        isAlly: false,
        traits: [],
    };

    assert.deepEqual(
        basicTargets[TARGET_SOURCE]({
            condition: {
                isAlly: true,
                traits: TRAIT_CAPTIVE,
            },
            params: {
                cards: [otherCard, captive],
            },
            source: 'cards',
        }),
        [captive]
    );
});

test('all-support targets apply configured conditions', () => {
    const milano = {name: 'Milano', set: 'ship-command'};
    const otherSupport = {name: 'Other support', set: 'ship-command'};
    const match = {
        searchCards() {
            return [milano, otherSupport];
        },
    };

    assert.deepEqual(
        groupTargets[TARGET_ALL_SUPPORTS]({
            condition: {name: 'Milano', set: 'ship-command'},
            match,
        }),
        [milano]
    );
});

test('villain targets apply configured conditions', () => {
    const ronan = {name: 'Ronan el Acusador'};
    const match = {
        getVillainFor() {
            return ronan;
        },
    };

    assert.deepEqual(
        groupTargets[TARGET_VILLAIN]({
            condition: {name: 'Ronan el Acusador'},
            match,
        }),
        [ronan]
    );
    assert.deepEqual(
        groupTargets[TARGET_VILLAIN]({
            condition: {name: 'Drang'},
            match,
        }),
        []
    );
});

test('named event targets use in-play names while other effects can reference identity sides', () => {
    const captainHeroSide = {
        name: 'Capitán América',
    };
    const steveRogersSide = {
        name: 'Steve Rogers',
    };
    const captainInAlterEgo = {
        mainName: 'Capitán América',
        name: 'Steve Rogers',
        sides: [steveRogersSide, captainHeroSide],
    };
    const captainInHero = {
        mainName: 'Capitán América',
        name: 'Capitán América',
        currentSide: captainHeroSide,
        sides: [steveRogersSide, captainHeroSide],
    };
    const captainAlly = {
        name: 'Capitán América',
    };
    const otherCharacter = {
        mainName: 'Ms. Marvel',
        name: 'Ms. Marvel',
    };
    const enemyCaptain = {
        name: 'Capitán América',
    };
    const alterEgoMatch = {
        enemies: [enemyCaptain],
        friends: [captainInAlterEgo, captainAlly, otherCharacter],
    };
    const heroMatch = {
        enemies: [],
        friends: [captainInHero, captainAlly],
    };

    assert.deepEqual(
        groupTargets[TARGET_ALL_CHARACTERS]({
            match: alterEgoMatch,
            condition: {name: 'Capitán América'},
        }),
        [enemyCaptain, captainHeroSide, captainAlly]
    );
    assert.deepEqual(
        groupTargets[TARGET_ALL_FRIENDLY_CHARACTERS]({
            match: alterEgoMatch,
            condition: {name: 'Capitán América'},
        }),
        [captainHeroSide, captainAlly]
    );
    assert.deepEqual(
        groupTargets[TARGET_ALL_CHARACTERS]({
            match: alterEgoMatch,
            condition: {name: 'Capitán América'},
            playCardEffect: {},
        }),
        [enemyCaptain, captainAlly]
    );
    assert.deepEqual(
        groupTargets[TARGET_ALL_FRIENDLY_CHARACTERS]({
            match: alterEgoMatch,
            condition: {name: 'Capitán América'},
            playCardEffect: {},
        }),
        [captainAlly]
    );
    assert.deepEqual(
        groupTargets[TARGET_ALL_CHARACTERS]({
            match: heroMatch,
            condition: {name: 'Capitán América'},
            playCardEffect: {},
        }),
        [captainHeroSide, captainAlly]
    );
    assert.deepEqual(
        groupTargets[TARGET_ALL_FRIENDLY_CHARACTERS]({
            match: heroMatch,
            condition: {name: 'Capitán América'},
            playCardEffect: {},
        }),
        [captainHeroSide, captainAlly]
    );
});

test('player upgrade targets apply name conditions', () => {
    const captainShield = {
        name: 'Escudo del Capitán América',
    };
    const otherUpgrade = {
        name: 'Otra mejora',
    };

    assert.deepEqual(
        playerControlledTargets[TARGET_UPGRADE_YOU_CONTROL]({
            player: {
                upgrades: [captainShield, otherUpgrade],
            },
            condition: {name: 'Escudo del Capitán América'},
        }),
        [captainShield]
    );
});

test('your superhero upgrade targets include unlinked and both identity-side upgrades only', () => {
    const hero = {id: 'hero'};
    const alterEgo = {id: 'alter-ego'};
    const ally = {id: 'ally'};
    const unlinkedWeapon = {
        id: 'unlinked-weapon',
        traits: [TRAIT_WEAPON],
    };
    const heroWeapon = {
        attachedTo: hero,
        id: 'hero-weapon',
        traits: [TRAIT_WEAPON],
    };
    const alterEgoWeapon = {
        attachedTo: alterEgo,
        id: 'alter-ego-weapon',
        traits: [TRAIT_WEAPON],
    };
    const allyWeapon = {
        attachedTo: ally,
        id: 'ally-weapon',
        traits: [TRAIT_WEAPON],
    };
    const player = {
        isHero: false,
        superhero: {
            currentSide: alterEgo,
            sides: [alterEgo, hero],
        },
        upgrades: [
            unlinkedWeapon,
            heroWeapon,
            alterEgoWeapon,
            allyWeapon,
        ],
    };

    assert.deepEqual(
        playerControlledTargets[TARGET_UPGRADE_ATTACHED_TO_YOUR_SUPERHERO]({
            player,
            condition: {traits: TRAIT_WEAPON},
        }),
        [unlinkedWeapon, heroWeapon, alterEgoWeapon]
    );
});

test('basic target selectors filter candidates but preserve player context', () => {
    const activation = {name: 'Activation', eligible: true};
    const card = {name: 'Card', eligible: true};
    const effect = {name: 'Effect', eligible: true};
    const playCardEffect = {name: 'Play card effect', eligible: true};
    const initialPlayer = {
        name: 'Initial player',
        eligible: true,
        superhero: {name: 'Initial superhero', eligible: true},
    };
    const player = {name: 'Player', eligible: true};
    const revealedAbility = {name: 'Revealed ability', eligible: true};
    const scenario = {name: 'Scenario', eligible: true};
    const thisCard = {name: 'This card', eligible: true};
    const triggeredCard = {name: 'Triggered card', eligible: true};
    const triggeredTarget = {name: 'Triggered target', eligible: true};
    const parentTarget = {name: 'Parent target', eligible: true};
    const context = {
        ability: {card: thisCard},
        activation,
        card,
        effect,
        match: {initialPlayer, scenario},
        params: {
            [TARGET_REVEALED_ABILITY]: revealedAbility,
            parentTargets: [parentTarget],
            triggeredTarget,
        },
        playCardEffect,
        player,
        triggeredCard,
    };
    const cases = [
        [TARGET_ACTIVATION, activation],
        [TARGET_CARD, card],
        [TARGET_EFFECT, effect],
        [TARGET_EFFECT_PLAY_CARD, playCardEffect],
        [TARGET_INITIAL_PLAYER, initialPlayer],
        [TARGET_INITIAL_PLAYER_SUPERHERO, initialPlayer.superhero],
        [TARGET_PARENT, parentTarget],
        [TARGET_PLAYER, player, false],
        [TARGET_REVEALED_ABILITY, revealedAbility],
        [TARGET_SCENARIO, scenario],
        [TARGET_THIS, thisCard],
        [TARGET_TRIGGERED_CARD, triggeredCard],
        [TARGET_TRIGGERED_TARGET, triggeredTarget],
        [TARGET_YOU, player, false],
    ];

    cases.forEach(([target, candidate, filtersCondition = true]) => {
        assert.deepEqual(
            basicTargets[target]({...context, condition: {eligible: true}}),
            [candidate],
            target
        );
        assert.deepEqual(
            basicTargets[target]({...context, condition: {eligible: false}}),
            filtersCondition ? [] : [candidate],
            target
        );
    });
});

test('card-state target selectors apply conditions to their resolved candidates', () => {
    const alterEgoSide = {
        name: 'Alter ego',
        eligible: true,
        isAlterEgo: true,
    };
    const heroSide = {name: 'Hero', eligible: true, isHero: true};
    const currentSide = {name: 'Current side', eligible: true};
    const attached = {name: 'Attached card', eligible: true};
    const engaged = {name: 'Engaged character', eligible: true};
    const engagedHero = {name: 'Engaged hero', eligible: true, isHero: true};
    const nemesis = {name: 'Nemesis', eligible: true};
    const superhero = {name: 'Superhero', eligible: true};
    const player = {
        eligible: true,
        isAlterEgo: true,
        name: 'Alter ego player',
        superhero: {
            ...superhero,
            currentSide: heroSide,
            nemesis: [nemesis],
        },
    };
    const card = {
        currentSide,
        sides: [alterEgoSide, heroSide, currentSide],
    };
    const cases = [
        [TARGET_ALTEREGO, {player}, player],
        [TARGET_ALTEREGO_SIDE, {card}, alterEgoSide],
        [TARGET_ATTACHED, {ability: {card: {attachedTo: attached}}}, attached],
        [TARGET_ENGAGED, {card: {engaged}}, engaged],
        [TARGET_ENGAGED_HERO, {card: {engaged: engagedHero}}, engagedHero],
        [TARGET_HERO_SIDE, {card}, heroSide],
        [TARGET_OUTSIDE_NEMESIS, {player}, nemesis],
        [TARGET_SIDE, {card}, [alterEgoSide, heroSide]],
        [TARGET_YOUR_SUPERHERO, {player}, player.superhero],
    ];

    cases.forEach(([target, params, candidate]) => {
        const expected = Array.isArray(candidate) ? candidate : [candidate];

        assert.deepEqual(
            cardStateTargets[target]({
                ...params,
                condition: {eligible: true},
            }),
            expected,
            target
        );
        assert.deepEqual(
            cardStateTargets[target]({
                ...params,
                condition: {eligible: false},
            }),
            [],
            target
        );
    });
});

test('deck target selectors filter cards but preserve deck objects', () => {
    const encounterCard = {name: 'Encounter card', eligible: true};
    const encounterDiscardCard = {
        name: 'Encounter discard',
        eligible: true,
    };
    const playerDiscardCard = {name: 'Player discard', eligible: true};
    const extraDeckCard = {name: 'Extra deck card', eligible: true};
    const extraDeckDiscardCard = {
        name: 'Extra deck discard',
        eligible: true,
    };
    const encounterDeck = {
        name: 'Encounter deck',
        eligible: true,
        cards: [encounterCard],
        discardPile: [encounterDiscardCard],
    };
    const playerDeck = {
        name: 'Player deck',
        eligible: true,
        discardPile: [playerDiscardCard],
    };
    const extraDeck = {
        name: 'Extra deck',
        eligible: true,
        cards: [extraDeckCard],
        discardPile: [extraDeckDiscardCard],
    };
    const player = {
        deck: playerDeck,
        extraDecks: {research: extraDeck},
    };
    const match = {
        scenario: {deck: encounterDeck},
    };
    const context = {
        match,
        player,
        targetEffect: {deckId: 'research'},
    };
    const cases = [
        [TARGET_ENCOUNTER_DECK, {}, encounterDeck, false],
        [TARGET_ENCOUNTER_DECK_CARDS, {}, encounterCard],
        [TARGET_ENCOUNTER_DISCARD, {}, encounterDiscardCard],
        [TARGET_PLAYER_DISCARD, {}, playerDiscardCard],
        [TARGET_PLAYER_DECK, {}, playerDeck, false],
        [TARGET_PLAYER_EXTRA_DECK, {}, extraDeck],
        [TARGET_PLAYER_EXTRA_DECK_DISCARD, {}, extraDeckDiscardCard],
        [
            TARGET_PLAYER_EXTRA_DECK,
            {targetEffect: {
                deckId: 'research',
                position: TARGET_TOP_CARD,
            }},
            extraDeckCard,
        ],
    ];

    cases.forEach(([target, overrides, candidate, filtersCondition = true]) => {
        const params = {
            ...context,
            ...overrides,
            condition: {eligible: true},
        };
        assert.deepEqual(deckAndDeckTargets[target](params), [candidate], target);
        assert.deepEqual(
            deckAndDeckTargets[target]({
                ...params,
                condition: {eligible: false},
            }),
            filtersCondition ? [] : [candidate],
            target
        );
    });
});

test('encounter target selectors apply conditions before resolving candidates', () => {
    const attacked = {name: 'Attacked character', eligible: true, isInPlay: true};
    const attacker = {name: 'Attacker', eligible: true};
    const matchingCard = {name: 'Matching card', eligible: true};
    const otherCard = {name: 'Other card', eligible: false};
    const mainScheme = {name: 'Main scheme', eligible: true};
    const unusedScheme = {name: 'Unused scheme', eligible: true};
    const usedScheme = {name: 'Used scheme', eligible: true};
    const eligibleLowerEnemy = {
        name: 'Eligible lower enemy',
        eligible: true,
        currentSide: {card: {hitPoints: 4}},
    };
    const excludedHigherEnemy = {
        name: 'Excluded higher enemy',
        eligible: false,
        currentSide: {card: {hitPoints: 10}},
    };
    const match = {
        scenario: {
            allMainSchemes: [unusedScheme, usedScheme],
            usedMainSchemes: new Set([usedScheme]),
        },
        getEnemiesFor: () => [eligibleLowerEnemy, excludedHigherEnemy],
        getMainSchemeFor: () => mainScheme,
        searchCards: () => [matchingCard, otherCard],
    };
    const attack = {
        attackedTargets: [attacked],
        character: attacker,
    };
    const cases = [
        [TARGET_ATTACKED, {attack, match}, attacked],
        [TARGET_ATTACKER, {attack, match}, attacker],
        [TARGET_CONDITION_CARD, {match, player: {}}, matchingCard],
        [TARGET_MAIN_SCHEME, {match, player: {}}, mainScheme],
        [TARGET_UNUSED_MAIN_SCHEME, {match}, unusedScheme],
    ];

    cases.forEach(([target, params, candidate]) => {
        assert.deepEqual(
            encounterTargets[target]({
                ...params,
                condition: {eligible: true},
            }),
            [candidate],
            target
        );
        assert.deepEqual(
            encounterTargets[target]({
                ...params,
                condition: {eligible: false},
            }),
            target === TARGET_CONDITION_CARD ? [otherCard] : [],
            target
        );
    });

    assert.deepEqual(
        encounterTargets[TARGET_ENEMY_HIGHEST_PRINTED_HP]({
            condition: {eligible: true},
            match,
            params: {},
            player: {},
        }),
        [eligibleLowerEnemy]
    );
    assert.deepEqual(
        encounterTargets[TARGET_ENEMY_HIGHEST_PRINTED_HP]({
            condition: {eligible: false},
            match,
            params: {},
            player: {},
        }),
        [excludedHigherEnemy]
    );
});

test('TARGET_BY_TITLE filters same-title candidates with condition', () => {
    const matchingCard = {
        name: 'Named card',
        eligible: true,
    };
    const otherCard = {
        name: 'Named card',
        eligible: false,
    };
    const match = {
        scenario: {
            gameZone: {
                cards: [matchingCard, otherCard],
                schemes: [],
                currentVillain: undefined,
            },
        },
    };
    const params = {
        match,
        player: {},
        targetEffect: {
            locations: [PLACE_SCENARIO_ZONE],
            title: 'Named card',
        },
    };

    assert.deepEqual(
        specialTargets[TARGET_BY_TITLE]({
            ...params,
            condition: {eligible: true},
        }),
        [matchingCard]
    );
    assert.deepEqual(
        specialTargets[TARGET_BY_TITLE]({
            ...params,
            condition: {eligible: false},
        }),
        [otherCard]
    );
});

test('filtered candidates are selected before player aggregates', () => {
    const selectedHeroSide = {
        name: 'Selected hero',
        eligible: true,
    };
    const excludedHeroSide = {
        name: 'Excluded hero',
        eligible: false,
    };
    const selectedPlayer = {
        friends: [
            {currentSide: selectedHeroSide},
            {currentSide: excludedHeroSide},
        ],
    };

    assert.deepEqual(
        groupTargets[TARGET_SELECTED_PLAYER_CHARACTERS]({
            condition: {eligible: true},
            match: {players: [selectedPlayer]},
            params: {targetPlayer: selectedPlayer},
            player: selectedPlayer,
        }),
        [selectedHeroSide]
    );

    const eligibleHigherLife = {
        eligible: true,
        isHero: true,
        minions: [
            {id: 'life one'},
            {id: 'life two'},
            {id: 'life three'},
        ],
        superhero: {life: 8},
    };
    const excludedLowestLife = {
        eligible: false,
        isHero: true,
        minions: [{id: 'excluded minion'}],
        superhero: {life: 1},
    };
    const eligibleLowestMinions = {
        eligible: true,
        minions: [{id: 'one'}],
    };
    const eligibleMoreMinions = {
        eligible: true,
        minions: [{id: 'two'}, {id: 'three'}],
    };
    const excludedFewestMinions = {
        eligible: false,
        minions: [],
    };
    const players = [
        eligibleHigherLife,
        excludedLowestLife,
        eligibleMoreMinions,
        excludedFewestMinions,
        eligibleLowestMinions,
    ];
    const match = {players};

    assert.deepEqual(
        groupTargets[TARGET_PLAYER_LOWEST_HERO_LIFE]({
            condition: {eligible: true},
            match,
        }),
        [eligibleHigherLife]
    );
    assert.deepEqual(
        groupTargets[TARGET_PLAYER_FEWEST_MINIONS]({
            condition: {eligible: true},
            match,
        }),
        [eligibleLowestMinions]
    );
    assert.deepEqual(
        groupTargets[TARGET_PLAYER_FEWEST_MINIONS]({
            condition: {eligible: false},
            match,
        }),
        [excludedFewestMinions]
    );

    const heroSide = {name: 'Your hero', eligible: true};
    const player = {
        isHero: true,
        superhero: {currentSide: heroSide},
    };
    assert.deepEqual(
        groupTargets[TARGET_YOUR_HERO]({
            condition: {eligible: true},
            player,
        }),
        [heroSide]
    );
    assert.deepEqual(
        groupTargets[TARGET_YOUR_HERO]({
            condition: {eligible: false},
            player,
        }),
        []
    );
});
});
