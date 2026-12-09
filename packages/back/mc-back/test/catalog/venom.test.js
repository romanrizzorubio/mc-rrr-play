import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    ABILITY_ACTION,
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_ACTION,
    ABILITY_HERO_INTERRUPT,
    ABILITY_RESPONSE,
    CARD_TYPE_ALTEREGO,
    CARD_TYPE_EVENT,
    CARD_TYPE_HERO,
    CARD_TYPE_MINION,
    CARD_TYPE_SUPPORT,
    CARD_TYPE_UPGRADE,
    CLASSIFICATION_BASIC,
    CLASSIFICATION_JUSTICE,
    DIALOG_LIST,
    DIALOG_SELECT_TARGET,
    EFFECT_DO_IF_HAS_PAID,
    EFFECT_DISCARD_UNTIL,
    EFFECT_CANCEL_ATTACK,
    EFFECT_CHAINED,
    EFFECT_CHOOSE,
    EFFECT_CONFUSE,
    EFFECT_DEAL_DAMAGE,
    EFFECT_HEAL,
    EFFECT_MODIFY_MAX_RESTRICTED,
    EFFECT_MOVE_TO_HAND,
    EFFECT_REMOVE_THREAT,
    EFFECT_SEARCH_CARDS,
    EFFECT_SIMULTANEOUS,
    EFFECT_STUN,
    LABEL_ATTACK,
    LABEL_DEFENSE,
    LABEL_THWART,
    PLACE_DECK,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PHYSICAL,
    RESOURCE_WILD,
    TARGET_PHASE,
    TARGET_ALL_ENGAGED_MINIONS,
    TARGET_ANY_PLAYER,
    TARGET_ENEMY,
    TARGET_SCHEME,
    TARGET_SOURCE,
    TARGET_VILLAIN,
    TRAIT_GUARDIAN,
    TRAIT_SPACE_KNIGHT,
    TRAIT_SOLDIER,
    TRAIT_WEAPON,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_THIS_ATTACK,
    TRIGGER_THIS_THWARTS,
    TRIGGER_YOU_BASIC_THWART,
    TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
} from 'mc-shared';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {DealDamageEffect} from '../../src/effects/deal-damage-effect.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {PutPlayEffect} from '../../src/effects/put-play-effect.js';
import {RemoveThreatEffect} from '../../src/effects/remove-threat-effect.js';
import {
    enforceRestrictedLimit,
    getRestrictedCards,
    getRestrictedLimit,
} from '../../src/utils/enforce-restricted-limit.js';
import {PlayCardEffect} from '../../src/effects/play-card-effect.js';
import {Match} from '../../src/model/match/match.js';
import {getAbilitiesWithAvailability} from '../../src/utils/ability-availability.js';

