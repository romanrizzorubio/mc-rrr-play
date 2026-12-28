import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    CALC_BOOST_ICONS,
    DIALOG_ACTIVATE,
    DIALOG_ENCOUNTERS_REVEAL,
    DIALOG_SELECT_CARD,
    EFFECT_ENEMY_ATTACK,
    EFFECT_TAKE_DAMAGE,
    PLACE_IN_PLAY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    TARGET_BY_TITLE,
    TARGET_YOU,
    TARGET_YOUR_HERO,
    TRIGGER_THIS_ATTACK,
} from 'mc-shared';
import aMessOfThings from '../../../mc-data/seed/catalog/sets/a-mess-of-things.js';
import hydraPatrol from '../../../mc-data/seed/catalog/sets/hydra-patrol.js';
import powerDrain from '../../../mc-data/seed/catalog/sets/power-drain.js';
import runningInterference from '../../../mc-data/seed/catalog/sets/running-interference.js';
import {Attack} from '../../src/activations/attack.js';
import {AssignDamageEffect} from '../../src/effects/assign-damage-effect.js';
import {ChainedEffect} from '../../src/effects/chained-effect.js';
import {DoIfEffect} from '../../src/effects/do-if-effect.js';
import {EnemyAttackEffect} from '../../src/effects/enemy-attack-effect.js';
import {ResolveAbilityEffect} from '../../src/effects/resolve-ability-effect.js';
import {RevealEncounterEffect} from '../../src/effects/reveal-encounter-effect.js';
import {SelectDiscardToFindCardEffect} from '../../src/effects/select-discard-to-find-card-effect.js';
import {StunEffect} from '../../src/effects/stun-effect.js';
import {TakeDamageEffect} from '../../src/effects/take-damage-effect.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';
import {CostPaymentSession} from '../../src/utils/cost-payment-session.js';

const SCORPION_NAME = 'Escorpión';
const TAIL_SWEEP_NAME = 'Barrido de cola';

const createHandCard = (id, resources) => ({
    id,
    resources,
    toObj() {
        return {id};
    },
});

function createPlayer(cards) {
    const discarded = [];
    const player = {
        hand: {
            cards: cards.slice(),
            discardHand(card) {
                this.cards = this.cards.filter(candidate => candidate !== card);
            },
            async refresh() {},
        },
        deck: {
            async discard(card) {
                discarded.push(card);
            },
            refresh() {},
        },
    };

    return {player, discarded};
}

function createTailSweep(match) {
    const tailSweepConfig = aMessOfThings.config.cards.find(({card}) =>
        card.params.name === TAIL_SWEEP_NAME).card;
    const factory = new CardsFactory({match});

    return factory.createGameCard({
        card: factory.createCard(tailSweepConfig),
        owner: {},
    });
}

