import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    DIALOG_SELECT_TARGET,
    DECK_POSITION_TOP,
    PRIORITY_CONSTANT,
    TRIGGER_YOUR_PLAYER_GET_MAX_ALLIES,
    TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
} from 'mc-shared';
import {AddToAdditionalZoneEffect} from '../../src/effects/add-to-additional-zone-effect.js';
import {BlankTextEffect} from '../../src/effects/blank-text-effect.js';
import {DiscardFromGameEffect} from '../../src/effects/discard-from-game-effect.js';
import {MoveToHandEffect} from '../../src/effects/move-to-hand-effect.js';
import {MoveToDeckEffect} from '../../src/effects/move-to-deck-effect.js';
import {TuckUnderEffect} from '../../src/effects/tuck-under-effect.js';
import {GameCard} from '../../src/model/cards/game-card.js';

function createPlayerLimitFixture(
    limitType,
    {
        modifierCount = 1,
        restrictedCount = 3,
    } = {}
) {
    const dialogs = [];
    const player = {
        id: 'player-1',
        isPlayer: true,
        gameZone: {
            cards: [],
            remove(card) {
                card.endTriggers?.();
                const index = this.cards.indexOf(card);
                if (index >= 0) {
                    this.cards.splice(index, 1);
                }
                if (Object.hasOwn(card, 'isInPlay')) {
                    card.isInPlay = false;
                }
                if (Object.hasOwn(card, 'controller')) {
                    card.controller = undefined;
                }
                delete match.triggerCards[card.id];
            },
            discard(card) {
                this.remove(card);
            },
            async refresh() {},
        },
    };
    const match = {
        scenario: {zones: []},
        triggerCards: {},
        async openDialog(dialog) {
            dialogs.push(dialog);

            return {
                selected: dialog.data.cards.at(-1),
            };
        },
        removeCard(card) {
            delete this.triggerCards[card.id];
        },
    };
    player.gameZone.match = match;
    match.players = [player];
    Object.defineProperty(player, 'allies', {
        get: () => player.gameZone.cards.filter(card => card.isAlly),
    });

    const createCard = ({
        id,
        isAlly = false,
        restricted = false,
    }) => {
        const card = {
            abilities: [],
            blankTextModifiers: [],
            controller: player,
            id,
            isAlly,
            isInPlay: true,
            isPlayerCard: true,
            name: id,
            restricted,
            get printedTextBlank() {
                return this._printedTextBlank ||
                    this.blankTextModifiers.some(modifier =>
                        modifier.blank && modifier.source?.isInPlay);
            },
            set printedTextBlank(blank) {
                this._printedTextBlank = Boolean(blank);
            },
            addBlankTextModifier(source, ability, blank, modifierCondition) {
                this.blankTextModifiers.push({
                    source,
                    ability,
                    blank,
                    modifierCondition,
                });
            },
            async discard() {
                this.isInPlay = false;
                this.controller = undefined;
                const index = player.gameZone.cards.indexOf(this);
                if (index >= 0) {
                    player.gameZone.cards.splice(index, 1);
                }
                delete match.triggerCards[this.id];
            },
            async refresh() {},
            toObj() {
                return {id: this.id, name: this.name};
            },
        };
        player.gameZone.cards.push(card);

        return card;
    };

    const modifiers = Array.from({length: modifierCount}, (_, index) =>
        createCard({
            id: index === 0 ?
                'limit-modifier' :
                `limit-modifier-${index}`,
        }));
    const modifier = modifiers[0];
    const triggerType = limitType === 'allies' ?
        TRIGGER_YOUR_PLAYER_GET_MAX_ALLIES :
        TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED;
    const modifierProperty = limitType === 'allies' ?
        'modifyMaxAllies' :
        'modifyMaxRestricted';
    for (const limitModifier of modifiers) {
        const trigger = {
            ability: {hideDialog: true},
            async canTrigger() {
                return limitModifier.isInPlay &&
                    !limitModifier.printedTextBlank;
            },
            async runTrigger(params) {
                if (limitModifier.isInPlay &&
                    !limitModifier.printedTextBlank) {
                    params.effect[modifierProperty]++;
                }
            },
        };
        limitModifier.triggers = {
            [triggerType]: {
                [PRIORITY_CONSTANT]: [trigger],
            },
        };
        match.triggerCards[limitModifier.id] = limitModifier;
    }

    if (limitType === 'allies') {
        for (let index = 0; index < 4; index++) {
            createCard({id: `ally-${index}`, isAlly: true});
        }
    } else {
        for (let index = 0; index < restrictedCount; index++) {
            createCard({id: `restricted-${index}`, restricted: true});
        }
    }

    return {
        createCard,
        dialogs,
        match,
        modifier,
        player,
    };
}

