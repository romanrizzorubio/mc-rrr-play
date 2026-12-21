import {LitElement, html} from 'lit-element';

import styles from './mc-scenarios.css.js';
import '../../panels/mc-deck/mc-deck.js';
import '../../cards/mc-card-list/mc-card-list.js';
import '../../cards/characters/mc-villain-card/mc-villain-card.js';
import '../../cards/schemes/mc-main-scheme-card/mc-main-scheme-card.js';

export class McScenario extends LitElement {
    static get is() {
        return 'mc-scenario';
    }
    static get styles() {
        return styles;
    }
    static get properties() {
        return {
            scenario: {type: Object},
            player: {type: Object},
            removedCards: {type: Array},
            setAsideCards: {type: Array},
            victoryDisplay: {type: Array},
            deckSelectionTargetIds: {type: Array},
            dragActivation: {type: Object},
            dragPlayCard: {type: Object},
            dragResourcePayment: {type: Object},
        };
    }
    constructor() {
        super();

        this.scenario = null;
        this.player = null;
        this.removedCards = [];
        this.setAsideCards = [];
        this.victoryDisplay = [];
        this.deckSelectionTargetIds = [];
        this.dragActivation = null;
        this.dragPlayCard = null;
        this.dragResourcePayment = null;
    }
    handleCardSelect(e) {
        const {card} = e.detail;
        const ability = (card.abilities || []).find((candidate, index) =>
            (candidate.isAction || candidate.isBasic) &&
            !candidate.disable &&
            (candidate.index ?? index) >= 0
        );

        if (ability) {
            this.dispatchEvent(new CustomEvent('ability', {
                bubbles: true,
                composed: true,
                detail: {
                    card,
                    ability: ability.index ?? card.abilities.indexOf(ability),
                },
            }));
        }
    }
    handleCardMenuClick(e) {
        e.stopPropagation();

        const {card, ability, menuWasShown} = e.detail;
        this.dispatchEvent(new CustomEvent('ability', {
            bubbles: true,
            composed: true,
            detail: {
                card,
                ability,
                ...(menuWasShown ? {menuWasShown: true} : {}),
            },
        }));
    }
    handleViewCardZone(eventName) {
        this.dispatchEvent(new CustomEvent(eventName, {
            bubbles: true,
            composed: true,
        }));
    }
    handleViewAdditionalZone(zone) {
        this.dispatchEvent(new CustomEvent('view-additional-zone', {
            bubbles: true,
            composed: true,
            detail: {zoneId: zone.id},
        }));
    }
    isDeckSelectable(deck) {
        return Boolean(
            deck?.id &&
            this.deckSelectionTargetIds.includes(deck.id)
        );
    }
    renderVillain(zone = this.scenario?.gameZone) {
        const villain = zone?.villain ??
            (zone ? undefined : this.scenario?.villain);

        if (villain) {
            const {
                name,
                image,
                life,
                hitPoints,
                attack,
                thwart,
                defense,
                recovery,
                scheme,
                unprintedStats = [],
                stage,
                attached,
                faceDown,
                tuckedCards,
                statusCards,
                extraTraits = [],
                extraKeywords = [],
            } = villain;

            return html`
                <mc-villain-card
                    .card="${villain}"
                    .player="${this.player}"
                    .dragActivation="${this.dragActivation}"
                    .dragPlayCard="${this.dragPlayCard}"
                    .dragResourcePayment="${this.dragResourcePayment}"
                    name="${name}"
                    image="${image}"
                    life="${life}"
                    .hitPoints="${hitPoints}"
                    .stage="${stage}"
                    .attack="${attack}"
                    .thwart="${thwart}"
                    .defense="${defense}"
                    .recovery="${recovery}"
                    .scheme="${scheme}"
                    .unprintedStats="${unprintedStats}"
                    .statusCards="${statusCards}"
                    .attached="${attached}"
                    .faceDown="${faceDown}"
                    .tuckedCards="${tuckedCards}"
                    .extraTraits="${extraTraits}"
                    .extraKeywords="${extraKeywords}"
                ></mc-villain-card>
            `;
        }

        return '';
    }
    renderMainScheme(zone = this.scenario?.gameZone) {
        const scheme = zone?.mainScheme ??
            (zone ? undefined : this.scenario?.mainScheme);

        if (scheme) {
            const {
                name,
                image,
                threat,
                accelerationTokens,
                counters,
                value,
                stage,
                attached = [],
            } = scheme;

            return html`
                <mc-main-scheme-card
                    .card="${scheme}"
                    .attached="${attached}"
                    .player="${this.player}"
                    .dragActivation="${this.dragActivation}"
                    .dragPlayCard="${this.dragPlayCard}"
                    .dragResourcePayment="${this.dragResourcePayment}"
                    name="${name}"
                    image="${image}"
                    .acceleration="${accelerationTokens}"
                    .threat="${threat}"
                    .counters="${counters}"
                    .value="${value}"
                    .stage="${stage}"
                    show-threat
                ></mc-main-scheme-card>
            `;
        } else {
            return '';
        }
    }
    renderExtraDecks() {
        const extraDecks = Object.values(this.scenario.extraDecks || {});

        if (!extraDecks.length) {
            return '';
        }

        return html`
            <div class="extra-decks">
                ${extraDecks.map(deck => html`
                    <mc-deck
                        .cards="${deck.cards}"
                        .discard="${deck.discard || []}"
                        .knownCards="${deck.knownCards || []}"
                        .deckName="${deck.name}"
                        .deckNameSpansPiles="${true}"
                        .showDiscard="${deck.hasDiscard !== false}"
                        .targetId="${deck.id || ''}"
                        .targetSelectable="${this.isDeckSelectable(deck)}"
                        .dragActivation="${this.dragActivation}"
                        .dragPlayCard="${this.dragPlayCard}"
                        .dragResourcePayment="${this.dragResourcePayment}"
                        deck-name-position="top"
                    ></mc-deck>
                `)}
            </div>
        `;
    }
    renderSideSchemes(cards) {
        return html`
            <mc-card-list
                .cards="${cards}"
                .player="${this.player}"
                .dragActivation="${this.dragActivation}"
                .dragPlayCard="${this.dragPlayCard}"
                .dragResourcePayment="${this.dragResourcePayment}"
                basic-activation-type="thwart"
                show-basic-stats
                show-threat
                show-menu-abilities
                highlight-playable
                @card-list-select="${this.handleCardSelect.bind(this)}"
                @card-list-menu-click="${this.handleCardMenuClick.bind(this)}"
            ></mc-card-list>
        `;
    }
    renderSchemes(
        zone = this.scenario?.gameZone,
        includeGlobalAreas = true,
        excludedEnvironments = [],
        {includeSideSchemes = true} = {}
    ) {
        const cards = zone?.cards || [];
        const hasEnvironmentArea = McScenario.hasEnvironmentArea(
            zone,
            this.scenario?.extraDecks,
            includeGlobalAreas,
            excludedEnvironments
        ) || (includeGlobalAreas &&
            Object.keys(this.scenario?.additionalZones || {}).length > 0);

        return html`
            <div class="${hasEnvironmentArea ?
                'schemes has-environment-area' : 'schemes'}">
                <div class="scheme-cards">
                    <div class="main-scheme-decks">
                        ${this.renderMainScheme(zone)}
                    </div>
                    ${includeSideSchemes ?
                        this.renderSideSchemes(
                            cards.filter(card => card.isSideScheme)
                        ) :
                        ''}
                </div>
                ${this.renderEnvironments(
                    zone,
                    includeGlobalAreas,
                    excludedEnvironments
                )}
            </div>
        `;
    }
    renderEnvironmentCards(environments) {
        return html`
            <div class="environments">
                <mc-card-list
                    .cards="${environments}"
                    .dragActivation="${this.dragActivation}"
                    .dragPlayCard="${this.dragPlayCard}"
                    show-basic-stats
                    show-damage
                    show-generic
                    show-menu-abilities
                    highlight-playable
                    @card-list-select="${this.handleCardSelect.bind(this)}"
                    @card-list-menu-click="${this.handleCardMenuClick.bind(this)}"
                ></mc-card-list>
            </div>
        `;
    }
    renderEnvironments(
        zone = this.scenario?.gameZone,
        includeGlobalAreas = true,
        excludedEnvironments = []
    ) {
        const cards = zone?.cards || [];
        const environments = cards.filter(card =>
            card.isEnvironment && !excludedEnvironments.includes(card)
        );
        const extraDecks = includeGlobalAreas ?
            Object.values(this.scenario?.extraDecks || {}) :
            [];
        const additionalZones = includeGlobalAreas ?
            Object.values(this.scenario?.additionalZones || {}) :
            [];

        if (!environments.length && !extraDecks.length &&
            !additionalZones.length) {
            return '';
        }

        return html`
            <div class="environment-area">
                ${this.renderEnvironmentCards(environments)}
                ${extraDecks.length ? this.renderExtraDecks() : ''}
                ${additionalZones.length ? this.renderAdditionalZones() : ''}
            </div>
        `;
    }
    renderScenarioZoneCards(
        zone,
        includeGlobalAreas = true,
        {
            centerCard,
            useCenterCardLayout = false,
            schemeFirst = false,
            sideSchemesUnderCenterCard = false,
        } = {}
    ) {
        if (this.scenario?.sharedScenarioTracks && useCenterCardLayout) {
            const excludedEnvironments = centerCard &&
                zone?.cards?.includes(centerCard) ?
                [centerCard] :
                [];
            const schemes = this.renderSchemes(
                zone,
                includeGlobalAreas,
                excludedEnvironments,
                {includeSideSchemes: !sideSchemesUnderCenterCard}
            );
            const villain = this.renderVillain(zone);

            return html`
                <div class="scenario-zone-cards shared-scenario-track">
                    ${schemeFirst ? schemes : villain}
                    ${schemeFirst ? villain : schemes}
                </div>
            `;
        }

        return html`
            <div class="scenario-zone-cards">
                ${this.renderSchemes(zone, includeGlobalAreas)}
                ${this.renderVillain(zone)}
            </div>
        `;
    }
    static hasEnvironmentArea(
        zone,
        extraDecks = {},
        includeExtraDecks = true,
        excludedEnvironments = []
    ) {
        return Boolean(
            zone?.cards?.some(card =>
                card.isEnvironment && !excludedEnvironments.includes(card)
            ) ||
            (includeExtraDecks && Object.keys(extraDecks).length)
        );
    }
    renderZones(zones) {
        const generalZone = zones.find(zone =>
            zone.id === this.scenario?.gameZone?.id
        ) ?? zones[0];
        const centerCardName =
            this.scenario?.sharedScenarioTracksCenterCardName;
        const useCenterCardLayout = Boolean(
            this.scenario?.sharedScenarioTracks &&
            centerCardName &&
            zones.length === 2
        );
        const centerCard = useCenterCardLayout ?
            zones.flatMap(zone => zone.cards || []).find(card =>
                card.isEnvironment && card.name === centerCardName
            ) :
            undefined;
        const sideSchemesUnderCenterCard = Boolean(
            useCenterCardLayout &&
            centerCard &&
            this.scenario?.sharedScenarioTracksSideSchemesUnderCenterCard
        );
        const centerSideSchemes = sideSchemesUnderCenterCard ?
            zones.flatMap(zone => zone.cards || [])
                .filter(card => card.isSideScheme) :
            [];

        return html`
            <div class="${useCenterCardLayout ?
                'scenario-zones has-center-card' : 'scenario-zones'}">
                ${zones.map((zone, index) => html`
                    <section class="scenario-play-area">
                        ${zones.length > 1 ? html`
                            <header class="zone-players">
                                ${this.scenario?.sharedScenarioTracks ?
                                    [
                                        zone.villain?.name,
                                        zone.mainScheme?.name,
                                    ].filter(Boolean).join(' - ') :
                                    zone.id === this.scenario?.gameZone?.id ?
                                        'General' :
                                        (zone.players || []).join(', ')}
                            </header>
                        ` : ''}
                        ${this.renderScenarioZoneCards(
                            zone,
                            zone === generalZone,
                            {
                                centerCard,
                                useCenterCardLayout,
                                schemeFirst: useCenterCardLayout && index === 1,
                                sideSchemesUnderCenterCard,
                            }
                        )}
                    </section>
                    ${useCenterCardLayout && index === 0 && centerCard ?
                        html`
                            <div class="shared-track-center-column">
                                <div class="shared-track-center-card">
                                    ${this.renderEnvironmentCards([centerCard])}
                                </div>
                                ${centerSideSchemes.length ? html`
                                    <div class="shared-track-center-side-schemes">
                                        ${this.renderSideSchemes(
                                            centerSideSchemes
                                        )}
                                    </div>
                                ` : ''}
                            </div>
                        ` :
                        ''}
                `)}
            </div>
        `;
    }
    getVisibleZones(zones) {
        if (this.scenario?.sharedScenarioTracks) {
            return zones;
        }

        const generalZone = zones.find(zone =>
            zone.id === this.scenario?.gameZone?.id) ?? zones[0];
        const playerZone = zones.find(zone =>
            zone.id === this.player?.scenarioZoneId) ??
            zones.find(zone => zone.players?.includes(this.player?.name));
        const visibleZones = new Set([generalZone, playerZone].filter(Boolean));

        return zones.filter(zone => visibleZones.has(zone));
    }
    renderDeck() {
        const {deck} = this.scenario;

        return html`
            <mc-deck
                .cards="${deck.cards}"
                .discard="${deck.discard || []}"
                .knownCards="${deck.knownCards || []}"
                .topCardIsPlayerCard="${deck.topCardIsPlayerCard}"
                .targetId="${deck.id || ''}"
                .targetSelectable="${this.isDeckSelectable(deck)}"
                .dragActivation="${this.dragActivation}"
                .dragPlayCard="${this.dragPlayCard}"
                discard-label="Descarte del mazo de encuentros"
            ></mc-deck>
        `;
    }
    renderVictoryDisplay() {
        return this.renderCardZoneToggle(
            this.victoryDisplay,
            'Zona de victoria',
            'view-victory-display',
        );
    }
    renderRemovedCards() {
        return this.renderCardZoneToggle(
            this.removedCards,
            'Retiradas',
            'view-removed-cards',
        );
    }
    renderSetAsideCards() {
        return this.renderCardZoneToggle(
            this.setAsideCards,
            'Apartadas',
            'view-set-aside-cards',
        );
    }
    renderCardZoneToggle(cards, zoneName, eventName) {
        const cardCount = cards?.length || 0;
        if (!cardCount) {
            return '';
        }
        const label = `${zoneName} (${cardCount})`;

        return html`
            <button
                type="button"
                class="card-zone-toggle"
                aria-label="${label}"
                @click="${() => this.handleViewCardZone(eventName)}"
            >${label}</button>
        `;
    }
    renderEncounterArea() {
        return html`
            <div class="scenario-encounter-area">
                ${this.renderDeck()}
                <div class="card-zone-toggles">
                    ${this.renderVictoryDisplay()}
                    ${this.renderRemovedCards()}
                    ${this.renderSetAsideCards()}
                </div>
            </div>
        `;
    }
    renderAdditionalZones() {
        const zones = Object.values(this.scenario?.additionalZones || {});
        if (!zones.length) {
            return '';
        }

        return html`
            <div class="additional-zones">
                ${zones.map(zone => {
                    const cards = zone.cards || [];

                    return html`
                        <section class="additional-zone">
                            <span class="additional-zone-title">${zone.name}</span>
                            <button
                                type="button"
                                class="additional-zone-viewer"
                                aria-haspopup="dialog"
                                aria-label="Ver ${cards.length} cartas de ${zone.name}"
                                @click="${() => this.handleViewAdditionalZone(zone)}"
                            >
                                <mc-deck
                                    .cards="${cards}"
                                    .topCard="${cards[0]}"
                                    .topCardFaceUp="${true}"
                                    .deckName="${zone.name}"
                                    .showDeckName="${false}"
                                    .showDiscard="${false}"
                                    size="s"
                                ></mc-deck>
                            </button>
                        </section>
                    `;
                })}
            </div>
        `;
    }
    render() {
        const {scenario} = this;
        const zones = scenario?.zones?.length ?
            scenario.zones :
            [{
                ...scenario?.gameZone,
                villain: scenario?.villain,
                mainScheme: scenario?.mainScheme,
            }];
        const visibleZones = this.getVisibleZones(zones);
        const zone = visibleZones[0];

        return scenario ? html`
            ${visibleZones.length > 1 ? this.renderEncounterArea() : ''}
            ${visibleZones.length > 1 ? this.renderZones(visibleZones) : html`
                <div class="scenario-board">
                    ${this.renderEncounterArea()}
                    ${this.renderSchemes(zone)}
                    ${this.renderVillain(zone)}
                </div>
            `}
        ` : '';
    }
}

window.customElements.define(McScenario.is, McScenario);