const resolveHydraPatrolDefeat = async ({hydraMinionCount}) => {
    const dialogs = [];
    let shuffleCount = 0;
    const hydraMinions = [];
    let selectedHydraMinion;
    const encounterDeck = {
        isScenarioDeck: true,
        cards: [],
        discardPile: [],
        knownCards: [],
        markKnown(cards) {
            this.knownCards.push(...cards);
        },
        removeCardFromDeck(card) {
            this.cards = this.cards.filter(candidate => candidate !== card);
        },
        searchDiscard(card) {
            this.discardPile = this.discardPile.filter(candidate => candidate !== card);
        },
        async refresh() {},
        shuffle() {
            shuffleCount++;
        },
    };
    const scenario = {deck: encounterDeck};
    const player = {
        isPlayer: true,
        name: 'Doctor Strange',
        deck: {cards: [], discardPile: []},
        hand: {cards: []},
        gameZone: {
            minions: [],
            async refresh() {},
        },
        engage(minion) {
            this.gameZone.minions.push(minion);
        },
        removeEngaged(minion) {
            this.gameZone.minions = this.gameZone.minions.filter(card =>
                card !== minion);
        },
        async refresh() {},
    };
    const match = {
        name: 'Hydra Patrol regression',
        players: [player],
        scenario,
        triggerCards: {},
        async openDialog(dialog) {
            dialogs.push(dialog);
            if (dialog.dialogType === DIALOG_SELECT_CARD) {
                const selectedCard = dialog.data.cards.at(-1);
                selectedHydraMinion = hydraMinions.find(card =>
                    card.id === selectedCard.id);

                return {selected: [{id: selectedCard.id}]};
            }

            return undefined;
        },
    };
    const factory = new CardsFactory({match});
    match.effectsFactory = factory.abilitiesFactory.effectsFactory;
    const patrolConfig = hydraPatrol.config.cards.find(({card}) =>
        card.params.name === 'Patrulla de Hydra').card;
    const patrol = factory.createGameCardFromConfig(patrolConfig, {
        owner: scenario,
    });
    for (const minionName of ['Tropa de Hydra', 'Soldado de Hydra']
        .slice(0, hydraMinionCount)) {
        const minionConfig = hydraPatrol.config.cards.find(({card}) =>
            card.params.name === minionName).card;
        hydraMinions.push(factory.createGameCardFromConfig(minionConfig, {
            owner: scenario,
        }));
    }
    encounterDeck.cards.push(...hydraMinions);

    const invocation = {
        id: 'images-of-ikonn',
        isEvent: true,
        name: 'Imágenes de Ikonn',
        type: 'event',
    };
    await patrol.abilities[0].effect.runEffect({
        player,
        match,
        card: patrol,
        triggeredCard: invocation,
        selectedCard: invocation,
        selectedCards: [invocation],
        costPaymentSession: new CostPaymentSession(),
    });

    return {
        dialogs,
        encounterDeck,
        hydraMinions,
        player,
        selectedHydraMinion,
        shuffleCount,
    };
};