function replaceWithGameCardModifier({match, modifier, player}) {
    const source = new GameCard({
        card: {
            id: modifier.id,
            isPlayerCard: true,
            match,
            name: modifier.name,
        },
        owner: player,
    });
    source.controller = player;
    source.refresh = async () => {};
    source.triggers = {
        [TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED]: {
            [PRIORITY_CONSTANT]: [{
                ability: {hideDialog: true},
                async canTrigger() {
                    return source.isInPlay;
                },
                async runTrigger(params) {
                    if (source.isInPlay) {
                        params.effect.modifyMaxRestricted++;
                    }
                },
            }],
        },
    };

    const modifierIndex = player.gameZone.cards.indexOf(modifier);
    player.gameZone.cards.splice(modifierIndex, 1, source);
    delete match.triggerCards[modifier.id];
    match.triggerCards[source.id] = source;

    return source;
}

describe('player card-limit reconciliation', () => {
    test('asks which restricted card to discard when its limit source leaves play', async () => {
        const {dialogs, match, modifier, player} =
            createPlayerLimitFixture('restricted');

        await new DiscardFromGameEffect({
            selectedTarget: modifier,
            match,
        }).runEffect({match, player});

        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].dialogType, DIALOG_SELECT_TARGET);
        assert.deepEqual(
            dialogs[0].data.cards.map(card => card.id),
            ['restricted-0', 'restricted-1', 'restricted-2']
        );
        assert.equal(
            player.gameZone.cards.filter(card => card.restricted).length,
            2
        );
        assert.deepEqual(
            player.gameZone.cards.filter(card => card.restricted)
                .map(card => card.id),
            ['restricted-0', 'restricted-1']
        );
    });

    test('asks which ally to discard when its limit source leaves play', async () => {
        const {dialogs, match, modifier, player} =
            createPlayerLimitFixture('allies');

        await new DiscardFromGameEffect({
            selectedTarget: modifier,
            match,
        }).runEffect({match, player});

        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].dialogType, DIALOG_SELECT_TARGET);
        assert.deepEqual(
            dialogs[0].data.cards.map(card => card.id),
            ['ally-0', 'ally-1', 'ally-2', 'ally-3']
        );
        assert.equal(player.allies.length, 3);
        assert.deepEqual(player.allies.map(card => card.id), [
            'ally-0',
            'ally-1',
            'ally-2',
        ]);
    });

    test('rechecks limits when a modifier moves to a player deck', async () => {
        const {dialogs, match, modifier, player} =
            createPlayerLimitFixture('restricted');
        const deck = {
            cards: [],
            addToDeck(cards) {
                this.cards.push(...cards);
            },
            searchDiscard() {},
        };

        await new MoveToDeckEffect({
            cards: [modifier],
            match,
            position: DECK_POSITION_TOP,
            selectedTarget: deck,
        }).runEffect({match, player});

        assert.deepEqual(deck.cards, [modifier]);
        assert.equal(dialogs.length, 1);
        assert.deepEqual(
            player.gameZone.cards.filter(card => card.restricted)
                .map(card => card.id),
            ['restricted-0', 'restricted-1']
        );
    });

    test('rechecks limits when a modifier moves to an additional zone', async () => {
        const {dialogs, match, modifier, player} =
            createPlayerLimitFixture('restricted', {
                modifierCount: 2,
                restrictedCount: 4,
            });

        await new AddToAdditionalZoneEffect({
            inPlayOnly: true,
            match,
            selectedTarget: modifier,
            zoneId: 'collection',
        }).runEffect({match, player});

        assert.equal(modifier.isInPlay, false);
        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].dialogType, DIALOG_SELECT_TARGET);
        assert.deepEqual(
            dialogs[0].data.cards.map(card => card.id),
            ['restricted-0', 'restricted-1', 'restricted-2', 'restricted-3']
        );
        assert.deepEqual(
            player.gameZone.cards.filter(card => card.restricted)
                .map(card => card.id),
            ['restricted-0', 'restricted-1', 'restricted-2']
        );
    });

    test('rechecks limits when a modifier moves to a player hand', async () => {
        const {dialogs, match, modifier, player} =
            createPlayerLimitFixture('restricted');
        const source = replaceWithGameCardModifier({
            match,
            modifier,
            player,
        });
        player.hand = {
            cards: [],
            addCard(card) {
                this.cards.push(card);
            },
            async refresh() {},
        };

        await new MoveToHandEffect({
            match,
            selectedTarget: source,
        }).runEffect({match, player});

        assert.deepEqual(player.hand.cards, [source]);
        assert.equal(player.gameZone.cards.includes(source), false);
        assert.equal(dialogs.length, 1);
        assert.equal(
            player.gameZone.cards.filter(card => card.restricted).length,
            2
        );
    });

    test('rechecks limits when a modifier moves to the victory display', async () => {
        const {dialogs, match, modifier, player} =
            createPlayerLimitFixture('restricted');
        const source = replaceWithGameCardModifier({
            match,
            modifier,
            player,
        });
        match.victoryDisplay = [];
        match.addToVictoryDisplay = card => {
            match.victoryDisplay.push(card);
        };

        await source.moveToVictoryDisplay({player, refresh: false});

        assert.deepEqual(match.victoryDisplay, [source]);
        assert.equal(player.gameZone.cards.includes(source), false);
        assert.equal(dialogs.length, 1);
        assert.equal(
            player.gameZone.cards.filter(card => card.restricted).length,
            2
        );
    });

    test('rechecks limits when a modifier is tucked under another card', async () => {
        const {dialogs, match, modifier, player} =
            createPlayerLimitFixture('restricted');
        const source = replaceWithGameCardModifier({
            match,
            modifier,
            player,
        });
        const host = {
            tuckedCards: [],
            async refresh() {},
        };

        await new TuckUnderEffect({
            cards: [source],
            match,
            selectedTarget: host,
        }).runEffect({match, player});

        assert.deepEqual(host.tuckedCards, [source]);
        assert.equal(player.gameZone.cards.includes(source), false);
        assert.equal(dialogs.length, 1);
        assert.equal(
            player.gameZone.cards.filter(card => card.restricted).length,
            2
        );
    });

    test('asks which restricted card to discard when its limit source is blanked', async () => {
        const {createCard, dialogs, match, modifier, player} =
            createPlayerLimitFixture('restricted');
        const blankingSource = createCard({id: 'blanking-source'});

        await new BlankTextEffect({
            ability: {card: blankingSource},
            match,
            selectedTarget: modifier,
        }).runEffect({match, player});

        assert.equal(modifier.printedTextBlank, true);
        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].dialogType, DIALOG_SELECT_TARGET);
        assert.equal(
            player.gameZone.cards.filter(card => card.restricted).length,
            2
        );
    });

    test('asks which ally to discard when its limit source is blanked', async () => {
        const {createCard, dialogs, match, modifier, player} =
            createPlayerLimitFixture('allies');
        const blankingSource = createCard({id: 'blanking-source'});

        await new BlankTextEffect({
            ability: {card: blankingSource},
            match,
            selectedTarget: modifier,
        }).runEffect({match, player});

        assert.equal(modifier.printedTextBlank, true);
        assert.equal(dialogs.length, 1);
        assert.equal(dialogs[0].dialogType, DIALOG_SELECT_TARGET);
        assert.equal(player.allies.length, 3);
    });
});
