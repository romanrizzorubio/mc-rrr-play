import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    DIALOG_LIST,
    DIALOG_USE_CARD,
    PRIORITY_FORCED_RESPONSE,
    TRIGGER_THIS_ATTACK,
} from 'mc-shared';
import {Engine} from '../../src/engine/engine.js';
import {Trigger} from '../../src/triggers/base/trigger.js';

function createTrigger(card, name, resolved, hideDialogIfSoleTrigger = false) {
    const ability = {
        effect: {
            isChoose: false,
            isChooseAbility: false,
        },
        hideDialog: false,
        hideDialogIfSoleTrigger,
        id: `${card.id}--${name}`,
        isEndLasting: false,
        isOptionAbility: false,
        name,
        getTitle() {
            return this.name;
        },
    };
    const trigger = new Trigger({
        ability,
        card,
        trigger: TRIGGER_THIS_ATTACK,
    });

    trigger.canTrigger = async () => true;
    trigger.runTrigger = async () => resolved.push(name);

    return trigger;
}

function createCard(id, player) {
    return {
        card: {
            toObj: () => ({id}),
        },
        controller: player,
        id,
        owner: player,
        toObj: () => ({id}),
    };
}

function createEngine() {
    const player = {
        hand: {cards: []},
        isPlayer: true,
    };
    const engine = new Engine();
    engine.match = {
        suppressedInformationalDialogIds: [],
        triggerCards: {},
    };

    return {engine, player};
}

describe('forced response ordering dialogs', () => {
    test('a sole flagged forced response resolves without an informational dialog', async () => {
        const {engine, player} = createEngine();
        const resolved = [];
        const dialogs = [];
        const card = createCard('spectrum', player);

        engine.openDialog = async dialog => {
            dialogs.push(dialog);
        };

        await engine.trigger(
            PRIORITY_FORCED_RESPONSE,
            [TRIGGER_THIS_ATTACK],
            {effect: {}, player},
            [createTrigger(card, 'Transformación de energía', resolved, true)]
        );

        assert.deepEqual(resolved, ['Transformación de energía']);
        assert.equal(dialogs.length, 0);
    });

    test('a flagged forced response remains selectable when ordering with another card', async () => {
        const {engine, player} = createEngine();
        const resolved = [];
        const dialogs = [];
        const spectrum = createCard('spectrum', player);
        const other = createCard('other-card', player);

        engine.openDialog = async dialog => {
            dialogs.push(dialog);

            return {
                selected: dialog.data.cards.find(({id}) => id === other.id),
            };
        };

        await engine.trigger(
            PRIORITY_FORCED_RESPONSE,
            [TRIGGER_THIS_ATTACK],
            {effect: {}, player},
            [
                createTrigger(
                    spectrum,
                    'Transformación de energía',
                    resolved,
                    true
                ),
                createTrigger(other, 'Otra respuesta', resolved),
            ]
        );

        assert.deepEqual(resolved, [
            'Otra respuesta',
            'Transformación de energía',
        ]);
        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].dialogType, DIALOG_USE_CARD);
        assert.deepEqual(
            dialogs[0].data.cards.map(({id}) => id),
            [spectrum.id, other.id]
        );
    });

    test('a flagged forced response appears in same-card ordering choices', async () => {
        const {engine, player} = createEngine();
        const resolved = [];
        const dialogs = [];
        const card = createCard('spectrum', player);

        engine.openDialog = async dialog => {
            dialogs.push(dialog);

            return {
                selected: dialog.data.options.find(({text}) =>
                    text === 'Otra respuesta'),
            };
        };

        await engine.trigger(
            PRIORITY_FORCED_RESPONSE,
            [TRIGGER_THIS_ATTACK],
            {effect: {}, player},
            [
                createTrigger(
                    card,
                    'Transformación de energía',
                    resolved,
                    true
                ),
                createTrigger(card, 'Otra respuesta', resolved),
            ]
        );

        assert.deepEqual(resolved, [
            'Otra respuesta',
            'Transformación de energía',
        ]);
        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].dialogType, DIALOG_LIST);
        assert.deepEqual(
            dialogs[0].data.options.map(({text}) => text),
            ['Transformación de energía', 'Otra respuesta']
        );
    });
});
