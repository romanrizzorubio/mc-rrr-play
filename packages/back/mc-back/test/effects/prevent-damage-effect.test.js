import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    CALC_COUNT,
    DIALOG_SELECT_NUMBER,
    EFFECT_PREVENT_DAMAGE,
    EFFECT_PREVENT_PLACE_DAMAGE,
    TARGET_CARD,
    TARGET_EFFECT,
} from 'mc-shared';
import {Match} from '../../src/model/match/match.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {TakeDamageEffect} from '../../src/effects/take-damage-effect.js';
import {DealDamageEffect} from '../../src/effects/deal-damage-effect.js';
import {CharacterWouldTakeDamageTrigger} from '../../src/triggers/character-would-take-damage-trigger.js';

describe('explicit damage prevention', () => {
    const createContext = ({
        pendingAttack = false,
        multiple = false,
        cards = [],
        damage = 5,
        preventDamage = 0,
    } = {}) => {
        const match = new Match({name: 'prevention-test', mc: {mcSocket: {send() {}}}});
        new MatchFactory(match);
        const target = {
            id: 'damaged-character',
            name: 'Personaje',
            match,
            damage: 0,
            placeDamage(damage) {this.damage += damage;},
            async refresh() {},
        };
        const other = {...target, id: 'other-character', name: 'Otro personaje'};
        const EffectClass = pendingAttack ? DealDamageEffect : TakeDamageEffect;
        const incoming = new EffectClass({
            match,
            damage: multiple ? [3, 5] : damage,
            preventDamage,
            selectedTarget: multiple ? [other, target] : target,
            isAttack: pendingAttack,
        });
        const trigger = new CharacterWouldTakeDamageTrigger({card: target, target: TARGET_CARD});
        const params = trigger.getAbilityParams(incoming.getTriggersParams({
            match,
            player: {},
            card: target,
            cards,
        }));

        return {match, incoming, params, target};
    };

    for (const pendingAttack of [false, true]) {
        for (const multiple of [false, true]) {
            for (const calculated of [false, true]) {
                test(`zero ${calculated ? 'calculated' : 'fixed'} prevention leaves ${multiple ? 'multiple targets' : 'one target'} unchanged in ${pendingAttack ? 'an attack' : 'damage'}`, async () => {
                    const {match, incoming, params} = createContext({pendingAttack, multiple});
                    const effect = match.effectsFactory.createEffect({
                        type: EFFECT_PREVENT_DAMAGE,
                        params: {
                            target: TARGET_EFFECT,
                            ...(calculated ?
                                {paramsCalc: {target: 'cards', formula: CALC_COUNT}} :
                                {damage: 0}),
                        },
                    });
                    assert.equal(effect.preventAll, false);
                    assert.equal(await effect.canRun(params), false);

                    await effect.runEffect(params);

                    assert.deepEqual(incoming.takenDamage, pendingAttack ? 0 : multiple ? [3, 5] : 5);
                    assert.deepEqual(incoming.preventDamage, multiple ? [0, 0] : 0);
                });
            }
        }
    }

    test('a positive calculation avoids only the calculated amount', async () => {
        const {match, incoming, params} = createContext({cards: [{}, {}]});
        const effect = match.effectsFactory.createEffect({
            type: EFFECT_PREVENT_DAMAGE,
            params: {
                target: TARGET_EFFECT,
                paramsCalc: {target: 'cards', formula: CALC_COUNT},
            },
        });
        assert.equal(await effect.canRun(params), true);

        await effect.runEffect(params);

        assert.equal(incoming.preventDamage, 2);
        assert.equal(incoming.takenDamage, 3);
    });

    for (const [incomingDamage, selectedDamage, maxDamage] of [
        [2, 1, 2],
        [2, 2, 2],
        [8, 3, 5],
    ]) {
        test(`selectable prevention accepts ${selectedDamage} of ${incomingDamage} damage with a cap of ${maxDamage}`, async () => {
            const {match, incoming, params} = createContext({
                damage: incomingDamage,
            });
            let selectionDialog;
            match.openDialog = async dialog => {
                selectionDialog = dialog;

                return {value: selectedDamage};
            };
            const effect = match.effectsFactory.createEffect({
                type: EFFECT_PREVENT_DAMAGE,
                params: {
                    target: TARGET_EFFECT,
                    damage: 5,
                    selectDamage: true,
                },
            });

            await effect.runEffect(params);

            assert.equal(selectionDialog.dialogType, DIALOG_SELECT_NUMBER);
            assert.equal(selectionDialog.data.min, 1);
            assert.equal(selectionDialog.data.max, maxDamage);
            assert.equal(selectionDialog.data.step, 1);
            assert.equal(selectionDialog.data.label, 'Daño que quieres evitar');
            assert.match(selectionDialog.subtitle, new RegExp(
                `Vas a sufrir ${incomingDamage} de daño`
            ));
            assert.equal(effect.preventedDamage, selectedDamage);
            assert.equal(incoming.preventDamage, selectedDamage);
            assert.equal(incoming.takenDamage, incomingDamage - selectedDamage);
        });
    }

    test('rejects selecting zero damage to prevent', async () => {
        const {match, incoming, params} = createContext({damage: 2});
        match.openDialog = async () => ({value: 0});
        const effect = match.effectsFactory.createEffect({
            type: EFFECT_PREVENT_DAMAGE,
            params: {
                target: TARGET_EFFECT,
                damage: 5,
                selectDamage: true,
            },
        });

        await assert.rejects(effect.runEffect(params), {
            message: 'PreventDamageEffect received an invalid selected damage amount.',
        });
        assert.equal(incoming.preventDamage, 0);
        assert.equal(incoming.takenDamage, 2);
    });

    test('does not ask for a number when no damage can be prevented', async () => {
        const {match, params} = createContext({damage: 0});
        let dialogOpened = false;
        match.openDialog = async () => {
            dialogOpened = true;

            return {value: 0};
        };
        const effect = match.effectsFactory.createEffect({
            type: EFFECT_PREVENT_DAMAGE,
            params: {
                target: TARGET_EFFECT,
                damage: 5,
                selectDamage: true,
            },
        });

        assert.equal(await effect.selectPreventionDamage(params, 0), 0);
        assert.equal(dialogOpened, false);
    });

    test('reports only the remaining damage this effect prevents', async () => {
        const {match, incoming, params} = createContext({
            damage: 5,
            preventDamage: 2,
        });
        const effect = match.effectsFactory.createEffect({
            type: EFFECT_PREVENT_DAMAGE,
            params: {
                target: TARGET_EFFECT,
                damage: 5,
            },
        });

        await effect.runEffect(params);

        assert.equal(effect.preventedDamage, 3);
        assert.ok(effect.outputParams.includes('preventedDamage'));
        assert.equal(incoming.takenDamage, 0);
    });

    test('an explicit total-prevention flag avoids all incoming damage', async () => {
        const {match, incoming, params} = createContext();
        const effect = match.effectsFactory.createEffect({
            type: EFFECT_PREVENT_DAMAGE,
            params: {target: TARGET_EFFECT, preventAll: true},
        });

        await effect.runEffect(params);

        assert.equal(incoming.preventDamage, 5);
        assert.equal(incoming.takenDamage, 0);
    });

    test('a last-step amount of zero remains zero even with a positive configured amount', async () => {
        const {match, incoming, params} = createContext();
        const effect = match.effectsFactory.createEffect({
            type: EFFECT_PREVENT_DAMAGE,
            params: {
                target: TARGET_EFFECT,
                damage: 3,
                paramsLastStep: {damage: 0},
            },
        });

        await effect.runEffect({...params, isLastStep: true});

        assert.equal(incoming.preventDamage, 0);
        assert.equal(incoming.takenDamage, 5);
    });

    for (const count of [0, 2]) {
        test(`prevention placed on a source uses exactly ${count} calculated damage`, async () => {
            const {match, incoming, params, target} = createContext({
                cards: Array.from({length: count}, () => ({})),
            });
            const effect = match.effectsFactory.createEffect({
                type: EFFECT_PREVENT_PLACE_DAMAGE,
                params: {
                    selectedTarget: target,
                    paramsCalc: {target: 'cards', formula: CALC_COUNT},
                },
            });

            await effect.runEffect({...params, damage: 99});

            assert.equal(incoming.preventDamage, count);
            assert.equal(incoming.takenDamage, 5 - count);
            assert.equal(target.damage, count);
        });
    }

    test('confirmation uses the same positive calculation and rejects a zero preview', async () => {
        const {match, params, target} = createContext({cards: [{}, {}]});
        let preview;
        match.openDialog = async dialog => {
            preview = dialog.data.preventedDamage;
            return {confirmed: true};
        };
        const effect = match.effectsFactory.createEffect({
            type: EFFECT_PREVENT_DAMAGE,
            params: {
                target: TARGET_EFFECT,
                requiresPrePlayConfirmation: true,
                paramsCalc: {target: 'cards', formula: CALC_COUNT},
            },
        });
        effect.ability = {card: {name: 'Prevención', toObj: () => ({name: 'Prevención'})}};
        assert.equal(await effect.confirmBeforeResolve({
            ...params,
            triggeredTargetCharacter: target,
        }), true);
        assert.equal(preview, 2);

        await assert.rejects(effect.confirmBeforeResolve({...params, cards: []}),
            /positive integer damage amount/);
    });
});
