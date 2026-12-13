import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {FORM_TYPE_ENERGY} from 'mc-shared';
import {SwitchFaceupCardEffect} from '../../src/effects/switch-faceup-card-effect.js';

const createForm = (owner, selectedSide) => {
    const sides = [{}, {form: FORM_TYPE_ENERGY}];

    return {
        currentSide: sides[selectedSide],
        isForm: true,
        owner,
        selectedSide,
        sides,
    };
};

const createSwitchEffect = (target, activeTargets) => {
    const effect = new SwitchFaceupCardEffect({activeCondition: {}});
    effect.getValidTarget = () => [target];
    effect.activeValidTarget.getValidTarget = () => activeTargets;

    return effect;
};

describe('SwitchFaceupCardEffect', () => {
    test('is unavailable when the selected form cannot be flipped face up', async () => {
        const player = {
            isPlayer: true,
        };
        const target = createForm(player, 0);
        const activeTarget = createForm(player, 1);
        player.canFlip = async ({card}) => card !== target;
        const effect = createSwitchEffect(target, [activeTarget]);

        assert.equal(await effect.canRun({player}), false);
    });

    test('allows losing the active energy identity while energy changes are blocked', async () => {
        const player = {
            isPlayer: true,
        };
        const target = createForm(player, 0);
        const activeTarget = createForm(player, 1);
        const checkedCards = [];
        player.canFlip = async ({card}) => {
            checkedCards.push(card);

            return card !== activeTarget;
        };
        const effect = createSwitchEffect(target, [activeTarget]);

        assert.equal(await effect.canRun({player}), true);
        assert.deepEqual(checkedCards, [target]);
    });

    test('is available when every form involved in the switch can flip', async () => {
        const player = {
            isPlayer: true,
            async canFlip() {
                return true;
            },
        };
        const target = createForm(player, 0);
        const activeTarget = createForm(player, 1);
        const effect = createSwitchEffect(target, [activeTarget]);

        assert.equal(await effect.canRun({player}), true);
    });
});
