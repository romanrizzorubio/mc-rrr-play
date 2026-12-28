import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    PRIORITY_CONSTANT,
    PRIORITY_FORCED_RESPONSE,
    PRIORITY_RESPONSE,
    TRIGGER_SUPERHERO_FLIPS,
    TRIGGER_THIS_FLIP,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
} from 'mc-shared';
import {FlipEffect} from '../../src/effects/flip-effect.js';
import {SimultaneousEffect} from '../../src/effects/simultaneous-effect.js';
import {SwitchFaceupCardEffect} from '../../src/effects/switch-faceup-card-effect.js';

describe('FlipEffect', () => {
    test('waits for the identity refresh before completing a flip', async () => {
        let resolveRefresh;
        let refreshStarted = false;
        let refreshFinished = false;
        let effectFinished = false;
        const refresh = new Promise(resolve => {
            resolveRefresh = resolve;
        });
        const sides = [{}, {}];
        const selectedTarget = {
            sides,
            endTriggers() {},
            async initTriggers() {},
            async refresh() {
                refreshStarted = true;
                await refresh;
                refreshFinished = true;
            },
        };
        const effect = new FlipEffect({
            selectedTarget,
            selectedFormTarget: sides[1],
        });
        effect.trigger = async () => {};

        const execution = effect.execute({own: true}).then(() => {
            effectFinished = true;
        });

        await new Promise(resolve => setImmediate(resolve));
        assert.equal(refreshStarted, true);
        assert.equal(effectFinished, false);

        resolveRefresh();
        await execution;

        assert.equal(refreshFinished, true);
        assert.equal(effectFinished, true);
    });

    test('emits player-flip triggers with the player who changed identity', async () => {
        const triggerCalls = [];
        const sides = [{isHero: false}, {isHero: true}];
        const player = {
            hand: {
                async refresh() {},
            },
            isPlayer: true,
        };
        const selectedTarget = {
            endTriggers() {},
            async initTriggers() {},
            async refresh() {},
            owner: player,
            selectedSide: 0,
            sides,
            isSuperhero: true,
            get isHero() {
                return this.sides[this.selectedSide].isHero;
            },
        };
        const effect = new FlipEffect({
            selectedTarget,
            selectedFormTarget: sides[1],
        });
        effect.trigger = async (...args) => triggerCalls.push(args);

        await effect.execute({player});

        assert.deepEqual(triggerCalls.map(([priority, types]) => [priority, types]), [
            [PRIORITY_CONSTANT, [
                TRIGGER_THIS_FLIP,
                TRIGGER_SUPERHERO_FLIPS,
                TRIGGER_YOUR_SUPERHERO_FLIPS,
            ]],
            [PRIORITY_FORCED_RESPONSE, [
                TRIGGER_THIS_FLIP,
                TRIGGER_SUPERHERO_FLIPS,
                TRIGGER_YOUR_SUPERHERO_FLIPS,
            ]],
            [PRIORITY_RESPONSE, [
                TRIGGER_THIS_FLIP,
                TRIGGER_SUPERHERO_FLIPS,
                TRIGGER_YOUR_SUPERHERO_FLIPS,
            ]],
        ]);
        assert.ok(triggerCalls.every(([, , params]) => params.effect === effect));
        assert.ok(triggerCalls.every(([, , params]) => params.player === player));
        assert.ok(triggerCalls.every(([, , params]) => params.card === selectedTarget));
        assert.ok(triggerCalls.every(([, , params]) => params.triggeredCard === selectedTarget));
    });

    test('switching active forms emits one identity-change trigger for the new form', async () => {
        const triggerCalls = [];
        const player = {
            hand: {async refresh() {}},
            isPlayer: true,
        };
        const createForm = (id, selectedSide) => ({
            endTriggers() {},
            id,
            async initTriggers() {},
            async refresh() {},
            isForm: true,
            isSuperhero: false,
            owner: player,
            selectedSide,
            sides: [{}, {}],
        });
        const activeForm = createForm('active-form', 1);
        const selectedForm = createForm('selected-form', 0);
        const switchEffect = new SwitchFaceupCardEffect({
            activeCondition: {},
            match: {},
            selectedTarget: selectedForm,
        });
        switchEffect.activeValidTarget.getValidTarget = () => [activeForm];

        const originalRunEffect = FlipEffect.prototype.runEffect;
        const originalTrigger = FlipEffect.prototype.trigger;
        FlipEffect.prototype.runEffect = async function(params) {
            return this.execute(params);
        };
        FlipEffect.prototype.trigger = async function(priority, types, params) {
            triggerCalls.push({
                card: params.triggeredCard,
                priority,
                types,
            });
        };

        try {
            await switchEffect.execute({player});
        } finally {
            FlipEffect.prototype.runEffect = originalRunEffect;
            FlipEffect.prototype.trigger = originalTrigger;
        }

        const activeFormCalls = triggerCalls.filter(({card}) =>
            card === activeForm);
        const selectedFormCalls = triggerCalls.filter(({card}) =>
            card === selectedForm);
        assert.ok(activeFormCalls.every(({types}) =>
            types.length === 1 && types[0] === TRIGGER_THIS_FLIP));
        assert.deepEqual(selectedFormCalls.map(({priority, types}) =>
            [priority, types]), [
            [PRIORITY_CONSTANT, [
                TRIGGER_THIS_FLIP,
                TRIGGER_SUPERHERO_FLIPS,
                TRIGGER_YOUR_SUPERHERO_FLIPS,
            ]],
            [PRIORITY_FORCED_RESPONSE, [
                TRIGGER_THIS_FLIP,
                TRIGGER_SUPERHERO_FLIPS,
                TRIGGER_YOUR_SUPERHERO_FLIPS,
            ]],
            [PRIORITY_RESPONSE, [
                TRIGGER_THIS_FLIP,
                TRIGGER_SUPERHERO_FLIPS,
                TRIGGER_YOUR_SUPERHERO_FLIPS,
            ]],
        ]);
    });

    test('defers flip triggers until the sibling simultaneous effect resolves', async () => {
        const calls = [];
        const match = {triggerCards: {}};
        const sides = [{}, {form: 'energy'}];
        const player = {
            hand: {async refresh() {}},
            isPlayer: true,
        };
        const identity = {
            endTriggers() {},
            async initTriggers() {
                calls.push('flip');
            },
            async refresh() {},
            owner: player,
            selectedSide: 0,
            sides,
            isForm: true,
        };
        const switchEffect = new SwitchFaceupCardEffect({
            activeCondition: {},
            deferTriggers: true,
            match,
        });
        switchEffect.selectedTarget = identity;
        switchEffect.activeValidTarget.getValidTarget = () => [];

        const originalRunEffect = FlipEffect.prototype.runEffect;
        const originalTrigger = FlipEffect.prototype.trigger;
        FlipEffect.prototype.runEffect = async function(params) {
            return this.execute(params);
        };
        FlipEffect.prototype.trigger = async function(priority, _types, params) {
            calls.push(`trigger:${priority}`);
            assert.equal(
                Object.hasOwn(params, 'deferredTriggerCallbacks'),
                false
            );
        };

        const effect = new SimultaneousEffect({
            effects: [
                {
                    async canRun() {
                        return true;
                    },
                    async runEffect(params) {
                        await switchEffect.execute(params);
                    },
                },
                {
                    async canRun() {
                        return true;
                    },
                    async runEffect() {
                        calls.push('sibling');
                    },
                },
            ],
            match,
            selectedTarget: player,
        });

        try {
            await effect.execute({match, player});
        } finally {
            FlipEffect.prototype.runEffect = originalRunEffect;
            FlipEffect.prototype.trigger = originalTrigger;
        }

        assert.deepEqual(calls, [
            'flip',
            'sibling',
            `trigger:${PRIORITY_CONSTANT}`,
            `trigger:${PRIORITY_FORCED_RESPONSE}`,
            `trigger:${PRIORITY_RESPONSE}`,
        ]);
    });
});
