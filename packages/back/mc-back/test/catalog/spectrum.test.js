import assert from 'node:assert/strict';
import {describe, test} from 'node:test';
import {
    ABILITY_ALTEREGO_ACTION,
    ABILITY_BOOST,
    ABILITY_CONSTANT,
    ABILITY_FORCED_RESPONSE,
    ABILITY_HERO_RESPONSE,
    ABILITY_WHEN_DEFEATED,
    ABILITY_WHEN_REVEALED_ALTEREGO,
    ABILITY_WHEN_REVEALED_HERO,
    BACK_CARD_PLAYER,
    CARD_TYPE_ATTACHMENT,
    CARD_TYPE_MINION,
    CARD_TYPE_OBLIGATION,
    CARD_TYPE_SIDE_SCHEME_SCENARIO,
    CARD_TYPE_TREACHERY,
    CLASSIFICATION_BASIC,
    CLASSIFICATION_LEADERSHIP,
    EFFECT_CANNOT,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DISCARD_GAME,
    EFFECT_DO_IF_TARGET,
    EFFECT_DRAW_CARD,
    EFFECT_EXHAUST,
    EFFECT_LASTING,
    EFFECT_PLACE_THREAT,
    EFFECT_READY,
    EFFECT_REMOVE_CARD,
    EFFECT_REMOVE_THREAT,
    EFFECT_SIMULTANEOUS,
    EFFECT_SPEND,
    EFFECT_SWITCH_FACEUP_CARD,
    EFFECT_TAKE_DAMAGE,
    FORM_TYPE_ENERGY,
    KEYWORD_FORM,
    KEYWORD_PERMANENT,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    TARGET_ALL_CHARACTERS_YOU_CONTROL,
    TARGET_ALL_FRIENDLY_CHARACTERS,
    TARGET_ALTEREGO,
    TARGET_ATTACHED,
    TARGET_MAIN_SCHEME,
    TARGET_SCHEME,
    TARGET_SIDE,
    TARGET_UPGRADE_YOU_CONTROL,
    TARGET_YOUR_SUPERHERO,
    TARGET_YOUR_HERO,
    TRAIT_ELITE,
    TRAIT_GENIUS,
    TRIGGER_PLAYER_CAN_FLIP,
    TRIGGER_PLAYER_TURN_END,
    TRIGGER_SUPERHERO_FLIPS,
    TRIGGER_THIS_ACTIVATES,
    TRIGGER_THIS_FLIP,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
} from 'mc-shared';

import {FlipEffect} from '../../src/effects/flip-effect.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';
import {ValidTarget} from '../../src/targets/valid-target.js';
import {MongoDataStore} from '../../../mc-data/index.js';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';

const getCardEntry = (hero, name) =>
    hero.config.cards.find(({card}) => card.params.name === name);

const createSpectrumMatch = async () => {
    const {heroes} = await loadCatalog();
    const spectrum = heroes.find(({_id}) => _id === 'spectrum');
    const match = new Match({
        mc: {mcSocket: {send() {}}},
        name: 'spectrum-energy-identities-test',
    });
    const matchFactory = new MatchFactory(match);
    const superhero = matchFactory.createSuperhero({
        ...spectrum.config,
        precon: [],
    });
    const player = match.createPlayer({
        name: 'Monica Rambeau',
        superhero,
    });
    player.initPlayer();
    match.players = [player];
    match.scenario = {
        addApart(card) {
            this.apart.push(card);
        },
        apart: [],
        deck: {cards: []},
        isSetupKeywordExcluded() {
            return false;
        },
    };
    await match.resolveSetupDecks();

    const permanentCards = match.scenario.apart.filter(card =>
        card.isForm && card.form === FORM_TYPE_ENERGY);
    const setup = superhero.sides[0].abilities.find(({isSetup}) => isSetup);
    await setup.effect.runEffect({
        match,
        player,
        card: superhero.sides[0],
    });

    const energyIdentities = player.upgrades.filter(card =>
        card.isForm && card.form === FORM_TYPE_ENERGY);

    return {
        energyIdentities,
        match,
        matchFactory,
        permanentCards,
        player,
        spectrum,
        superhero,
    };
};