describe('modular encounter context', () => {
    test('Patrulla de Hydra ignores a stale event selection when no Hydra minion is found', async () => {
        const {
            dialogs,
            player,
            shuffleCount,
        } = await resolveHydraPatrolDefeat({hydraMinionCount: 0});

        assert.deepEqual(player.gameZone.minions, []);
        assert.deepEqual(dialogs, []);
        assert.equal(shuffleCount, 1);
    });

    test('Patrulla de Hydra lets the player choose a minion inside another payment session', async () => {
        const {
            dialogs,
            encounterDeck,
            hydraMinions,
            player,
            selectedHydraMinion,
            shuffleCount,
        } = await resolveHydraPatrolDefeat({hydraMinionCount: 2});

        assert.deepEqual(player.gameZone.minions, [selectedHydraMinion]);
        assert.strictEqual(selectedHydraMinion, hydraMinions[1]);
        assert.ok(hydraMinions.includes(selectedHydraMinion));
        assert.equal(selectedHydraMinion.engaged, player);
        assert.equal(encounterDeck.cards.includes(selectedHydraMinion), false);
        assert.deepEqual(dialogs.map(({dialogType}) => dialogType), [
            DIALOG_SELECT_CARD,
            DIALOG_ENCOUNTERS_REVEAL,
        ]);
        assert.deepEqual(dialogs[0].data.cards.map(({name}) => name), [
            'Tropa de Hydra',
            'Soldado de Hydra',
        ]);
        assert.equal(shuffleCount, 1);
    });

    test('Barrido de cola stuns if its single forced attack does not resolve', async () => {
        const resolveTailSweep = async ({
            attackResolves,
            hasScorpion,
            isHero,
        }) => {
            const match = {
                activationsFactory: {
                    createActivation: () => ({filterTarget: () => true}),
                },
                minions: hasScorpion ? [{
                    isEncounterCard: true,
                    isInPlay: true,
                    isMinion: true,
                    name: SCORPION_NAME,
                    set: 'a-mess-of-things',
                }] : [],
                searchCards(condition) {
                    return this.minions.filter(minion =>
                        minion.name === condition.name);
                },
                players: [],
                triggerCards: {},
            };
            const card = createTailSweep(match);
            const effect = card.abilities[0].effect;
            const [attack, failedAttackFallback] = effect.effects;
            const player = {
                isHero,
                match,
            };
            const hero = {
                name: 'Spider-Man',
                owner: player,
            };
            player.superhero = {currentSide: hero};

            let attackAttempts = 0;
            let stuns = 0;
            attack.resolved = true;
            attack.runEffect = async () => {
                attackAttempts++;
                attack.resolved = attackResolves;
            };
            failedAttackFallback.runEffect = params =>
                failedAttackFallback.execute(params);
            failedAttackFallback.effect.runEffect = async () => {
                stuns++;
            };

            await effect.execute({player});

            return {attackAttempts, stuns};
        };
        const match = {triggerCards: {}, players: []};
        const card = createTailSweep(match);
        const effect = card.abilities[0].effect;
        const [attack, failedAttackFallback] = effect.effects;

        assert.ok(effect instanceof ChainedEffect);
        assert.ok(attack instanceof EnemyAttackEffect);
        assert.ok(failedAttackFallback instanceof DoIfEffect);
        assert.ok(failedAttackFallback.effect instanceof StunEffect);
        assert.equal(attack.effectType, EFFECT_ENEMY_ATTACK);
        assert.equal(attack.target, TARGET_YOUR_HERO);
        assert.equal(attack.enemyType, TARGET_BY_TITLE);
        assert.equal(attack.title, SCORPION_NAME);
        assert.deepEqual(attack.locations, [PLACE_IN_PLAY]);
        assert.equal(attack.enemyCondition, undefined);
        assert.equal(attack.condition, undefined);
        assert.deepEqual(failedAttackFallback.condition, {
            'effects.0.resolved': false,
        });
        assert.equal(
            effect.effects.filter(child => child instanceof EnemyAttackEffect).length,
            1
        );

        assert.deepEqual(
            await resolveTailSweep({
                attackResolves: false,
                hasScorpion: false,
                isHero: true,
            }),
            {attackAttempts: 0, stuns: 1}
        );
        assert.deepEqual(
            await resolveTailSweep({
                attackResolves: false,
                hasScorpion: true,
                isHero: false,
            }),
            {attackAttempts: 0, stuns: 1}
        );
        assert.deepEqual(
            await resolveTailSweep({
                attackResolves: false,
                hasScorpion: true,
                isHero: true,
            }),
            {attackAttempts: 1, stuns: 1}
        );
        assert.deepEqual(
            await resolveTailSweep({
                attackResolves: true,
                hasScorpion: true,
                isHero: true,
            }),
            {attackAttempts: 1, stuns: 0}
        );
    });

    test('Barrido de cola selects Scorpion for its enemy attack', async () => {
        const scorpion = {
            abilities: [],
            isEncounterCard: true,
            isInPlay: true,
            isMinion: true,
            name: SCORPION_NAME,
            set: 'a-mess-of-things',
            async getAttackValue() {
                return 3;
            },
            async getEffectiveStats() {
                return {};
            },
            toObj() {
                return {name: this.name};
            },
        };
        const hero = {
            name: 'Spider-Man',
            owner: undefined,
            async getEffectiveStats() {
                return {};
            },
            toObj() {
                return {name: this.name};
            },
        };
        const superhero = {
            currentSide: hero,
            name: hero.name,
            toObj() {
                return {name: this.name};
            },
        };
        const dialogs = [];
        const match = {
            activationsFactory: {
                createActivation: () => ({filterTarget: () => true}),
            },
            minions: [scorpion],
            searchCards(condition) {
                return this.minions.filter(minion =>
                    minion.name === condition.name);
            },
            players: [],
            triggerCards: {},
            async openDialog(dialog) {
                dialogs.push(dialog);

                return {};
            },
        };
        const card = createTailSweep(match);
        const attack = card.abilities[0].effect.effects[0];
        const defender = {
            async getEffectiveStats() {
                return {hitPoints: 4, life: 4};
            },
            toObj() {
                return {id: 'ally'};
            },
        };
        const player = {
            defenders: [defender],
            hand: {
                cards: [{
                    toObj() {
                        return {id: 'hand-card'};
                    },
                }],
            },
            isHero: true,
            match,
            superhero,
        };
        hero.owner = player;

        await attack.prepare({player});

        assert.equal(attack.character, scorpion);
        assert.equal(attack.selectedTarget, hero);
        assert.equal(attack.target, TARGET_YOUR_HERO);
        assert.strictEqual(attack.getDefenders(), player.defenders);
        assert.equal(dialogs[0].dialogType, DIALOG_ACTIVATE);
        assert.equal(dialogs[0].title, `${SCORPION_NAME} ataca a Spider-Man`);
        attack.toObj = () => ({character: {}});
        await attack.defense({player});

        assert.deepEqual(dialogs[1].hand, [{id: 'hand-card'}]);
    });

    test('SelectDiscardToFindCardEffect calculates discarded resources from the prior encounter discard results', async () => {
        const cards = [
            createHandCard('mental', [RESOURCE_MENTAL]),
            createHandCard('physical', [RESOURCE_PHYSICAL]),
            createHandCard('unused', [RESOURCE_MENTAL]),
        ];
        const {player, discarded} = createPlayer(cards);
        const effect = new SelectDiscardToFindCardEffect({
            count: 0,
            paramsCalc: {
                target: 'effects.0.cards',
                formula: CALC_BOOST_ICONS,
            },
            cardCondition: {
                resources: [RESOURCE_MENTAL, RESOURCE_PHYSICAL],
            },
            target: TARGET_YOU,
            upTo: false,
            match: {triggerCards: {}},
        });
        const dialogs = [];
        effect.selectedTarget = player;
        effect.openDialog = async dialog => {
            dialogs.push(dialog);

            return {
                selected: dialog.data.cards
                    .slice(0, dialog.data.count)
                    .map(({id}) => ({id})),
            };
        };

        await effect.execute({
            player,
            effects: [{
                cards: [{boost: 1}, {boost: 2}, {boost: 0}],
            }],
        });

        assert.equal(dialogs[0].data.count, 3);
        assert.equal(dialogs[0].data.upTo, false);
        assert.deepEqual(discarded, cards);
        assert.deepEqual(player.hand.cards, []);
    });

    test('High Voltage counts printed resource icons and prompts for the required icon count', async () => {
        const match = {triggerCards: {}, players: []};
        const factory = new CardsFactory({match});
        match.effectsFactory = factory.abilitiesFactory.effectsFactory;
        const highVoltageConfig = powerDrain.config.cards.find(({card}) =>
            card.params.name === 'Alta tensión').card;
        const highVoltage = factory.createGameCard({
            card: factory.createCard(highVoltageConfig),
            owner: {},
        });
        const forEachEffect = highVoltage.abilities[0].effect.effects[2];
        const effect = forEachEffect.createTargetEffect();
        const dualResourceCard = createHandCard('dual-resource', [
            RESOURCE_MENTAL,
            RESOURCE_PHYSICAL,
        ]);
        const singleResourceCard = createHandCard('single-resource', [
            RESOURCE_MENTAL,
        ]);
        const {player, discarded} = createPlayer([
            dualResourceCard,
            singleResourceCard,
        ]);
        const dialogs = [];
        const effectParams = {
            player,
            effects: [{}, {value: 3}],
        };

        effect.selectedTarget = player;
        effect.openDialog = async dialog => {
            dialogs.push(dialog);

            return {
                selected: [dialog.data.cards.find(card =>
                    card.id === dualResourceCard.id)],
            };
        };

        assert.equal(await effect.canRun(effectParams), true);
        await effect.execute(effectParams);

        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].data.count, 1);
        assert.equal(dialogs[0].data.instruction, 'Descarta 3 iconos de recursos.');
        assert.equal(
            dialogs[0].subtitle,
            'Cada icono de recurso impreso cuenta por separado.'
        );
        assert.deepEqual(discarded, [dualResourceCard, singleResourceCard]);
        assert.deepEqual(player.hand.cards, []);
    });

    test('resource requirements accept one card with both printed icons and reject an incomplete hand', async () => {
        const dualResourceCard = createHandCard('mental-physical', [
            RESOURCE_MENTAL,
            RESOURCE_PHYSICAL,
        ]);
        const {player, discarded} = createPlayer([dualResourceCard]);
        const match = {triggerCards: {}};
        const effect = new SelectDiscardToFindCardEffect({
            match,
            target: TARGET_YOU,
            resourceRequirements: [
                [RESOURCE_MENTAL],
                [RESOURCE_PHYSICAL],
            ],
        });
        effect.selectedTarget = player;
        effect.openDialog = async () => {
            assert.fail('A single eligible card should be selected without a dialog.');
        };

        assert.equal(await effect.canRun({match, player}), true);
        await effect.execute({match, player});
        assert.deepEqual(discarded, [dualResourceCard]);

        const incompletePlayer = createPlayer([
            createHandCard('only-physical', [RESOURCE_PHYSICAL]),
        ]).player;
        effect.selectedTarget = incompletePlayer;
        assert.equal(await effect.canRun({match, player: incompletePlayer}), false);
    });

    test('AssignDamageEffect calculates indirect damage from the discarded cards in its runtime context', async () => {
        const damageEvents = [];
        const target = {
            id: 'hero',
            async getEffectiveStats() {
                return {hitPoints: 10, life: 10};
            },
            toObj() {
                return {id: this.id};
            },
        };
        const match = {
            triggerCards: {},
            effectsFactory: {
                createEffect({damage, selectedTarget, type}) {
                    assert.equal(type, EFFECT_TAKE_DAMAGE);

                    return {
                        async runEffect() {
                            damageEvents.push({damage, target: selectedTarget});
                        },
                    };
                },
            },
        };
        const effect = new AssignDamageEffect({
            damage: 0,
            match,
            paramsCalc: {
                target: 'effects.0.cards',
                formula: CALC_BOOST_ICONS,
            },
            selectedTarget: [target],
        });

        await effect.execute({
            player: {},
            effects: [{
                cards: [{boost: 1}, {boost: 2}],
            }],
        });

        assert.deepEqual(damageEvents, [{damage: 3, target}]);
    });

    test('Electro is selected from the cards discarded by the triggering effect', () => {
        const match = {triggerCards: {}, players: []};
        const factory = new CardsFactory({match});
        const pulseCard = powerDrain.config.cards.find(({card}) =>
            card.params.name === 'Pulso electromagnético').card;
        const pulse = factory.createGameCard({
            card: factory.createCard(pulseCard),
            owner: {},
        });
        const engageEffect = pulse.abilities[0].effect.effects[1].effect;
        const discardedElectro = {name: 'Electro', isMinion: true};

        assert.equal(engageEffect.cardSource, 'effects.0.cards');
        assert.strictEqual(
            engageEffect.getCard({
                effects: [{
                    cards: [{name: 'Otra carta'}, discardedElectro],
                }],
            }),
            discardedElectro
        );
        assert.equal(engageEffect.getCard({effects: [{cards: []}]}), undefined);
    });

    test('media coverage resolves every revealed ability once more only for its attached player', async () => {
        const match = {triggerCards: {}, players: []};
        const factory = new CardsFactory({match});
        const mediaCardConfig = runningInterference.config.cards.find(({card}) =>
            card.params.name === 'Cobertura mediática').card;
        const mediaCard = factory.createGameCard({
            card: factory.createCard(mediaCardConfig),
            owner: {},
        });
        const player = {
            isPlayer: true,
            name: 'Attached player',
            hand: {cards: []},
        };
        const otherPlayer = {
            isPlayer: true,
            name: 'Other player',
            hand: {cards: []},
        };
        mediaCard.attachedTo = {owner: player};
        await mediaCard.initTriggers();

        const resolutions = [];
        const makeAbility = name => ({
            card: {name},
            isWhenRevealed: true,
            isValidIdentity() {
                return true;
            },
            async resolveAbility(params) {
                resolutions.push({name, player: params.player, card: params.card});
                this.resolved = true;
            },
        });
        const firstAbility = makeAbility('first');
        const secondAbility = makeAbility('second');
        const revealedCard = {
            currentSide: {
                abilities: [
                    firstAbility,
                    secondAbility,
                    {isWhenRevealed: false},
                ],
            },
        };
        const revealEffect = new RevealEncounterEffect({
            match,
            selectedTarget: revealedCard,
        });

        await revealEffect.reveal({player: otherPlayer});
        assert.equal(resolutions.length, 2);

        await revealEffect.reveal({player});
        assert.equal(resolutions.length, 6);
        assert.deepEqual(
            resolutions.slice(2).map(({name, player: resolvingPlayer}) => [
                name,
                resolvingPlayer,
            ]),
            [
                ['first', player],
                ['first', player],
                ['second', player],
                ['second', player],
            ]
        );

        const repeatAbility = mediaCard.abilities.find(ability =>
            ability.effect instanceof ResolveAbilityEffect);
        assert.ok(repeatAbility);
    });

    test('Impedimentos names the required resources in its discard dialog', async () => {
        const match = {triggerCards: {}, players: []};
        const factory = new CardsFactory({match});
        match.effectsFactory = factory.abilitiesFactory.effectsFactory;
        const schemeConfig = runningInterference.config.cards.find(({card}) =>
            card.params.name === 'Impedimentos').card;
        const scheme = factory.createGameCard({
            card: factory.createCard(schemeConfig),
            owner: {},
        });
        const [whenRevealed] = scheme.abilities;
        const chooseEffect = whenRevealed.effect.createTargetEffect();
        const [discardEffect, threatEffect] = chooseEffect.options;
        const mentalResource = createHandCard('mental', [RESOURCE_MENTAL]);
        const physicalResource = createHandCard('physical', [RESOURCE_PHYSICAL]);
        const {player, discarded} = createPlayer([
            mentalResource,
            physicalResource,
        ]);
        let instruction;

        discardEffect.selectedTarget = player;
        discardEffect.openDialog = async ({data}) => {
            instruction = data.instruction;

            return {
                selected: [data.cards[0]],
            };
        };

        assert.equal(
            discardEffect.getTitle(),
            'Descarta recursos [m] y [p] de tu mano'
        );
        assert.equal(
            threatEffect.getTitle(),
            'Coloca 2 de Amenaza sobre esta carta'
        );

        await discardEffect.execute({match, player});

        assert.equal(instruction, 'Descarta recursos [m] y [p] de tu mano');
        assert.deepEqual(discarded, [mentalResource, physicalResource]);
        assert.deepEqual(player.hand.cards, []);
    });

    test('Tombstone forces a resource discard after attack damage reaches a superhero', async () => {
        const match = {triggerCards: {}, players: []};
        const factory = new CardsFactory({match});
        const tombstoneConfig = runningInterference.config.cards.find(({card}) =>
            card.params.name === 'Lápida').card;
        const tombstone = factory.createGameCard({
            card: factory.createCard(tombstoneConfig),
            owner: {},
        });
        const [forcedResponse] = tombstone.abilities;
        let discardInstruction;
        match.openDialog = async ({data}) => {
            discardInstruction = data.instruction;

            return {
                selected: [data.cards[0]],
            };
        };
        const makeDamageParams = (selectedTarget, player, damage) => {
            const attack = new Attack({
                effect: {
                    character: tombstone,
                    attacked: selectedTarget,
                    selectedTarget,
                },
            });
            const effect = new TakeDamageEffect({
                activation: attack,
                damage,
                isAttack: true,
                match,
                selectedTarget,
            });

            return effect.getTriggersParams({match, player});
        };
        const resource = createHandCard('mental', [RESOURCE_MENTAL]);
        const {player, discarded} = createPlayer([resource]);
        Object.assign(player, {
            isPlayer: true,
            isSuperhero: true,
            name: 'RRR',
        });
        const damageParams = makeDamageParams(player, player, 3);
        const discardEffect = forcedResponse.effect.effect;

        assert.equal(damageParams.card, tombstone);
        assert.equal(damageParams.effect.takenDamage, 3);
        assert.equal(damageParams.attack.takenDamage, 0);
        assert.equal(await forcedResponse.canTrigger(damageParams), true);
        assert.ok(discardEffect instanceof SelectDiscardToFindCardEffect);

        await forcedResponse.resolveAbility(damageParams);

        assert.equal(
            discardInstruction,
            'Descarta un recurso [m] o [p] de tu mano'
        );
        assert.deepEqual(discarded, [resource]);
        assert.deepEqual(player.hand.cards, []);

        const allyResource = createHandCard('ally-mental', [RESOURCE_MENTAL]);
        const {player: allyPlayer, discarded: allyDiscarded} =
            createPlayer([allyResource]);
        Object.assign(allyPlayer, {
            isPlayer: true,
            isSuperhero: true,
            name: 'RRR',
        });
        const ally = {
            isAlly: true,
            isSuperhero: false,
            name: 'Ally',
        };
        const allyDamageParams = makeDamageParams(ally, allyPlayer, 3);

        assert.equal(await forcedResponse.canTrigger(allyDamageParams), true);
        await forcedResponse.resolveAbility(allyDamageParams);

        assert.deepEqual(allyDiscarded, []);
        assert.deepEqual(allyPlayer.hand.cards, [allyResource]);

        const noDamageParams = makeDamageParams(player, player, 0);
        assert.equal(await forcedResponse.canTrigger(noDamageParams), false);
    });

    test('Scorpion resolves its forced response from the damage effect context', async () => {
        const match = {triggerCards: {}, players: []};
        const factory = new CardsFactory({match});
        const scorpionConfig = aMessOfThings.config.cards.find(({card}) =>
            card.params.name === SCORPION_NAME).card;
        const scorpion = factory.createGameCard({
            card: factory.createCard(scorpionConfig),
            owner: {},
        });
        const forcedResponse = scorpion.abilities.find(ability =>
            ability.trigger === TRIGGER_THIS_ATTACK
        );
        const defender = {
            isInPlay: true,
            isStunned: false,
            name: 'Defender',
            refresh() {},
            stun() {
                this.isStunned = true;
            },
        };
        const player = createPlayer([]).player;
        const attack = new Attack({
            effect: {
                character: scorpion,
                attacked: defender,
                selectedTarget: defender,
            },
        });
        const damageEffect = new TakeDamageEffect({
            activation: attack,
            damage: 3,
            isAttack: true,
            match,
            selectedTarget: defender,
        });
        const params = damageEffect.getTriggersParams({match, player});

        assert.equal(params.effect.takenDamage, 3);
        assert.equal(params.attack.takenDamage, 0);
        assert.equal(await forcedResponse.canTrigger(params), true);
        await forcedResponse.resolveAbility(params);

        assert.equal(defender.isStunned, true);
    });
});
