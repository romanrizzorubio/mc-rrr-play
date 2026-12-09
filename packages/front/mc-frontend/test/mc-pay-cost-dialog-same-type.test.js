import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    RESOURCE_ANY,
    RESOURCE_ENERGY,
    RESOURCE_MENTAL,
    RESOURCE_PAYMENT_MODE_PAYMENT,
    RESOURCE_WILD,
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
const {McPayCost} = await import(
    '../src/components/panels/mc-pay-cost/mc-pay-cost.js'
);

describe('same-type resource payment dialog', () => {
    const createDialog = ({
        allowPartial = false,
        minResources = 0,
        resources,
        selectedCount = resources.length,
        resourceSelectionMode = false,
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
            resourceSelectionMode,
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
    const createPaymentPanel = dialog => {
        const panel = Object.create(McPayCost.prototype);
        Object.assign(panel, {
            allowWildConversion: true,
            cost: String(dialog.data.cost),
            requirement: dialog.data.requirement,
            resourcePaymentMode: RESOURCE_PAYMENT_MODE_PAYMENT,
            resourceSelectionMode: dialog.allowsResourceSelection,
            resourceType: dialog.data.resourceType,
            sameType: dialog.data.sameType,
            sameTypeResourceType: dialog.getSameTypeResourceType(),
        });

        return panel;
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

    test('keeps every type available until a typed resource is selected', () => {
        const dialog = createDialog({
            resources: [
                RESOURCE_WILD,
                RESOURCE_ENERGY,
                RESOURCE_MENTAL,
                RESOURCE_ENERGY,
                RESOURCE_WILD,
            ],
            selectedCount: 0,
        });
        const [wild, energy] = dialog.data.cards.hand;

        dialog._handlePaySelect({
            detail: {card: wild, type: 'hand'},
        });

        assert.equal(dialog.getSameTypeResourceType(), undefined);
        assert.deepEqual(dialog.resourcesConverted, [RESOURCE_WILD]);
        const panel = createPaymentPanel(dialog);
        assert.deepEqual(
            panel.getPayableCards(
                dialog.data.cards.hand.filter(card => !card.selected),
                'hand',
            ).map(card => card.id),
            [
                'resource-card-1',
                'resource-card-2',
                'resource-card-3',
                'resource-card-4',
            ],
        );

        dialog._handlePaySelect({
            detail: {card: energy, type: 'hand'},
        });

        assert.equal(dialog.getSameTypeResourceType(), RESOURCE_ENERGY);
        assert.deepEqual(dialog.data.wilds, [RESOURCE_ENERGY]);
        assert.deepEqual(
            dialog.resourcesConverted,
            [RESOURCE_ENERGY, RESOURCE_ENERGY],
        );
        assert.equal(dialog.validate(), true);

        panel.sameTypeResourceType = dialog.getSameTypeResourceType();
        assert.deepEqual(
            panel.getPayableCards(
                dialog.data.cards.hand.filter(card => !card.selected),
                'hand',
            ).map(card => card.id),
            ['resource-card-3', 'resource-card-4'],
        );
        assert.deepEqual(
            panel.getPayableCards([
                {
                    abilities: [{
                        isResource: true,
                        resource: RESOURCE_ENERGY,
                    }],
                    id: 'energy-generator',
                },
                {
                    abilities: [{
                        isResource: true,
                        resource: RESOURCE_MENTAL,
                    }],
                    id: 'mental-generator',
                },
                {
                    abilities: [{
                        isResource: true,
                        resource: RESOURCE_WILD,
                    }],
                    id: 'wild-generator',
                },
            ], 'generators').map(card => card.id),
            ['energy-generator', 'wild-generator'],
        );

        dialog._handlePaySelect({
            detail: {card: energy, type: 'hand'},
        });

        assert.equal(dialog.getSameTypeResourceType(), undefined);
        assert.deepEqual(dialog.data.wilds, [RESOURCE_WILD]);
    });

    test('converts a later universal after selecting a typed resource', () => {
        const dialog = createDialog({
            resources: [RESOURCE_ENERGY, RESOURCE_WILD],
            selectedCount: 0,
        });
        const [energy, wild] = dialog.data.cards.hand;

        dialog._handlePaySelect({
            detail: {card: energy, type: 'hand'},
        });
        dialog._handlePaySelect({
            detail: {card: wild, type: 'hand'},
        });

        assert.deepEqual(dialog.data.wilds, [RESOURCE_ENERGY]);
        assert.deepEqual(
            dialog.resourcesConverted,
            [RESOURCE_ENERGY, RESOURCE_ENERGY],
        );
        assert.equal(dialog.validate(), true);
    });

    test('selects only matching units from a mixed card when resource selection is enabled', () => {
        const dialog = createDialog({
            resources: [RESOURCE_ENERGY],
            selectedCount: 0,
            resourceSelectionMode: true,
        });
        const energy = dialog.data.cards.hand[0];
        const mixedCard = {
            id: 'mixed-card',
            resources: [RESOURCE_ENERGY, RESOURCE_MENTAL],
            selected: false,
        };
        dialog.data.cards.hand.push(mixedCard);

        dialog._handlePaySelect({
            detail: {card: energy, type: 'hand'},
        });
        dialog._handlePaySelect({
            detail: {card: mixedCard, type: 'hand'},
        });

        assert.deepEqual(dialog.resourcesConverted, [
            RESOURCE_ENERGY,
            RESOURCE_ENERGY,
        ]);
        assert.deepEqual(
            dialog.getPaymentResourceUnits(dialog._response.paid, true, [])
                .map(({cardId, resourceIndex}) => [cardId, resourceIndex]),
            [
                [energy.id, 0],
                [mixedCard.id, 0],
            ],
        );
        assert.equal(dialog.validate(), true);
    });
});