describe('Spectrum', () => {
    test('catalogs both identities, signature cards, and supplied precon references', async () => {
        const {heroes, aspects} = await loadCatalog();
        const spectrum = heroes.find(({_id}) => _id === 'spectrum');

        assert.ok(spectrum);
        assert.deepEqual(spectrum.config.sides.map(({params}) =>
            [params.name, params.hitPoints, params.handSize]), [
            ['Monica Rambeau', 11, 6],
            ['Spectrum', 11, 5],
        ]);
        assert.deepEqual(spectrum.config.sides.map(({params}) =>
            params.abilities.map(({type}) => type)), [
            ['setup', 'forced-response'],
            ['forced-response'],
        ]);
        assert.ok(spectrum.config.sides.every(({params}) =>
            params.abilities
                .filter(({type}) => type === ABILITY_FORCED_RESPONSE)
                .every(({params: abilityParams}) =>
                    abilityParams.hideDialogIfSoleTrigger === true)));
        const obligationEntry = spectrum.config.obligation;
        assert.equal(obligationEntry.count, 1);
        assert.equal(obligationEntry.card.type, CARD_TYPE_OBLIGATION);
        assert.equal(obligationEntry.card.params.name, 'Pérdida de control');
        assert.equal(obligationEntry.card.params.set, 'Spectrum');
        assert.equal(obligationEntry.card.params.image, 'heroes/spectrum/21026.png');
        assert.equal(obligationEntry.card.params.boost, 2);
        assert.equal(obligationEntry.card.params.giveToOwner, true);
        const [energyFlipRestriction] = obligationEntry.card.params.abilities;
        assert.equal(energyFlipRestriction.type, ABILITY_CONSTANT);
        assert.equal(energyFlipRestriction.params.trigger, TRIGGER_PLAYER_CAN_FLIP);
        assert.equal(energyFlipRestriction.params.hideDialog, true);
        assert.equal(
            energyFlipRestriction.params.effect.type,
            EFFECT_CANNOT
        );
        assert.equal(
            energyFlipRestriction.params.effect.params.restriction,
            'flip'
        );
        assert.deepEqual(
            energyFlipRestriction.params.effect.params.targetCondition,
            {form: FORM_TYPE_ENERGY}
        );

        assert.deepEqual(spectrum.config.nemesis.map(({count, card}) =>
            [count, card.type, card.params.name]), [
            [1, CARD_TYPE_MINION, 'Hombre Radiactivo'],
            [1, CARD_TYPE_SIDE_SCHEME_SCENARIO, 'Fusión de núcleo'],
            [2, CARD_TYPE_ATTACHMENT, 'Consumir energía'],
            [1, CARD_TYPE_TREACHERY, 'Descarga radioactiva'],
        ]);
        const radioactiveMan = spectrum.config.nemesis[0].card.params;
        assert.equal(radioactiveMan.image, 'heroes/spectrum/21027.png');
        assert.equal(radioactiveMan.unique, true);
        assert.equal(radioactiveMan.nemesis, true);
        assert.deepEqual(radioactiveMan.traits, [TRAIT_ELITE, TRAIT_GENIUS]);
        assert.deepEqual(
            [radioactiveMan.attack, radioactiveMan.scheme, radioactiveMan.hitPoints],
            [1, 1, 6]
        );
        assert.equal(radioactiveMan.boost, 0);
        assert.equal(radioactiveMan.abilities[0].type, ABILITY_FORCED_RESPONSE);
        assert.equal(
            radioactiveMan.abilities[0].params.trigger,
            TRIGGER_THIS_ACTIVATES
        );
        assert.equal(
            radioactiveMan.abilities[0].params.effect.type,
            EFFECT_DEAL_DAMAGE
        );
        assert.equal(
            radioactiveMan.abilities[0].params.effect.params.target,
            TARGET_ALL_CHARACTERS_YOU_CONTROL
        );
        assert.equal(
            radioactiveMan.abilities[0].params.effect.params.damage,
            1
        );
        assert.equal(
            radioactiveMan.boostAbility.params.effect.type,
            EFFECT_DEAL_DAMAGE
        );
        assert.equal(radioactiveMan.boostAbility.type, ABILITY_BOOST);
        assert.equal(
            radioactiveMan.boostAbility.params.effect.params.target,
            TARGET_ALL_CHARACTERS_YOU_CONTROL
        );
        assert.equal(radioactiveMan.boostAbility.params.effect.params.damage, 1);
        const coreFusion = spectrum.config.nemesis[1].card.params;
        assert.equal(coreFusion.image, 'heroes/spectrum/21028.png');
        assert.deepEqual(coreFusion.startingThreat, [2, true]);
        assert.deepEqual(coreFusion.icons, {crisis: true});
        assert.equal(coreFusion.boost, 3);
        assert.equal(coreFusion.abilities[0].type, ABILITY_WHEN_DEFEATED);
        assert.equal(
            coreFusion.abilities[0].params.effect.type,
            EFFECT_DEAL_DAMAGE
        );
        assert.equal(
            coreFusion.abilities[0].params.effect.params.target,
            TARGET_ALL_FRIENDLY_CHARACTERS
        );
        assert.equal(coreFusion.abilities[0].params.effect.params.damage, 1);
        const consumeEnergy = spectrum.config.nemesis[2].card.params;
        assert.equal(consumeEnergy.image, 'heroes/spectrum/21029.png');
        assert.equal(consumeEnergy.boost, 2);
        assert.equal(consumeEnergy.attach.target, TARGET_YOUR_SUPERHERO);
        assert.equal(
            consumeEnergy.abilities[0].params.trigger,
            TRIGGER_PLAYER_TURN_END
        );
        assert.equal(
            consumeEnergy.abilities[0].params.effect.params.target,
            TARGET_ATTACHED
        );
        assert.equal(
            consumeEnergy.abilities[0].params.effect.type,
            EFFECT_TAKE_DAMAGE
        );
        assert.equal(consumeEnergy.abilities[0].params.effect.params.damage, 1);
        assert.equal(
            consumeEnergy.abilities[1].params.arrow.type,
            EFFECT_SPEND
        );
        assert.deepEqual(
            consumeEnergy.abilities[1].params.arrow.params.resources,
            [RESOURCE_ENERGY, RESOURCE_ENERGY]
        );
        assert.equal(
            consumeEnergy.abilities[1].params.effect.type,
            EFFECT_DISCARD_GAME
        );
        const radioactiveDischarge = spectrum.config.nemesis[3].card.params;
        assert.equal(radioactiveDischarge.image, 'heroes/spectrum/21030.png');
        assert.equal(radioactiveDischarge.boost, 1);
        assert.deepEqual(
            radioactiveDischarge.abilities.map(({type}) => type),
            [ABILITY_WHEN_REVEALED_ALTEREGO, ABILITY_WHEN_REVEALED_HERO]
        );
        assert.equal(
            radioactiveDischarge.abilities[0].params.effect.type,
            EFFECT_PLACE_THREAT
        );
        assert.equal(
            radioactiveDischarge.abilities[0].params.effect.params.threat,
            2
        );
        assert.equal(
            radioactiveDischarge.abilities[0].params.effect.params.target,
            TARGET_MAIN_SCHEME
        );
        assert.equal(
            radioactiveDischarge.abilities[1].params.effect.type,
            EFFECT_TAKE_DAMAGE
        );
        assert.equal(
            radioactiveDischarge.abilities[1].params.effect.params.damage,
            2
        );
        assert.equal(
            radioactiveDischarge.abilities[1].params.effect.params.target,
            TARGET_YOUR_HERO
        );

        const cardCounts = spectrum.config.cards.map(({count, card}) =>
            [card.params.name, count]).sort(([left], [right]) =>
            left.localeCompare(right));
        assert.deepEqual(cardCounts, [
            ['Duplicación energética', 2],
            ['Escudo púlsar', 3],
            ['Estallido gamma', 3],
            ['Fotones', 1],
            ['Gamma', 1],
            ['Maravilla Azul', 1],
            ['Púlsar', 1],
            ['Velocidad de la luz', 3],
            ['Velocidad fotónica', 3],
        ]);
        const energyIdentityCards = spectrum.config.cards.filter(({card}) =>
            card.params.sides?.[1]?.params.keywords?.[KEYWORD_FORM] ===
                FORM_TYPE_ENERGY);
        assert.equal(energyIdentityCards.length, 3);
        assert.ok(energyIdentityCards.every(({card}) =>
            !card.params.sides[1].params.traits?.length &&
            card.params.keywords[KEYWORD_FORM] === FORM_TYPE_ENERGY &&
            card.params.keywords[KEYWORD_PERMANENT] === true));

        const preconRefs = spectrum.config.precon.flatMap(({cardRefs}) =>
            cardRefs.map(({id, count}) => [id, count])).sort(([left], [right]) =>
            left.localeCompare(right));
        assert.deepEqual(preconRefs, [
            ['basic-avengers-mansion', 1],
            ['basic-avengers-tower', 1],
            ['basic-blade', 1],
            ['basic-en-pie-de-guerra', 3],
            ['basic-energy', 1],
            ['basic-genius', 1],
            ['basic-strength', 1],
            ['leadership-aplomo', 3],
            ['leadership-ataque-masivo', 3],
            ['leadership-capitan-america', 1],
            ['leadership-kaluu', 1],
            ['leadership-poderosos-vengadores', 3],
            ['leadership-power-man', 1],
            ['leadership-tigre-blanco', 1],
            ['leadership-todos-juntos', 3],
        ]);
        const fixedCardCount = spectrum.config.cards.reduce(
            (total, {count, card}) =>
                total + (card.params.keywords?.[KEYWORD_PERMANENT] ? 0 : count),
            0
        );
        const preconCardCount = preconRefs.reduce(
            (total, [, count]) => total + count,
            0
        );
        assert.equal(fixedCardCount, 15);
        assert.equal(fixedCardCount + preconCardCount, 40);
        assert.ok(spectrum.config.precon.some(({classification}) =>
            classification === CLASSIFICATION_BASIC));
        assert.ok(spectrum.config.precon.some(({aspect}) =>
            aspect === CLASSIFICATION_LEADERSHIP));

        for (const [id] of preconRefs) {
            assert.ok(
                aspects.some(({_id}) => _id === id),
                `Missing precon reference ${id}`
            );
        }
    });

    test('does not offer Blue Marvel response when the obligation prevents an identity switch', async () => {
        const {
            energyIdentities,
            match,
            matchFactory,
            player,
            spectrum,
            superhero,
        } = await createSpectrumMatch();
        superhero.selectedSide = 1;
        const photons = energyIdentities.find(card =>
            card.sides[1].name === 'Fotones');
        photons.selectedSide = 1;

        const blueMarvel = matchFactory.cardsFactory.createGameCardFromConfig(
            getCardEntry(spectrum, 'Maravilla Azul').card,
            {owner: player}
        );
        player.addToGameZone(blueMarvel);
        await blueMarvel.initTriggers({match, player});
        const response = blueMarvel.abilities.find(({abilityType}) =>
            abilityType === ABILITY_HERO_RESPONSE);
        assert.ok(response);
        const responseTrigger = Object.values(blueMarvel.triggers)
            .flatMap(triggersByPriority =>
                Object.values(triggersByPriority).flat())
            .find(({ability}) => ability === response);
        assert.ok(responseTrigger);
        const responseParams = {card: blueMarvel, match, player};

        assert.equal(await responseTrigger.canTrigger(responseParams), true);

        const obligation = superhero.obligations[0];
        obligation.owner = player;
        player.addToGameZone(obligation);
        await obligation.initTriggers({match, player});

        assert.equal(await responseTrigger.canTrigger(responseParams), false);
    });

    test('obligation restricts energy identity flips and can be removed by exhausting Monica', async () => {
        const {
            energyIdentities,
            match,
            player,
            superhero,
        } = await createSpectrumMatch();
        const obligation = superhero.obligations[0];
        obligation.owner = player;
        player.addToGameZone(obligation);
        await obligation.initTriggers({match, player});

        assert.equal(await player.canFlip({card: superhero}), true);
        assert.equal(await player.canFlip({card: energyIdentities[0]}), false);

        superhero.selectedSide = 0;
        const action = obligation.abilities.find(({abilityType}) =>
            abilityType === ABILITY_ALTEREGO_ACTION);
        assert.ok(action);
        assert.equal(action.arrow.cost.effectType, EFFECT_EXHAUST);
        assert.equal(action.arrow.cost.target, TARGET_ALTEREGO);
        assert.equal(action.effect.effectType, EFFECT_REMOVE_CARD);
        await action.resolveAbility({card: obligation, match, player});

        assert.equal(superhero.exhausted, true);
        assert.equal(player.gameZone.cards.includes(obligation), false);
    });

    test('loses the active energy identity when changing to alter ego under the obligation', async () => {
        const {
            energyIdentities,
            match,
            player,
            superhero,
        } = await createSpectrumMatch();
        superhero.selectedSide = 1;
        const activeIdentity = energyIdentities.find(card =>
            card.sides[1].name === 'Fotones');
        activeIdentity.selectedSide = 1;

        const obligation = superhero.obligations[0];
        obligation.owner = player;
        player.addToGameZone(obligation);
        await obligation.initTriggers({match, player});

        assert.equal(await player.canFlip({card: activeIdentity}), false);

        const flipEffect = new FlipEffect({
            match,
            selectedFormTarget: superhero.sides[0],
            selectedTarget: superhero,
        });
        await flipEffect.execute({
            card: superhero,
            match,
            own: true,
            player,
        });

        assert.equal(superhero.currentSide.name, 'Monica Rambeau');
        assert.equal(activeIdentity.selectedSide, 0);
    });

    test('resolves the nemesis damage, attachment, and reveal abilities', async () => {
        const {match, player, superhero} = await createSpectrumMatch();
        const radioactiveMan = superhero.nemesis.find(({name}) =>
            name === 'Hombre Radiactivo');
        const activationResponse = radioactiveMan.abilities.find(({abilityType}) =>
            abilityType === ABILITY_FORCED_RESPONSE);
        await activationResponse.effect.runEffect({
            match,
            player,
            card: radioactiveMan,
            triggeredCard: radioactiveMan,
        });
        assert.equal(superhero.damage, 1);

        await radioactiveMan.boostAbility.effect.runEffect({
            match,
            player,
            card: radioactiveMan,
        });
        assert.equal(superhero.damage, 2);

        const coreFusion = superhero.nemesis.find(({name}) =>
            name === 'Fusión de núcleo');
        await coreFusion.abilities[0].effect.runEffect({
            match,
            player,
            card: coreFusion,
            triggeredCard: coreFusion,
        });
        assert.equal(superhero.damage, 3);

        const consumeEnergy = superhero.nemesis.find(({name}) =>
            name === 'Consumir energía');
        consumeEnergy.attachedTo = superhero;
        await consumeEnergy.abilities[0].effect.runEffect({
            match,
            player,
            card: consumeEnergy,
            triggeredCard: consumeEnergy,
        });
        assert.equal(superhero.damage, 4);

        const mainScheme = {
            isMainScheme: true,
            threat: 0,
            value: 20,
            canRemoveThreat() {
                return this.threat > 0;
            },
            removeThreat(amount) {
                this.threat = Math.max(0, this.threat - amount);
            },
            async refresh() {},
            placeThreat(amount) {
                this.threat += amount;
            },
        };
        match.scenario.mainScheme = mainScheme;
        match.scenario.schemes = [mainScheme];
        match.scenario.completeMainScheme = async () => {};
        const radioactiveDischarge = superhero.nemesis.find(({name}) =>
            name === 'Descarga radioactiva');
        superhero.selectedSide = 0;
        await radioactiveDischarge.abilities[0].effect.runEffect({
            match,
            player,
            card: radioactiveDischarge,
            triggeredCard: radioactiveDischarge,
        });
        assert.equal(mainScheme.threat, 2);

        superhero.selectedSide = 1;
        await radioactiveDischarge.abilities[1].effect.runEffect({
            match,
            player,
            card: radioactiveDischarge,
            triggeredCard: radioactiveDischarge,
        });
        assert.equal(superhero.damage, 6);
    });

    test('pairs energy identity flips with their other effects before flip responses', async () => {
        const {heroes} = await loadCatalog();
        const spectrum = heroes.find(({_id}) => _id === 'spectrum');
        const photons = getCardEntry(spectrum, 'Fotones').card;
        const photonFlip = photons.params.sides[1].params.abilities.find(
            ({params}) => params.trigger === TRIGGER_THIS_FLIP
        ).params.effect;
        const photonSpeed = getCardEntry(
            spectrum,
            'Velocidad fotónica'
        ).card.params.abilities[0].params.effect.params;

        assert.deepEqual(photonFlip, {
            type: EFFECT_REMOVE_THREAT,
            params: {target: TARGET_SCHEME, threat: 1},
        });
        assert.deepEqual(photonSpeed.effect.params, {
            target: TARGET_SCHEME,
            threat: 4,
            ignoreCrisis: true,
        });
        const photonEvent = getCardEntry(
            spectrum,
            'Velocidad fotónica'
        ).card.params.abilities[0].params.effect.params.effectNot;
        const [photonSwitch, photonThreat] = photonEvent.params.effects;
        const gammaEvent = getCardEntry(
            spectrum,
            'Estallido gamma'
        ).card.params.abilities[0].params.effect.params.effectNot;
        const [gammaSwitch, gammaDamage] = gammaEvent.params.effects;

        assert.deepEqual(photonThreat.params, {
            target: TARGET_SCHEME,
            threat: 4,
        });
        assert.equal(photonEvent.type, EFFECT_SIMULTANEOUS);
        assert.equal(photonSwitch.type, EFFECT_SWITCH_FACEUP_CARD);
        assert.equal(photonSwitch.params.deferTriggers, true);
        assert.equal(gammaEvent.type, EFFECT_SIMULTANEOUS);
        assert.equal(gammaSwitch.params.deferTriggers, true);
        assert.equal(gammaDamage.type, EFFECT_DEAL_DAMAGE);

        const pulsarShield = getCardEntry(
            spectrum,
            'Escudo púlsar'
        ).card.params.abilities[0].params.effect;
        const [pulsarBranch, readyEffect] = pulsarShield.params.effects;

        assert.equal(pulsarShield.type, EFFECT_SIMULTANEOUS);
        assert.equal(pulsarBranch.type, EFFECT_DO_IF_TARGET);
        assert.equal(
            pulsarBranch.params.effect.type,
            EFFECT_LASTING
        );
        assert.equal(
            pulsarBranch.params.effectNot.type,
            EFFECT_SWITCH_FACEUP_CARD
        );
        assert.equal(pulsarBranch.params.effectNot.params.deferTriggers, true);
        assert.equal(readyEffect.type, EFFECT_READY);
        assert.equal(readyEffect.params.target, TARGET_YOUR_SUPERHERO);

        const lightSpeed = getCardEntry(
            spectrum,
            'Velocidad de la luz'
        ).card.params.abilities[0].params.effect;
        const [lightSpeedSwitch, drawCard] = lightSpeed.params.effects;
        assert.equal(lightSpeed.type, EFFECT_SIMULTANEOUS);
        assert.equal(lightSpeedSwitch.params.deferTriggers, true);
        assert.equal(drawCard.type, EFFECT_DRAW_CARD);
    });

    test('sets aside permanent identities before the player deck is drawn', async () => {
        const {heroes} = await loadCatalog();
        const spectrum = heroes.find(({_id}) => _id === 'spectrum');
        const store = new MongoDataStore();
        store.database = {
            collection(name) {
                if (name === 'heroes') {
                    return {findOne: async () => spectrum};
                }

                return {
                    find() {
                        return {
                            sort() {
                                return this;
                            },
                            toArray: async () => [],
                        };
                    },
                };
            },
        };

        const catalog = await store.getDeckEditorCatalog('spectrum');
        const catalogPermanentCards = catalog.hero.fixedCards.filter(card =>
            card.permanent);

        assert.equal(catalog.hero.baseCardCount, 15);
        assert.equal(catalogPermanentCards.length, 3);
        assert.ok(catalogPermanentCards.every(card =>
            card.keywords[KEYWORD_FORM] === FORM_TYPE_ENERGY));

        const {match, player, energyIdentities, permanentCards} =
            await createSpectrumMatch();
        assert.equal(permanentCards.length, 3);
        assert.equal(energyIdentities.length, 3);
        assert.ok(permanentCards.every(card =>
            !player.deck.cards.includes(card)));
        assert.equal(match.scenario.apart.length, 0);
    });

    test('serializes energy identities as permanent while face up or face down', async () => {
        const {energyIdentities} = await createSpectrumMatch();

        energyIdentities.forEach(card => {
            card.selectedSide = 0;
            assert.equal(card.toObj().permanent, true);
            assert.equal(card.toObj().image, BACK_CARD_PLAYER);

            card.selectedSide = 1;
            assert.equal(card.toObj().permanent, true);
            assert.equal(card.toObj().image, card.sides[1].card.image);
        });
    });

    test('shows energy identity faces in the selection dialog while they stay facedown', async () => {
        const {energyIdentities, match, player, superhero} =
            await createSpectrumMatch();
        let selectionDialog;
        match.openDialog = async dialog => {
            selectionDialog = dialog;
            return {selected: dialog.data.cards[0]};
        };
        const flipEffect = new FlipEffect({
            condition: {
                selectedSide: 0,
                form: FORM_TYPE_ENERGY,
            },
            formTarget: TARGET_SIDE,
            match,
            target: TARGET_UPGRADE_YOU_CONTROL,
        });

        await flipEffect.prepare({
            card: superhero.sides[1],
            match,
            player,
        });

        assert.deepEqual(
            selectionDialog.data.cards.map(({name, image}) => [name, image]).sort(),
            [
                ['Fotones', 'heroes/spectrum/21003.png'],
                ['Gamma', 'heroes/spectrum/21002.png'],
                ['Púlsar', 'heroes/spectrum/21004.png'],
            ].sort()
        );
        assert.strictEqual(flipEffect.selectedTarget, energyIdentities[0]);
        assert.ok(energyIdentities.every(card => card.selectedSide === 0));
    });

    test('shows energy identity faces for every target selection without changing the table cards', async () => {
        const {energyIdentities, match, player} = await createSpectrumMatch();
        let selectionDialog;
        match.openDialog = async dialog => {
            selectionDialog = dialog;
            return {
                selected: dialog.data.cards.find(card =>
                    card.name === 'Fotones'),
            };
        };

        const selected = await new ValidTarget({match}).selectTarget({
            player,
            targetCandidates: energyIdentities,
            target: TARGET_UPGRADE_YOU_CONTROL,
        });

        assert.deepEqual(
            selectionDialog.data.cards.map(({name, image}) => [name, image]),
            [
                ['Gamma', 'heroes/spectrum/21002.png'],
                ['Fotones', 'heroes/spectrum/21003.png'],
                ['Púlsar', 'heroes/spectrum/21004.png'],
            ]
        );
        assert.strictEqual(
            selected,
            energyIdentities.find(card => card.sides[1].name === 'Fotones')
        );
        assert.ok(energyIdentities.every(card =>
            card.selectedSide === 0 &&
            card.currentSide.card.image === BACK_CARD_PLAYER));
    });

    test('puts all energy identities into play facedown, switches one face up, and generates its resource', async () => {
        const {
            match,
            matchFactory,
            player,
            spectrum,
            superhero,
            energyIdentities,
        } = await createSpectrumMatch();
        const gamma = energyIdentities.find(card =>
            card.sides[1].name === 'Gamma');
        const photons = energyIdentities.find(card =>
            card.sides[1].name === 'Fotones');
        const pulsar = energyIdentities.find(card =>
            card.sides[1].name === 'Púlsar');

        assert.equal(energyIdentities.length, 3);
        assert.ok(energyIdentities.every(card =>
            card.sides[1].form === FORM_TYPE_ENERGY));
        assert.ok(energyIdentities.every(card => card.selectedSide === 0));
        assert.ok(energyIdentities.every(card =>
            card.currentSide.name === 'Identidad de energía' &&
            card.currentSide.card.image === BACK_CARD_PLAYER));

        match.triggerCards = {};
        energyIdentities.forEach(card => {
            card.sides[1].abilities = [];
        });
        superhero.selectedSide = 1;

        const transformResponse = superhero.sides[1].abilities.find(({trigger}) =>
            trigger === TRIGGER_YOUR_SUPERHERO_FLIPS);
        transformResponse.effect.selectedTarget = gamma;
        await transformResponse.effect.runEffect({
            match,
            player,
            card: superhero,
            triggeredCard: superhero,
        });

        assert.equal(gamma.selectedSide, 1);
        assert.equal(photons.selectedSide, 0);
        assert.equal(pulsar.selectedSide, 0);

        const lightSpeed = superhero.cards.find(card =>
            card.name === 'Velocidad de la luz');
        const lightSpeedAbility = lightSpeed.abilities[0];
        match.openDialog = async ({data}) => ({
            selected: data.cards.find(({id, parentId}) =>
                id === photons.id || parentId === photons.id),
        });
        await lightSpeedAbility.effect.runEffect({
            match,
            player,
            card: lightSpeed,
        });

        assert.equal(gamma.selectedSide, 0);
        assert.equal(photons.selectedSide, 1);
        assert.equal(pulsar.selectedSide, 0);

        const duplication = getCardEntry(spectrum, 'Duplicación energética');
        const resourceCard = matchFactory.cardsFactory.createGameCardFromConfig(
            duplication.card
        );
        const resourceAbility = resourceCard.abilities[0];
        assert.deepEqual(
            resourceAbility.getGeneratedResources({match, player}),
            [RESOURCE_MENTAL]
        );

        superhero.selectedSide = 0;
        match.getEnemiesFor = () => [];
        const energySaving = superhero.sides[0].abilities.find(({name}) =>
            name === 'Ahorro de energía');
        await energySaving.effect.runEffect({
            match,
            player,
            card: superhero.sides[0],
            triggeredCard: superhero,
        });
        assert.ok(energyIdentities.every(card => card.selectedSide === 0));
    });

    test('flipping a regular upgrade does not use identity flip restrictions or triggers', async () => {
        const {match, player} = await createSpectrumMatch();
        let canFlipCalls = 0;
        player.canFlip = async () => {
            canFlipCalls++;
            return false;
        };
        const triggerCalls = [];
        const sides = [{}, {}];
        const upgrade = {
            endTriggers() {},
            async initTriggers() {},
            async refresh() {},
            isForm: false,
            isSuperhero: false,
            owner: player,
            selectedSide: 0,
            sides,
        };
        const flipEffect = new FlipEffect({
            match,
            selectedTarget: upgrade,
            selectedFormTarget: sides[1],
        });
        flipEffect.trigger = async (_priority, triggerTypes) => {
            triggerCalls.push(triggerTypes);
        };

        await flipEffect.execute({match, player, card: upgrade});

        assert.equal(canFlipCalls, 0);
        assert.equal(upgrade.selectedSide, 1);
        assert.equal(triggerCalls.length, 3);
        assert.ok(triggerCalls.every(triggerTypes =>
            triggerTypes.length === 1 &&
            triggerTypes[0] === TRIGGER_THIS_FLIP &&
            !triggerTypes.includes(TRIGGER_SUPERHERO_FLIPS) &&
            !triggerTypes.includes(TRIGGER_YOUR_SUPERHERO_FLIPS)));
    });

    test('flipping an energy identity without an active one does not change identity', async () => {
        const {match, player} = await createSpectrumMatch();
        let canFlip = false;
        let canFlipCalls = 0;
        player.canFlip = async () => {
            canFlipCalls++;
            return canFlip;
        };
        const triggerCalls = [];
        const sides = [{}, {}];
        const identity = {
            endTriggers() {},
            async initTriggers() {},
            async refresh() {},
            isForm: true,
            isSuperhero: false,
            owner: player,
            selectedSide: 0,
            sides,
        };
        const flipEffect = new FlipEffect({
            match,
            selectedTarget: identity,
            selectedFormTarget: sides[1],
        });
        flipEffect.trigger = async (...args) => triggerCalls.push(args);

        await flipEffect.execute({match, player, card: identity});
        assert.equal(canFlipCalls, 1);
        assert.equal(identity.selectedSide, 0);
        assert.equal(triggerCalls.length, 0);

        canFlip = true;
        await flipEffect.execute({match, player, card: identity, own: true});

        assert.equal(canFlipCalls, 2);
        assert.equal(identity.selectedSide, 1);
        assert.equal(identity.flipped, undefined);
        assert.equal(player.superhero.flipped, false);
        assert.deepEqual(triggerCalls.map(([, types]) => types), [
            [TRIGGER_THIS_FLIP],
            [TRIGGER_THIS_FLIP],
            [TRIGGER_THIS_FLIP],
        ]);
        assert.ok(triggerCalls.every(([, , params]) =>
            params.player === player &&
            params.card === identity &&
            params.triggeredCard === identity));
    });

    test('every configured ability compiles to an effect with canRun', async () => {
        const {heroes} = await loadCatalog();
        const spectrum = heroes.find(({_id}) => _id === 'spectrum');
        const match = new Match({name: 'spectrum-ability-compilation-test'});
        const matchFactory = new MatchFactory(match);
        const superhero = matchFactory.createSuperhero({
            ...spectrum.config,
            precon: [],
        });
        const cards = [
            ...superhero.sides,
            ...superhero.cards,
            ...superhero.obligations,
            ...superhero.nemesis,
        ];

        for (const card of cards) {
            const sides = card.sides.length ? card.sides : [card];
            for (const side of sides) {
                for (const ability of [
                    ...side.abilities,
                    ...(side.boostAbility ? [side.boostAbility] : []),
                ]) {
                    assert.equal(
                        typeof ability.effect?.canRun,
                        'function',
                        `Missing runnable effect on ${ability.name ?? side.name}`
                    );
                }
            }
        }
    });
});
