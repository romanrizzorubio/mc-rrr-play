import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {BACK_CARD_PLAYER} from '../src/misc/cards.js';
import playerStyles from '../src/components/match/mc-player/mc-player.css.js';
import cardListStyles from '../src/components/cards/mc-card-list/mc-card-list.css.js';
import styles from '../src/components/panels/mc-game-zone/mc-game-zone.css.js';
import {getUpgradesForDisplay} from '../src/utils/game-zone.js';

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

const {McGameZone} = await import(
    '../src/components/panels/mc-game-zone/mc-game-zone.js'
);

describe('game zone', () => {
    test('includes superhero-attached upgrades with other player upgrades', () => {
        const regularUpgrade = {
            id: 'regular-upgrade',
            isUpgrade: true,
            isAttached: false,
        };
        const superheroUpgrade = {
            id: 'superhero-upgrade',
            isUpgrade: true,
            isAttached: true,
        };
        const attachedSupport = {
            id: 'attached-support',
            isUpgrade: false,
            isAttached: true,
        };

        assert.deepEqual(
            getUpgradesForDisplay(
                [regularUpgrade, superheroUpgrade],
                [superheroUpgrade, attachedSupport]
            ),
            [regularUpgrade, superheroUpgrade]
        );
    });

    test('keeps a minimum-size drop area for playing cards', () => {
        assert.match(
            styles.cssText,
            /\.play-card-drop-zone\s*\{[^}]*width:\s*100%;[^}]*min-width:\s*300px;[^}]*min-height:\s*200px;/s
        );
        assert.match(
            playerStyles.cssText,
            /mc-game-zone\.panel\s*\{[^}]*flex:\s*1 1 300px;[^}]*min-width:\s*300px;/s
        );
    });

    test('aligns player cards toward their superhero instead of centering them', () => {
        assert.match(
            styles.cssText,
            /\.play-card-drop-zone mc-card-list\s*\{[^}]*justify-content:\s*flex-start;/s
        );
    });

    test('renders upgrades and supports in one wrapping row', () => {
        const upgrade = {id: 'upgrade', isUpgrade: true};
        const support = {id: 'support', isSupport: true};
        const zone = Object.assign(
            Object.create(McGameZone.prototype),
            {
                cards: [support, upgrade],
                attachedUpgrades: [],
                minions: [],
                encounters: 1,
                player: {},
                dragActivation: null,
                dragPlayCard: null,
                dragResourcePayment: null,
            }
        );
        const [
            encounters,
            minions,
            allies,
            upgradesAndSupports,
        ] = zone.render().values.slice(3);

        assert.match(encounters.strings.join(''), /<mc-card-image/u);
        assert.match(minions.strings.join(''), /class="minions-row"/u);
        assert.equal(allies.values[0], 'allies');
        assert.equal(upgradesAndSupports.values[0], 'upgrades-supports');
        assert.deepEqual(upgradesAndSupports.values[1], [upgrade, support]);
        assert.match(cardListStyles.cssText, /flex-wrap:\s*wrap;/u);
    });

    test('renders player permanents before other upgrades and supports', () => {
        const facedownPermanent = {
            id: 'permanent-facedown',
            image: BACK_CARD_PLAYER,
            isUpgrade: true,
            permanent: true,
        };
        const faceupPermanent = {
            id: 'permanent-faceup',
            isUpgrade: true,
            permanent: true,
        };
        const permanentSupport = {
            id: 'permanent-support',
            isSupport: true,
            permanent: true,
        };
        const upgrade = {id: 'upgrade', isUpgrade: true};
        const support = {id: 'support', isSupport: true};
        const zone = Object.assign(
            Object.create(McGameZone.prototype),
            {
                cards: [
                    support,
                    permanentSupport,
                    upgrade,
                    facedownPermanent,
                    faceupPermanent,
                ],
                attachedUpgrades: [],
                player: {},
                dragActivation: null,
                dragPlayCard: null,
                dragResourcePayment: null,
            }
        );

        const displayedCards = zone.renderUpgradesAndSupports().values[1];

        assert.deepEqual(displayedCards, [
            facedownPermanent,
            faceupPermanent,
            permanentSupport,
            upgrade,
            support,
        ]);
    });

    test('renders player environments to the right of obligations in their shared row', () => {
        const obligation = {id: 'obligation', isObligation: true};
        const environment = {id: 'spell-environment', isEnvironment: true};
        const minion = {id: 'minion', isMinion: true};
        const zone = Object.assign(
            Object.create(McGameZone.prototype),
            {
                cards: [obligation, environment],
                minions: [minion],
                player: {},
                dragActivation: null,
                dragPlayCard: null,
                dragResourcePayment: null,
            }
        );
        const row = zone.renderMinionsRow();
        const obligationList = row.values[0];
        const environmentList = row.values[1];
        const minionList = row.values[2];
        const renderedObligations = obligationList.values.find(Array.isArray);
        const renderedEnvironments = environmentList.values.find(Array.isArray);

        assert.match(row.strings[0], /class="minions-row"/);
        assert.deepEqual(renderedObligations, [obligation]);
        assert.equal(environmentList.values[0], 'environments');
        assert.deepEqual(renderedEnvironments, [environment]);
        assert.match(environmentList.strings.join(''), /show-menu-abilities/);
        assert.ok(minionList.values.includes(zone.minions));
        assert.match(
            styles.cssText,
            /\.minions-row\s*\{[^}]*display:\s*flex;/s
        );
    });

    test('includes the local player id when dropping an assigned card on their zone', () => {
        const card = {id: 'shared-upgrade'};
        const zone = Object.assign(
            Object.create(McGameZone.prototype),
            {
                player: {id: 'local-id'},
                dragPlayCard: {
                    card,
                    playableInGameZone: true,
                    playablePlayerIds: ['local-id'],
                },
            },
        );
        let dispatchedEvent;

        zone.dispatchEvent = event => {
            dispatchedEvent = event;
        };
        zone.handlePlayCardDrop({
            preventDefault() {},
            stopPropagation() {},
        });

        assert.equal(dispatchedEvent.type, 'play-card-drop');
        assert.deepEqual(dispatchedEvent.detail, {
            card,
            targetId: 'local-id',
        });

        zone.dragPlayCard.playablePlayerIds = ['other-id'];
        dispatchedEvent = undefined;
        zone.handlePlayCardDrop({
            preventDefault() {},
            stopPropagation() {},
        });
        assert.equal(dispatchedEvent, undefined);
    });

    test('only activates another player zone when the card can target that player', () => {
        const zone = Object.assign(
            Object.create(McGameZone.prototype),
            {
                player: {id: 'other-id'},
                cards: [],
                attachedUpgrades: [],
                minions: [],
                encounters: 0,
                dragPlayCard: {
                    card: {id: 'event-card'},
                    playerId: 'local-id',
                    playableInGameZone: true,
                    playablePlayerIds: [],
                },
            },
        );

        assert.equal(zone.canPlayDraggedCardOnPlayer(), false);
        assert.equal(zone.render().values[0], '');

        zone.player = {id: 'local-id'};
        assert.equal(zone.canPlayDraggedCardOnPlayer(), true);

        zone.player = {id: 'other-id'};
        zone.dragPlayCard.playablePlayerIds = ['other-id'];
        assert.equal(zone.canPlayDraggedCardOnPlayer(), true);
    });

    test('shows an assigned encounter count only when multiple cards are present', () => {
        const renderEncounters = encounters => Object.assign(
            Object.create(McGameZone.prototype),
            {
                encounters,
                dragActivation: null,
                dragPlayCard: null,
            }
        ).renderEncounters();

        const singleEncounter = renderEncounters(1);
        assert.ok(singleEncounter.strings.join('').includes('<mc-card-image'));
        assert.match(singleEncounter.strings.join(''), /size="s"/u);
        assert.match(styles.cssText, /\.panel\s*\{[^}]*align-items:\s*center;/su);
        assert.equal(
            singleEncounter.values.some(value =>
                value?.strings?.join('').includes('class="count"')
            ),
            false
        );
        assert.doesNotMatch(styles.cssText, /\.panel:first-child/u);

        const multipleEncounters = renderEncounters(2);
        const countLabel = multipleEncounters.values.find(value =>
            value?.strings?.join('').includes('class="count"')
        );
        assert.ok(countLabel);
        assert.equal(countLabel.values[0], 2);
    });
});
