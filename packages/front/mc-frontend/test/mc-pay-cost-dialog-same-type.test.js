import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    RESOURCE_ANY,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PAYMENT_MODE_PAYMENT,
} from 'mc-shared';

globalThis.HTMLElement = class {};
globalThis.window = {
    customElements: {
        define() {},
    },
};

const {McPayCostDialog} = await import(
    '../src/components/dialog/mc-pay-cost-dialog/mc-pay-cost-dialog.js'
);

describe('same-type resource payment dialog', () => {
    const createDialog = ({
        allowPartial = false,
        minResources = 0,
        resources,
        selectedCount = resources.length,
    }) => {
        const cards = resources.map((resource, index) => ({
            id: `resource-card-${index}`,
            resources: [resource],
            selected: index < selectedCount,
        }));
        const dialog = Object.create(McPayCostDialog.prototype);
        dialog.data = {
            allowPartial,
            minResources,
            cards: {
                generators: [],
                hand: cards,
            },
            cost: 2,
            requirement: [RESOURCE_ANY, RESOURCE_ANY],
            resourcePaymentMode: RESOURCE_PAYMENT_MODE_PAYMENT,
            resourceSelectionMode: false,
            sameType: true,
            wilds: [],
        };
        dialog._response = {
            paid: {
                generators: [],
                hand: cards.filter(card => card.selected),
            },
        };
        dialog._selectedResourceKeys = undefined;

        return dialog;
    };

    test('rejects mixed resource types and explains the constraint', () => {
        const dialog = createDialog({
            resources: [RESOURCE_ENERGY, RESOURCE_MENTAL],
        });

        assert.equal(dialog.validate(), false);
        assert.equal(
            dialog.getValidationError(),
            'Selecciona recursos del mismo tipo.',
        );
    });

    test('accepts two icons of the same type', () => {
        const dialog = createDialog({
            resources: [RESOURCE_MENTAL, RESOURCE_MENTAL],
        });

        assert.equal(dialog.validate(), true);
    });

    test('also enforces the constraint for partial payments', () => {
        const dialog = createDialog({
            allowPartial: true,
            resources: [RESOURCE_ENERGY, RESOURCE_MENTAL],
        });

        assert.equal(dialog.validate(), false);
    });

    test('allows selecting one of two available resources when the minimum is one', () => {
        const dialog = createDialog({
            allowPartial: true,
            minResources: 1,
            resources: [RESOURCE_ENERGY, RESOURCE_MENTAL],
            selectedCount: 1,
        });

        assert.equal(dialog.validate(), true);
    });

    test('does not accept a zero-resource partial payment when the minimum is one', () => {
        const dialog = createDialog({
            allowPartial: true,
            minResources: 1,
            resources: [RESOURCE_ENERGY, RESOURCE_MENTAL],
            selectedCount: 0,
        });

        assert.equal(dialog.validate(), false);
        assert.equal(
            dialog.getValidationError(),
            'Selecciona al menos 1 recurso.',
        );
    });
});