describe('Veneno hero', () => {
    const getVenom = async () => {
        const {heroes} = await loadCatalog();
        const venom = heroes.find(({_id}) => _id === 'venom');
        assert.ok(venom, 'Veneno should be registered in the catalog');

        return venom;
    };

    const createVenomFixture = async (selectedSide = 1) => {
        const venom = await getVenom();
        const match = new Match({
            mc: {mcSocket: {send() {}}},
            name: 'Veneno',
        });
        const superhero = new MatchFactory(match).createSuperhero({
            ...venom.config,
            cards: [],
            obligation: undefined,
            precon: [],
            nemesis: [],
        });
        superhero.selectedSide = selectedSide;
        superhero.refresh = async () => {};
        const player = match.createPlayer({
            name: 'Veneno',
            superhero,
            initial: true,
        });
        player.initPlayer();
        await superhero.initTriggers({match, player});

        return {
            cardsFactory: new CardsFactory({match}),
            match,
            player,
            superhero,
            venom,
        };
    };

    const getAspectCardConfig = (aspects, id) => {
        const entry = aspects.find(card => card._id === id);
        assert.ok(entry, `Missing aspect card ${id}`);

        return entry.card;
    };

    const createTestMinion = (cardsFactory, player, name, confused = false) => {
        const minion = cardsFactory.createGameCardFromConfig({
            type: CARD_TYPE_MINION,
            params: {
                name,
                set: 'Test',
                attack: 1,
                thwart: 1,
                hitPoints: 8,
            },
        }, {owner: player});
        minion.controller = player;
        minion.damage = 0;
        minion.confused = confused ? 1 : 0;

        return minion;
    };

    const createMultiCannonFixture = async ({
        includeOtherPlayer = false,
        includePlayerMinions = true,
    } = {}) => {
        const {cardsFactory, match, player, venom} =
            await createVenomFixture();
        const multiCannonConfig = venom.config.cards.find(({card}) =>
            card.params.name === 'Multicañón');
        assert.ok(multiCannonConfig, 'Multicañón should be in Veneno\'s deck');

        let otherPlayer;
        if (includeOtherPlayer) {
            const otherSuperhero = new MatchFactory(match).createSuperhero({
                ...venom.config,
                cards: [],
                obligation: undefined,
                precon: [],
                nemesis: [],
            });
            otherSuperhero.selectedSide = 1;
            otherSuperhero.refresh = async () => {};
            otherPlayer = match.createPlayer({
                name: 'Otro jugador',
                superhero: otherSuperhero,
            });
            otherPlayer.initPlayer();
            await otherSuperhero.initTriggers({match, player: otherPlayer});
        }

        const multiCannon = cardsFactory.createGameCardFromConfig(
            multiCannonConfig.card,
            {owner: player},
        );
        multiCannon.controller = player;
        player.gameZone.cards.push(multiCannon);

        const currentMinions = includePlayerMinions ? [
            createTestMinion(cardsFactory, player, 'Esbirro seleccionado'),
            createTestMinion(cardsFactory, player, 'Otro esbirro enfrentado'),
        ] : [];
        for (const minion of currentMinions) {
            minion.engaged = player;
            player.gameZone.engage(minion);
        }
        const otherMinions = otherPlayer ? [
            createTestMinion(cardsFactory, otherPlayer, 'Esbirro del otro jugador'),
            createTestMinion(cardsFactory, otherPlayer, 'Otro esbirro del otro jugador'),
        ] : [];
        for (const minion of otherMinions) {
            minion.engaged = otherPlayer;
            otherPlayer.gameZone.engage(minion);
        }

        const scheme = {
            id: 'test-main-scheme',
            isMainScheme: true,
            isScheme: true,
            name: 'Plan de prueba',
            threat: 4,
            canRemoveThreat() {
                return true;
            },
            removeThreat(amount) {
                this.threat = Math.max(0, this.threat - amount);
            },
            async refresh() {},
            toObj() {
                return {
                    id: this.id,
                    isMainScheme: true,
                    isScheme: true,
                    name: this.name,
                    threat: this.threat,
                };
            },
        };

        match.getEnemiesFor = () => [...currentMinions, ...otherMinions];
        match.getSchemesFor = () => [scheme];
        match.refresh = async () => {};

        return {
            firstMinion: currentMinions[0],
            match,
            multiCannon,
            otherMinions,
            otherPlayer,
            player,
            scheme,
            secondMinion: currentMinions[1],
        };
    };

    test('registers both identities, fixed cards, and the supplied precon references', async () => {
        const {heroes, aspects} = await loadCatalog();
        const venom = heroes.find(({_id}) => _id === 'venom');

        assert.ok(venom);
        assert.equal(venom.name, 'Veneno');
        assert.equal(venom.folder, 'venom');
        assert.deepEqual(
            venom.config.sides.map(({type, params}) => [
                type,
                params.name,
                params.traits,
                params.recovery,
                params.thwart,
                params.attack,
                params.defense,
                params.handSize,
                params.hitPoints,
            ]),
            [
                [
                    CARD_TYPE_ALTEREGO,
                    'Flash Thompson',
                    [TRAIT_SOLDIER],
                    4,
                    undefined,
                    undefined,
                    undefined,
                    6,
                    12,
                ],
                [
                    CARD_TYPE_HERO,
                    'Veneno',
                    [TRAIT_GUARDIAN, TRAIT_SPACE_KNIGHT],
                    undefined,
                    1,
                    2,
                    2,
                    5,
                    12,
                ],
            ],
        );
        assert.deepEqual(
            venom.config.cards.map(({count, card}) => [
                count,
                card.type,
                card.params.name,
            ]),
            [
                [2, CARD_TYPE_EVENT, 'Tras las líneas enemigas'],
                [2, CARD_TYPE_EVENT, 'Tentáculos constrictores'],
                [1, CARD_TYPE_EVENT, 'Armas a punto'],
                [3, CARD_TYPE_EVENT, 'Disparo en movimiento'],
                [2, CARD_TYPE_EVENT, 'Ataque feroz'],
                [1, CARD_TYPE_SUPPORT, 'Proyecto Renacimiento 2.0'],
                [1, CARD_TYPE_UPGRADE, 'Multicañón'],
                [1, CARD_TYPE_UPGRADE, 'Sentido arácnido'],
                [2, CARD_TYPE_UPGRADE, 'Pistola de Veneno'],
            ],
        );
        assert.deepEqual(venom.config.precon, [
            {
                aspect: CLASSIFICATION_JUSTICE,
                cardRefs: [
                    {id: 'justice-the-power-of-justice', count: 2},
                    {id: 'justice-jack-bandera', count: 1},
                    {id: 'justice-tactica-intimidatoria', count: 3},
                    {id: 'justice-entrada-espectacular', count: 3},
                    {id: 'justice-fusil-sonico', count: 3},
                ],
            },
            {
                classification: CLASSIFICATION_BASIC,
                cardRefs: [
                    {id: 'basic-energy', count: 1},
                    {id: 'basic-strength', count: 1},
                    {id: 'basic-genius', count: 1},
                    {id: 'basic-starlord', count: 1},
                    {id: 'basic-ingenio', count: 3},
                    {id: 'basic-pistolera-de-cinto', count: 3},
                    {id: 'basic-pistola-de-plasma', count: 3},
                ],
            },
        ]);
        const aspectIds = new Set(aspects.map(({_id}) => _id));
        assert.ok(aspectIds.has('justice-the-power-of-justice'));
        assert.ok(aspectIds.has('justice-jack-bandera'));
        assert.ok(aspectIds.has('justice-tactica-intimidatoria'));
        assert.ok(aspectIds.has('justice-entrada-espectacular'));
        assert.ok(aspectIds.has('justice-fusil-sonico'));
        assert.ok(aspectIds.has('basic-energy'));
        assert.ok(aspectIds.has('basic-strength'));
        assert.ok(aspectIds.has('basic-genius'));
        assert.ok(aspectIds.has('basic-starlord'));
        assert.ok(aspectIds.has('basic-ingenio'));
        assert.ok(aspectIds.has('basic-pistolera-de-cinto'));
        assert.ok(aspectIds.has('basic-pistola-de-plasma'));
        const cardsById = new Map(aspects.map(({_id, card}) =>
            [_id, card.params.name]));
        assert.deepEqual(
            [
                'justice-jack-bandera',
                'justice-tactica-intimidatoria',
                'justice-entrada-espectacular',
                'justice-fusil-sonico',
                'basic-starlord',
                'basic-ingenio',
                'basic-pistolera-de-cinto',
                'basic-pistola-de-plasma',
            ].map(id => cardsById.get(id)),
            [
                'Jack Bandera',
                'Táctica intimidatoria',
                'Entrada espectacular',
                'Fusil sónico',
                'Starlord',
                'Ingenio',
                'Pistolera de cinto',
                'Pistola de plasma',
            ],
        );
        const fixedCardCount = venom.config.cards.reduce(
            (total, {count}) => total + count,
            0,
        );
        const preconCardCount = venom.config.precon.reduce(
            (total, {cardRefs}) => total + cardRefs.reduce(
                (cards, {count}) => cards + count,
                0,
            ),
            0,
        );
        assert.equal(fixedCardCount, 15);
        assert.equal(preconCardCount, 25);
        assert.equal(fixedCardCount + preconCardCount, 40);
        assert.equal(venom.config.obligation.count, 1);
        assert.equal(
            venom.config.obligation.card.params.name,
            'Luchar por el control',
        );
        assert.deepEqual(
            venom.config.nemesis.map(({count, card}) =>
                [count, card.params.name]),
            [
                [1, 'Frenesí Klyntar'],
                [4, 'Simbionte rabioso'],
            ],
        );
        assert.ok(venom.config.sides.every(({params}) =>
            !Object.hasOwn(params, 'restrictedLimit')));
    });

    test('adds a Restricted slot with a constant ability in both forms', async () => {
        for (const selectedSide of [0, 1]) {
            const {match, player, superhero} =
                await createVenomFixture(selectedSide);
            const ability = superhero.currentSide.abilities.find(
                ({effect}) =>
                    effect?.effectType === EFFECT_MODIFY_MAX_RESTRICTED
            );

            assert.ok(ability);
            assert.equal(ability.abilityType, ABILITY_CONSTANT);
            assert.equal(
                ability.trigger,
                TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
            );
            assert.equal(await getRestrictedLimit(player, match), 3);
        }
    });

    test('compiles all configured abilities as runnable effects', async () => {
        const {cardsFactory, player, superhero, venom} =
            await createVenomFixture();
        const {aspects} = await loadCatalog();
        const cardsById = new Map(aspects.map(({_id, card}) => [_id, card]));

        const configuredCards = [
            ...superhero.sides,
            cardsFactory.createGameCardFromConfig(
                venom.config.obligation.card,
                {owner: player},
            ),
            ...venom.config.nemesis.map(({card}) =>
                cardsFactory.createGameCardFromConfig(card, {owner: player})),
            ...venom.config.cards.map(({card}) =>
                cardsFactory.createGameCardFromConfig(card, {owner: player})),
            ...venom.config.precon.flatMap(({cardRefs}) =>
                cardRefs.map(({id}) => {
                    const card = cardsById.get(id);
                    assert.ok(card, `Missing precon card ${id}`);

                    return cardsFactory.createGameCardFromConfig(
                        card,
                        {owner: player},
                    );
                })),
        ];
        const abilities = configuredCards.flatMap(card => card.abilities);

        assert.ok(abilities.length > 0);
        for (const ability of abilities) {
            const effect = ability.effect ?? ability.arrow?.cost ??
                ability.validation;
            assert.ok(effect, `Missing effect for ${ability.abilityType}`);
            assert.equal(Array.isArray(effect), false);
            assert.equal(typeof effect.canRun, 'function');
        }
    });

    test('Multicañón exposes enemy and scheme drag targets and reuses the dropped target', async () => {
        const {
            firstMinion,
            match,
            multiCannon,
            player,
            scheme,
            secondMinion,
        } = await createMultiCannonFixture();

        const [availableAbility] = await getAbilitiesWithAvailability(
            multiCannon,
            player,
        );
        assert.equal(availableAbility.disable, false);
        assert.deepEqual(
            new Set(availableAbility.availableTargetIds),
            new Set([firstMinion.id, secondMinion.id, scheme.id, player.id]),
        );
        assert.equal(multiCannon.abilities[0].effect.effectType, EFFECT_CHOOSE);
        assert.equal(multiCannon.abilities[0].effect.hasExplicitTarget, false);
        assert.equal(
            multiCannon.abilities[0].effect.options[0].target,
            TARGET_ENEMY,
        );
        assert.equal(
            multiCannon.abilities[0].effect.options[1].effectType,
            EFFECT_CHAINED,
        );
        assert.equal(
            multiCannon.abilities[0].effect.options[1].target,
            TARGET_ANY_PLAYER,
        );
        assert.equal(
            multiCannon.abilities[0].effect.options[1].effects[0].target,
            TARGET_ALL_ENGAGED_MINIONS,
        );
        assert.equal(
            multiCannon.abilities[0].effect.options[2].target,
            TARGET_SCHEME,
        );

        const clickFixture = await createMultiCannonFixture();
        const clickDialogs = [];
        clickFixture.match.openDialog = async dialog => {
            clickDialogs.push(dialog);
            if (dialog.dialogType === DIALOG_LIST) {
                assert.deepEqual(
                    dialog.data.options.map(({text}) => text),
                    [
                        'Inflige 2 de daño a un enemigo',
                        'Inflige 1 de daño a cada esbirro enfrentado a un jugador',
                        'Quita 2 de amenaza de un plan',
                    ],
                );

                return {selected: {id: 0}};
            }

            assert.equal(dialog.dialogType, DIALOG_SELECT_TARGET);
            assert.deepEqual(
                dialog.data.cards.map(({id}) => id),
                [
                    clickFixture.firstMinion.id,
                    clickFixture.secondMinion.id,
                ],
            );

            return {
                selected: dialog.data.cards.find(({id}) =>
                    id === clickFixture.firstMinion.id),
            };
        };
        await clickFixture.player.resolveAbility(
            clickFixture.multiCannon.id,
            0,
        );

        assert.equal(clickFixture.firstMinion.damage, 2);
        assert.equal(clickFixture.secondMinion.damage, 0);
        assert.deepEqual(
            clickDialogs.map(({dialogType}) => dialogType),
            [DIALOG_LIST, DIALOG_SELECT_TARGET],
        );

        const schemeClickFixture = await createMultiCannonFixture();
        const secondScheme = {
            ...schemeClickFixture.scheme,
            id: 'test-second-scheme',
            name: 'Otro plan',
            threat: 3,
        };
        schemeClickFixture.match.getSchemesFor = () => [
            schemeClickFixture.scheme,
            secondScheme,
        ];
        const schemeClickDialogs = [];
        schemeClickFixture.match.openDialog = async dialog => {
            schemeClickDialogs.push(dialog);
            if (dialog.dialogType === DIALOG_LIST) {
                return {selected: {id: 2}};
            }

            assert.equal(dialog.dialogType, DIALOG_SELECT_TARGET);
            assert.deepEqual(
                dialog.data.cards.map(({id}) => id),
                [schemeClickFixture.scheme.id, secondScheme.id],
            );

            return {selected: dialog.data.cards[0]};
        };
        await schemeClickFixture.player.resolveAbility(
            schemeClickFixture.multiCannon.id,
            0,
        );
        assert.deepEqual(
            schemeClickDialogs.map(({dialogType}) => dialogType),
            [DIALOG_LIST, DIALOG_SELECT_TARGET],
        );
        assert.equal(schemeClickFixture.scheme.threat, 2);

        const dialogs = [];
        match.openDialog = async dialog => dialogs.push(dialog);

        await player.resolveAbility(
            multiCannon.id,
            0,
            player.id,
        );

        assert.equal(dialogs.length, 0);
        assert.equal(firstMinion.damage, 1);
        assert.equal(secondMinion.damage, 1);
        assert.equal(multiCannon.exhausted, true);

        const directDamageFixture = await createMultiCannonFixture();
        directDamageFixture.match.openDialog = async dialog => {
            assert.equal(dialog.dialogType, DIALOG_LIST);
            assert.equal(dialog.data.options.length, 2);

            return {selected: {id: 0}};
        };
        await directDamageFixture.player.resolveAbility(
            directDamageFixture.multiCannon.id,
            0,
            directDamageFixture.firstMinion.id,
        );
        assert.equal(directDamageFixture.firstMinion.damage, 2);
        assert.equal(directDamageFixture.secondMinion.damage, 0);

        const schemeFixture = await createMultiCannonFixture();
        const schemeDialogs = [];
        schemeFixture.match.openDialog = async dialog => {
            schemeDialogs.push(dialog);

            return {selected: {id: 0}};
        };
        await schemeFixture.player.resolveAbility(
            schemeFixture.multiCannon.id,
            0,
            schemeFixture.scheme.id,
        );

        assert.equal(schemeDialogs.length, 0);
        assert.equal(schemeFixture.scheme.threat, 2);
    });

    test('Multicañón targets one player and damages only their engaged minions', async () => {
        const clickFixture = await createMultiCannonFixture({
            includeOtherPlayer: true,
            includePlayerMinions: false,
        });
        const clickDialogs = [];
        clickFixture.match.openDialog = async dialog => {
            clickDialogs.push(dialog);
            if (dialog.dialogType === DIALOG_LIST) {
                return {selected: {id: 1}};
            }

            assert.equal(dialog.dialogType, DIALOG_SELECT_TARGET);
            assert.deepEqual(
                dialog.data.cards.map(({id}) => id),
                [clickFixture.player.id, clickFixture.otherPlayer.id],
            );

            return {
                selected: dialog.data.cards.find(({id}) =>
                    id === clickFixture.otherPlayer.id),
            };
        };
        await clickFixture.player.resolveAbility(
            clickFixture.multiCannon.id,
            0,
        );
        assert.deepEqual(
            clickDialogs.map(({dialogType}) => dialogType),
            [DIALOG_LIST, DIALOG_SELECT_TARGET],
        );
        assert.deepEqual(
            clickFixture.otherMinions.map(({damage}) => damage),
            [1, 1],
        );

        const dropFixture = await createMultiCannonFixture({
            includeOtherPlayer: true,
            includePlayerMinions: false,
        });
        const [availableAbility] = await getAbilitiesWithAvailability(
            dropFixture.multiCannon,
            dropFixture.player,
        );
        assert.ok(
            availableAbility.availableTargetIds.includes(
                dropFixture.otherPlayer.id,
            ),
        );
        dropFixture.match.openDialog = async () => {
            assert.fail('The dropped player should preselect the target.');
        };
        await dropFixture.player.resolveAbility(
            dropFixture.multiCannon.id,
            0,
            dropFixture.otherPlayer.id,
        );
        assert.deepEqual(
            dropFixture.otherMinions.map(({damage}) => damage),
            [1, 1],
        );
    });

    test('canceling the clicked Multicañón choice cancels its exhaust cost', async () => {
        const canceledTargetFixture = await createMultiCannonFixture();
        const targetDialogs = [];
        canceledTargetFixture.match.openDialog = async dialog => {
            targetDialogs.push(dialog);
            assert.equal(dialog.dialogType, DIALOG_LIST);
            assert.equal(dialog.showCancel, true);

            return {selected: null};
        };

        await canceledTargetFixture.player.resolveAbility(
            canceledTargetFixture.multiCannon.id,
            0,
        );

        assert.equal(targetDialogs.length, 1);
        assert.equal(canceledTargetFixture.multiCannon.exhausted, false);
        assert.equal(canceledTargetFixture.firstMinion.damage, 0);
    });

    test('resolves new Justice effects against the actual thwart and enemy context', async () => {
        const {cardsFactory, match, player, superhero} =
            await createVenomFixture();
        const {aspects} = await loadCatalog();
        match.scenario = {villain: {}};
        match.refresh = async () => {};
        match.openDialog = async ({data}) => ({
            selected: data?.cards?.[0] ?? data?.options?.[0],
        });
        let enemies = [];
        match.getEnemiesFor = () => enemies;

        const intimidation = cardsFactory.createGameCardFromConfig(
            getAspectCardConfig(aspects, 'justice-tactica-intimidatoria'),
            {owner: player},
        );
        const confusedTarget = createTestMinion(
            cardsFactory,
            player,
            'Confused target',
            true,
        );
        const unconfusedTarget = createTestMinion(
            cardsFactory,
            player,
            'Unconfused target',
        );
        enemies = [confusedTarget, unconfusedTarget];

        const intimidationAbility = intimidation.abilities[0];
        assert.deepEqual(
            intimidationAbility.effect.getValidTarget({
                match,
                player,
                card: intimidation,
                ability: intimidationAbility,
            }),
            [confusedTarget],
        );
        intimidationAbility.effect.selectedTarget = confusedTarget;
        await intimidationAbility.effect.runEffect({
            match,
            player,
            card: intimidation,
            ability: intimidationAbility,
        });
        assert.equal(confusedTarget.damage, 3);
        assert.equal(unconfusedTarget.damage, 0);

        const sonicRifle = cardsFactory.createGameCardFromConfig(
            getAspectCardConfig(aspects, 'justice-fusil-sonico'),
            {owner: player},
        );
        sonicRifle.controller = player;
        player.gameZone.addToGameZone(sonicRifle);
        sonicRifle.abilities[0].prepareEffect({preselectedTarget: true});
        const alreadyConfusedTarget = createTestMinion(
            cardsFactory,
            player,
            'Already confused',
            true,
        );
        enemies = [alreadyConfusedTarget];
        const sonicEffect = sonicRifle.abilities[0].effect;
        const sonicCondition = sonicEffect.effects[0];
        sonicEffect.selectedTarget = alreadyConfusedTarget;
        sonicRifle.counters = 2;
        await sonicRifle.abilities[0].arrow.cost.runEffect({
            match,
            player,
            card: sonicRifle,
            ability: sonicRifle.abilities[0],
        });
        assert.equal(sonicRifle.exhausted, true);
        assert.equal(sonicRifle.counters, 1);
        assert.deepEqual(
            sonicEffect.getEffectParams({match, player}).parentTargets,
            [alreadyConfusedTarget],
        );
        const sonicParams = sonicEffect.getEffectParams({match, player});
        assert.equal(sonicCondition.getMatchingTargets(sonicParams).length, 1);
        assert.equal(
            sonicCondition.getMatchingTargets(sonicParams).length,
            1,
        );
        assert.strictEqual(
            sonicCondition.getMatchingTargets(sonicParams)[0],
            alreadyConfusedTarget,
        );
        await sonicEffect.runEffect({
            match,
            player,
            card: sonicRifle,
            ability: sonicRifle.abilities[0],
        });
        assert.equal(alreadyConfusedTarget.damage, 3);
        assert.equal(alreadyConfusedTarget.isConfused, true);

        const secondSonicRifle = cardsFactory.createGameCardFromConfig(
            getAspectCardConfig(aspects, 'justice-fusil-sonico'),
            {owner: player},
        );
        secondSonicRifle.controller = player;
        player.gameZone.addToGameZone(secondSonicRifle);
        secondSonicRifle.abilities[0].prepareEffect({
            preselectedTarget: true,
        });
        const unconfusedSonicTarget = createTestMinion(
            cardsFactory,
            player,
            'Not confused yet',
        );
        enemies = [unconfusedSonicTarget];
        const secondSonicEffect = secondSonicRifle.abilities[0].effect;
        const secondSonicCondition = secondSonicEffect.effects[0];
        secondSonicEffect.selectedTarget =
            unconfusedSonicTarget;
        secondSonicRifle.counters = 2;
        await secondSonicRifle.abilities[0].arrow.cost.runEffect({
            match,
            player,
            card: secondSonicRifle,
            ability: secondSonicRifle.abilities[0],
        });
        assert.equal(secondSonicRifle.exhausted, true);
        assert.equal(secondSonicRifle.counters, 1);
        const secondSonicParams = secondSonicEffect.getEffectParams({
            match,
            player,
        });
        assert.equal(secondSonicCondition.getMatchingTargets(
            secondSonicParams
        ).length, 0);
        assert.equal(secondSonicCondition.effectNot.effectType, EFFECT_CONFUSE);
        await secondSonicEffect.runEffect({
            match,
            player,
            card: secondSonicRifle,
            ability: secondSonicRifle.abilities[0],
        });
        assert.equal(unconfusedSonicTarget.isConfused, true);
        assert.equal(unconfusedSonicTarget.damage, 0);

        const spectacularEntry = cardsFactory.createGameCardFromConfig(
            getAspectCardConfig(aspects, 'justice-entrada-espectacular'),
            {owner: player},
        );
        const basicThwart = superhero.currentSide.abilities.find(
            ability => ability.isBasic && ability.isThwart,
        );
        assert.ok(basicThwart);
        assert.equal(
            spectacularEntry.abilities[0].trigger,
            TRIGGER_YOU_BASIC_THWART,
        );
        const createThwart = threat => {
            const scheme = {
                isMainScheme: true,
                isScheme: true,
                isSideScheme: false,
                threat,
                canRemoveThreat: () => true,
                removeThreat(amount) {
                    this.threat -= amount;
                },
                async refresh() {},
            };
            const effect = new RemoveThreatEffect({
                ability: basicThwart,
                isThwart: true,
                match,
                selectedTarget: scheme,
                target: TARGET_SCHEME,
                threat: 1,
            });

            return {effect, scheme};
        };
        const {effect: completedThwart, scheme: completedScheme} =
            createThwart(3);
        superhero.damage = 2;
        await spectacularEntry.abilities[0].effect.runEffect({
            match,
            player,
            card: spectacularEntry,
            ability: spectacularEntry.abilities[0],
            effect: completedThwart,
        });
        assert.equal(completedThwart.modifyThwart, 2);
        assert.equal(completedThwart.delayedEffects.length, 1);
        await completedThwart.execute({match, player});
        await completedThwart.resolveDelayedEffects({match, player});
        assert.equal(completedScheme.threat, 0);
        assert.equal(superhero.damage, 0);

        const {effect: partialThwart, scheme: partialScheme} = createThwart(4);
        superhero.damage = 1;
        await spectacularEntry.abilities[0].effect.runEffect({
            match,
            player,
            card: spectacularEntry,
            ability: spectacularEntry.abilities[0],
            effect: partialThwart,
        });
        await partialThwart.execute({match, player});
        await partialThwart.resolveDelayedEffects({match, player});
        assert.equal(partialScheme.threat, 1);
        assert.equal(superhero.damage, 1);
    });

    test('Jack Bandera gains ammo after thwarting and spends it for damage', async () => {
        const {cardsFactory, match, player} = await createVenomFixture();
        const {aspects} = await loadCatalog();
        match.scenario = {villain: {}};
        match.refresh = async () => {};
        const jack = cardsFactory.createGameCardFromConfig(
            getAspectCardConfig(aspects, 'justice-jack-bandera'),
            {owner: player},
        );
        jack.controller = player;
        player.allies.push(jack);
        await jack.initTriggers({match, player});

        const response = jack.abilities.find(({abilityType}) =>
            abilityType === ABILITY_RESPONSE);
        const basicThwart = jack.abilities.find(
            ability => ability.isBasic && ability.isThwart,
        );
        assert.ok(response);
        assert.equal(response.trigger, TRIGGER_THIS_THWARTS);
        assert.ok(basicThwart);

        const scheme = {
            isMainScheme: true,
            isScheme: true,
            isSideScheme: false,
            threat: 2,
            canRemoveThreat: () => true,
            removeThreat(amount) {
                this.threat -= amount;
            },
            async refresh() {},
        };
        match.getSchemesFor = () => [scheme];
        match.openDialog = async ({data}) => ({
            selected: data?.cards?.[0],
        });
        await new RemoveThreatEffect({
            ability: basicThwart,
            isThwart: true,
            match,
            selectedTarget: scheme,
            target: TARGET_SCHEME,
            threat: 1,
        }).runEffect({match, player});
        assert.equal(jack.counters, 1);

        const enemy = createTestMinion(cardsFactory, player, 'Ammo target');
        match.getEnemiesFor = () => [enemy];
        const action = jack.abilities.find(({abilityType}) =>
            abilityType === ABILITY_HERO_ACTION);
        assert.ok(action);
        await action.arrow.cost.runEffect({
            match,
            player,
            card: jack,
            ability: action,
        });
        assert.equal(jack.exhausted, true);
        assert.equal(jack.counters, 0);
        await action.effect.runEffect({
            match,
            player,
            card: jack,
            ability: action,
        });
        assert.equal(enemy.damage, 2);
    });

    test('Jack Bandera suffers one consequential damage after either basic action', async () => {
        const {cardsFactory, match, player} = await createVenomFixture();
        const {aspects} = await loadCatalog();
        const jack = cardsFactory.createGameCardFromConfig(
            getAspectCardConfig(aspects, 'justice-jack-bandera'),
            {owner: player},
        );
        jack.controller = player;
        player.allies.push(jack);
        jack.refresh = async () => {};
        await jack.initTriggers({match, player});

        const basicAttack = jack.abilities.find(
            ability => ability.isBasic && ability.isAttack,
        );
        const basicThwart = jack.abilities.find(
            ability => ability.isBasic && ability.isThwart,
        );
        assert.ok(basicAttack);
        assert.ok(basicThwart);
        assert.equal(jack.attackConsequential, 1);
        assert.equal(jack.thwartConsequential, 1);

        await basicAttack.applyConsequential({match, player});
        assert.equal(jack.damage, 1);
        await basicThwart.applyConsequential({match, player});
        assert.equal(jack.damage, 2);
    });

    test('Starlord deals an encounter card when played and gains Ranged on attack', async () => {
        const {cardsFactory, match, player} = await createVenomFixture();
        const {aspects} = await loadCatalog();
        match.scenario = {
            gameZone: {
                cards: [],
                get inPlayCards() {
                    return this.cards;
                },
            },
            villain: undefined,
        };
        match.openDialog = async ({data}) => ({
            selected: data?.cards?.[0],
        });
        const starlord = cardsFactory.createGameCardFromConfig(
            getAspectCardConfig(aspects, 'basic-starlord'),
            {owner: player},
        );
        assert.equal(starlord.attackConsequential, 1);
        assert.equal(starlord.thwartConsequential, 1);
        const encounterCard = {name: 'Encounter card'};
        let drawnCount;
        const dealtCards = [];
        match.drawEncounterCards = async count => {
            drawnCount = count;

            return [encounterCard];
        };
        player.gameZone.dealEncounterCard = cards => dealtCards.push(...cards);

        const forcedResponse = starlord.abilities.find(({abilityType}) =>
            abilityType === ABILITY_FORCED_RESPONSE);
        assert.ok(forcedResponse);
        assert.equal(forcedResponse.trigger, TRIGGER_CARD_ENTER_PLAY);
        await new PutPlayEffect({
            card: starlord,
            controller: player,
            match,
        }).runEffect({match, player, card: starlord});
        assert.equal(drawnCount, 1);
        assert.deepEqual(dealtCards, [encounterCard]);

        const basicAttack = starlord.abilities.find(
            ability => ability.isBasic && ability.isAttack,
        );
        const rangedAbility = starlord.abilities.find(({trigger}) =>
            trigger === TRIGGER_THIS_ATTACK);
        assert.ok(basicAttack);
        assert.ok(rangedAbility);
        const attack = new DealDamageEffect({
            ability: basicAttack,
            damage: 2,
            match,
            selectedTarget: {isEnemy: true},
        });
        const params = {player};
        await attack.prepare(params);
        await attack.triggerInit(attack.getTriggersParams(params));
        assert.equal(attack.ranged, true);
    });

    test('Pistola de plasma pays its cost and deals one damage', async () => {
        const {cardsFactory, match, player} = await createVenomFixture();
        const {aspects} = await loadCatalog();
        const plasmaPistol = cardsFactory.createGameCardFromConfig(
            getAspectCardConfig(aspects, 'basic-pistola-de-plasma'),
            {owner: player},
        );
        plasmaPistol.controller = player;
        plasmaPistol.counters = 3;
        player.gameZone.addToGameZone(plasmaPistol);
        const action = plasmaPistol.abilities[0];
        const enemy = createTestMinion(cardsFactory, player, 'Plasma target');
        match.getEnemiesFor = () => [enemy];

        await action.arrow.cost.runEffect({
            match,
            player,
            card: plasmaPistol,
            ability: action,
        });
        assert.equal(plasmaPistol.exhausted, true);
        assert.equal(plasmaPistol.counters, 2);
        await action.effect.runEffect({
            match,
            player,
            card: plasmaPistol,
            ability: action,
        });
        assert.equal(enemy.damage, 1);
    });

    test('keeps event base effects unconditional and conditions only their bonuses', async () => {
        const {cardsFactory, player, venom} = await createVenomFixture();
        const [behindEnemyLines, constrictingTendrils, readyForAction,
            movingShot, savageAttack, rebirthProject, multiCannon, ,
            venomPistol] =
            venom.config.cards.map(({card}) => card.params);

        assert.deepEqual(
            behindEnemyLines.abilities[0].params.labels,
            [LABEL_THWART],
        );
        const thwartEffects =
            behindEnemyLines.abilities[0].params.effect.params.effects;
        assert.equal(
            behindEnemyLines.abilities[0].params.effect.type,
            EFFECT_CHAINED,
        );
        assert.equal(thwartEffects[0].type, EFFECT_REMOVE_THREAT);
        assert.equal(thwartEffects[1].type, EFFECT_DO_IF_HAS_PAID);
        assert.equal(thwartEffects[1].params.target, TARGET_ENEMY);
        assert.equal(thwartEffects[1].params.effect.type, EFFECT_CONFUSE);
        assert.equal(thwartEffects[1].params.effectNot, undefined);
        assert.equal(thwartEffects[1].params.exclusive, true);

        const behindCard = cardsFactory.createGameCardFromConfig(
            venom.config.cards[0].card,
            {owner: player},
        );
        const confuseIfPaid = behindCard.abilities[0].effect.effects[1];
        assert.equal(
            confuseIfPaid.checkCondition({
                playCardEffect: {resourcesPaid: [RESOURCE_MENTAL]},
            }),
            true,
        );
        assert.equal(
            confuseIfPaid.checkCondition({
                playCardEffect: {
                    resourcesPaid: [RESOURCE_MENTAL, RESOURCE_ENERGY],
                },
            }),
            false,
        );

        assert.equal(
            constrictingTendrils.abilities[0].params.effect.type,
            EFFECT_CHAINED,
        );
        const defenseEffects =
            constrictingTendrils.abilities[0].params.effect.params.effects;
        assert.equal(defenseEffects[0].type, EFFECT_CANCEL_ATTACK);
        assert.equal(defenseEffects[1].type, EFFECT_DO_IF_HAS_PAID);
        assert.equal(defenseEffects[1].params.effect.type, EFFECT_STUN);
        assert.equal(defenseEffects[1].params.effectNot, undefined);
        assert.equal(defenseEffects[1].params.target, TARGET_VILLAIN);
        assert.equal(
            defenseEffects[1].params.exclusive,
            true,
        );
        assert.equal(
            constrictingTendrils.abilities[0].params.labels[0],
            LABEL_DEFENSE,
        );
        assert.equal(
            constrictingTendrils.abilities[0].type,
            ABILITY_HERO_INTERRUPT,
        );
        const defenseCard = cardsFactory.createGameCardFromConfig(
            venom.config.cards[1].card,
            {owner: player},
        );
        const stunIfPaid = defenseCard.abilities[0].effect.effects[1];
        assert.equal(
            stunIfPaid.checkCondition({
                playCardEffect: {resourcesPaid: [RESOURCE_PHYSICAL]},
            }),
            true,
        );
        assert.equal(
            stunIfPaid.checkCondition({
                playCardEffect: {
                    resourcesPaid: [RESOURCE_PHYSICAL, RESOURCE_MENTAL],
                },
            }),
            false,
        );
        const weaponSearchEffects =
            readyForAction.abilities[0].params.effect.params.effects;
        assert.deepEqual(
            weaponSearchEffects.map(({type}) => type),
            [EFFECT_SEARCH_CARDS, EFFECT_MOVE_TO_HAND],
        );
        assert.deepEqual(weaponSearchEffects[0].params.locations, [PLACE_DECK]);
        assert.deepEqual(
            weaponSearchEffects[0].params.filter,
            {type: CARD_TYPE_UPGRADE, traits: TRAIT_WEAPON},
        );
        assert.equal(
            weaponSearchEffects[0].type,
            EFFECT_SEARCH_CARDS,
        );
        assert.equal(
            movingShot.abilities[0].params.effect.type,
            EFFECT_SIMULTANEOUS,
        );
        assert.deepEqual(savageAttack.abilities[0].params.labels, [LABEL_ATTACK]);
        assert.equal(
            savageAttack.abilities[0].params.effect.params.resources[0],
            RESOURCE_ENERGY,
        );
        assert.equal(
            savageAttack.abilities[0].params.effect.params.exclusive,
            true,
        );
        const savageAttackEffect = savageAttack.abilities[0].params.effect;
        const energyAttack = savageAttackEffect.params.effect;
        const otherAttack = savageAttackEffect.params.effectNot;
        assert.equal(energyAttack.type, EFFECT_DEAL_DAMAGE);
        assert.equal(otherAttack.type, EFFECT_DEAL_DAMAGE);
        assert.equal(energyAttack.params.damage, otherAttack.params.damage);
        assert.equal(energyAttack.params.isAttack, otherAttack.params.isAttack);
        assert.deepEqual(energyAttack.params.keywords, {overkill: true});
        assert.equal(otherAttack.params.keywords, undefined);
        const savageAttackCard = cardsFactory.createGameCardFromConfig(
            venom.config.cards[4].card,
            {owner: player},
        );
        const overkillIfPaid = savageAttackCard.abilities[0].effect;
        assert.equal(
            overkillIfPaid.checkCondition({
                playCardEffect: {resourcesPaid: [RESOURCE_ENERGY]},
            }),
            true,
        );
        assert.equal(
            overkillIfPaid.checkCondition({
                playCardEffect: {
                    resourcesPaid: [RESOURCE_ENERGY, RESOURCE_PHYSICAL],
                },
            }),
            false,
        );
        const rebirthHeal = rebirthProject.abilities[0].params.effect.params
            .options[1];
        assert.equal(rebirthHeal.params.target, TARGET_SOURCE);
        assert.equal(
            rebirthHeal.params.source,
            'player.superhero.currentSide',
        );
        assert.deepEqual(
            rebirthHeal.params.condition,
            {name: 'Flash Thompson'},
        );
        assert.deepEqual(multiCannon.keywords, {restricted: true});
        assert.deepEqual(venomPistol.keywords, {restricted: true});
        const symbioticUnion = venom.config.sides[1].params.abilities.find(
            ({params}) => params.resource === RESOURCE_WILD,
        );
        assert.deepEqual(symbioticUnion.params.limit, {
            count: 1,
            target: TARGET_PHASE,
        });
        assert.deepEqual(
            venom.config.cards.map(({card}) => card.params.resources),
            [
                [RESOURCE_MENTAL],
                [RESOURCE_PHYSICAL],
                [RESOURCE_MENTAL],
                [RESOURCE_ENERGY],
                [RESOURCE_PHYSICAL],
                [RESOURCE_PHYSICAL],
                [RESOURCE_WILD],
                [RESOURCE_MENTAL],
                [RESOURCE_ENERGY],
            ],
        );
        assert.equal(symbioticUnion.params.resource, RESOURCE_WILD);
        const wellEquipped = venom.config.sides[0].params.abilities.find(
            ({params}) => params.name === 'Bien pertrechado',
        );
        assert.equal(
            wellEquipped.params.effect.params.effects[0].type,
            EFFECT_DISCARD_UNTIL,
        );
        assert.equal(
            wellEquipped.params.effect.params.effects[0].params
                .showDiscardedCards,
            true,
        );
    });

    test('cancelling Armas a punto search returns the event to hand', async () => {
        const {cardsFactory, match, player, venom} =
            await createVenomFixture();
        const readyForActionConfig = venom.config.cards.find(({card}) =>
            card.params.name === 'Armas a punto').card;
        const weaponConfig = venom.config.cards.find(({card}) =>
            card.params.name === 'Pistola de Veneno').card;
        const readyForAction = cardsFactory.createGameCardFromConfig(
            readyForActionConfig,
            {owner: player},
        );
        const weapon = cardsFactory.createGameCardFromConfig(
            weaponConfig,
            {owner: player},
        );
        player.hand.addCard(readyForAction);
        player.deck.cards.push(weapon);

        const dialogs = [];
        match.openDialog = async dialog => {
            dialogs.push(dialog);

            return null;
        };
        const playEffect = new PlayCardEffect({
            abilityType: ABILITY_ACTION,
            card: readyForAction,
            match,
        });

        await playEffect.runEffect({card: readyForAction, player});

        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].showCancel, true);
        assert.equal(playEffect.played, false);
        assert.equal(playEffect.paymentCancelled, true);
        assert.deepEqual(player.hand.cards, [readyForAction]);
        assert.equal(player.deck.discardPile.includes(readyForAction), false);
        assert.equal(player.deck.cards.includes(weapon), true);
        assert.equal(readyForAction.isPlaying, false);
    });

    test('heals Flash Thompson rather than a generic Alter Ego target', async () => {
        const {cardsFactory, match, player, superhero, venom} =
            await createVenomFixture(0);
        const rebirthProjectConfig = venom.config.cards.find(({card}) =>
            card.params.name === 'Proyecto Renacimiento 2.0');
        const support = cardsFactory.createGameCardFromConfig(
            rebirthProjectConfig.card,
            {owner: player},
        );
        const ability = support.abilities[0];
        const healEffect = ability.effect.options.find(({effectType}) =>
            effectType === EFFECT_HEAL);

        superhero.damage = 3;
        assert.equal(healEffect.target, TARGET_SOURCE);
        assert.equal(
            healEffect.source,
            'player.superhero.currentSide',
        );
        assert.deepEqual(
            healEffect.getValidTarget({match, player, card: support, ability}),
            [superhero.sides[0]],
        );
        await healEffect.runEffect({match, player, card: support, ability});

        assert.equal(superhero.damage, 0);
    });

    test('applies Restricted limits during play and enforcement', async () => {
        const {cardsFactory, match, player} = await createVenomFixture();
        const {aspects} = await loadCatalog();
        const pistoleraConfig = aspects.find(({_id}) =>
            _id === 'basic-pistolera-de-cinto').card;
        const pistolera = cardsFactory.createGameCardFromConfig(
            pistoleraConfig,
            {owner: player},
        );
        pistolera.controller = player;
        player.gameZone.cards.push(pistolera);
        await pistolera.initTriggers({match, player});

        const dialogs = [];
        const createRestrictedCard = (id, inPlay = true, traits = []) => ({
            abilities: [],
            attachedTo: undefined,
            controller: player,
            id,
            isEvent: false,
            isInPlay: inPlay,
            isMinion: false,
            isPlayerCard: true,
            name: id,
            traits,
            restricted: true,
            async canPlay() {
                return true;
            },
            async discard() {
                const index = player.gameZone.cards.indexOf(this);
                if (index !== -1) {
                    player.gameZone.cards.splice(index, 1);
                }
            },
            async initTriggers() {},
            toObj() {
                return {id: this.id, name: this.name};
            },
            toObjWithAbilityAvailability() {
                return this.toObj();
            },
        });
        const existingCards = [
            createRestrictedCard('restricted-1'),
            createRestrictedCard('restricted-2'),
        ];
        player.gameZone.cards.push(...existingCards);

        const incomingWeapon = createRestrictedCard(
            'restricted-weapon',
            false,
            [TRAIT_WEAPON],
        );
        const playWeaponEffect = new PlayCardEffect({
            card: incomingWeapon,
            match,
        });
        match.openDialog = async dialog => {
            dialogs.push(dialog);
            return {accepted: false};
        };

        assert.equal(await playWeaponEffect.canRun({player}), true);
        assert.equal(dialogs.length, 0);

        const thirdNonWeapon = createRestrictedCard('restricted-3');
        player.gameZone.cards.push(thirdNonWeapon);
        const incomingNonWeapon = createRestrictedCard(
            'restricted-non-weapon',
            false,
        );
        const playNonWeaponEffect = new PlayCardEffect({
            card: incomingNonWeapon,
            match,
        });
        assert.equal(await playNonWeaponEffect.canRun({player}), false);
        assert.equal(dialogs.length, 1);

        player.gameZone.cards.splice(
            0,
            player.gameZone.cards.length,
            pistolera,
            ...Array.from({length: 4}, (_, index) =>
                createRestrictedCard(
                    `restricted-enforcement-${index}`,
                    true,
                    index === 3 ? [TRAIT_WEAPON] : [],
                )),
        );
        match.openDialog = async ({data}) => ({
            selected: data.cards.find(({id}) =>
                id !== 'restricted-enforcement-3'),
        });
        await enforceRestrictedLimit(player, match);

        assert.equal(getRestrictedCards(player).length, 4);
        assert.ok(getRestrictedCards(player).some(card =>
            card.traits.includes(TRAIT_WEAPON)));

        player.gameZone.cards.splice(
            0,
            player.gameZone.cards.length,
            pistolera,
            ...Array.from({length: 4}, (_, index) =>
                createRestrictedCard(`restricted-no-weapon-${index}`)),
        );
        match.openDialog = async ({data}) => ({
            selected: data.cards[0],
        });
        await enforceRestrictedLimit(player, match);

        assert.equal(getRestrictedCards(player).length, 3);
    });
});
