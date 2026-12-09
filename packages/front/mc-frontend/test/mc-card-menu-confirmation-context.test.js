import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

globalThis.HTMLElement ??= class {};
globalThis.window ??= {};
globalThis.window.customElements ??= {define() {}};
globalThis.CustomEvent ??= class {
    constructor(type, options = {}) {
        this.type = type;
        Object.assign(this, options);
    }
};

const {CardComponent} = await import(
    '../src/components/cards/mc-card/mc-card.js'
);
const {HandComponent: McCardList} = await import(
    '../src/components/cards/mc-card-list/mc-card-list.js'
);

describe('card action menu confirmation context', () => {
    test('a direct single action does not claim that a menu was shown', () => {
        const events = [];
        const option = {id: 'ability-0'};
        const card = Object.assign(Object.create(CardComponent.prototype), {
            card: {id: 'card-1'},
            clickDisabled: false,
            menuOptions: [option],
            tuckedCards: [],
            dispatchEvent: event => events.push(event),
        });

        card.handleSingleClick();

        assert.equal(events[0].type, 'card-menu-click');
        assert.deepEqual(events[0].detail, {option: 'ability-0'});
    });

    test('selecting from the popup menu marks the ability as menu-confirmed', () => {
        const events = [];
        const options = [
            {id: 'ability-0'},
            {id: 'ability-1'},
        ];
        const card = Object.assign(Object.create(CardComponent.prototype), {
            card: {id: 'card-1'},
            clickDisabled: false,
            menuOptions: options,
            tuckedCards: [],
            dispatchEvent: event => events.push(event),
        });

        card.handleSingleClick();

        assert.equal(events[0].type, 'change-menu');
        assert.equal(typeof events[0].detail.callback, 'function');
        events[0].detail.callback({selected: options[1]});

        assert.equal(events[1].type, 'card-menu-click');
        assert.deepEqual(events[1].detail, {
            option: 'ability-1',
            menuWasShown: true,
        });
    });

    test('card lists preserve the popup-menu context when forwarding an ability', () => {
        const events = [];
        const list = Object.assign(Object.create(McCardList.prototype), {
            cards: [{id: 'card-1'}],
            dispatchEvent: event => events.push(event),
        });

        list.handleMenuClick(0)({
            detail: {
                option: 'ability-1',
                menuWasShown: true,
            },
            stopPropagation() {},
        });

        assert.equal(events[0].type, 'card-list-menu-click');
        assert.deepEqual(events[0].detail, {
            ability: 1,
            card: list.cards[0],
            cardIndex: 0,
            menuWasShown: true,
        });
    });
});
