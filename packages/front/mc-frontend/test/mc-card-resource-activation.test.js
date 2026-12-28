import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

globalThis.HTMLElement = class {};
globalThis.window = {
    customElements: {
        define() {},
    },
    mcStaticRemote: {
        getAssetUrl(path) {
            return path;
        },
    },
};
globalThis.CustomEvent = class {
    constructor(type, options = {}) {
        this.type = type;
        Object.assign(this, options);
    }
};

const {CardComponent} = await import(
    '../src/components/cards/mc-card/mc-card.js'
);

describe('Card activation while dragging a resource generator', () => {
    const venom = {
        abilities: [
            {
                availableTargetIds: ['scheme-1'],
                disable: false,
                index: 0,
                isAttack: false,
                isBasic: true,
                isThwart: true,
            },
            {
                availableTargetIds: ['villain-1'],
                disable: false,
                index: 1,
                isAttack: true,
                isBasic: true,
                isThwart: false,
            },
            {
                isResource: true,
                resource: 'wild',
            },
        ],
        id: 'venom',
    };

    test('legal attack and thwart targets remain highlighted, not veiled', () => {
        const villain = Object.assign(
            Object.create(CardComponent.prototype),
            {
                card: {id: 'villain-1'},
                dragActivation: null,
                dragResourcePayment: {
                    card: venom,
                    source: 'generators',
                },
            }
        );
        const scheme = Object.assign(
            Object.create(CardComponent.prototype),
            {
                card: {id: 'scheme-1'},
                dragActivation: null,
                dragResourcePayment: {
                    card: venom,
                    source: 'generators',
                },
            }
        );

        assert.equal(villain.isActivationDropTarget, true);
        assert.equal(villain.activationDropOption.activationType, 'attack');
        assert.equal(villain.isResourcePaymentVeiled, false);
        assert.equal(scheme.isActivationDropTarget, true);
        assert.equal(scheme.activationDropOption.activationType, 'thwart');
        assert.equal(scheme.isResourcePaymentVeiled, false);
    });

    test('dropping on a legal activation target emits the activation', () => {
        const target = {id: 'villain-1'};
        const card = Object.assign(
            Object.create(CardComponent.prototype),
            {
                card: target,
                dragActivation: null,
                dragPlayCard: null,
                dragResourcePayment: {
                    card: venom,
                    source: 'generators',
                },
            }
        );
        let drop;
        card.dispatchEvent = event => {
            drop = event;
            return true;
        };

        card.handleDrop({
            preventDefault() {},
            stopPropagation() {},
        });

        assert.equal(drop.type, 'basic-activation');
        assert.equal(drop.detail.actor, venom);
        assert.equal(drop.detail.card, target);
        assert.equal(drop.detail.option.activationType, 'attack');
        assert.equal(drop.detail.option.targetId, 'villain-1');
    });

    test('non-activation targets stay veiled during resource payment drags', () => {
        const card = Object.assign(
            Object.create(CardComponent.prototype),
            {
                card: {id: 'villain-2'},
                dragActivation: null,
                dragResourcePayment: {
                    card: venom,
                    source: 'generators',
                },
            }
        );

        assert.equal(card.isActivationDropTarget, false);
        assert.equal(card.isResourcePaymentVeiled, true);
    });
});
