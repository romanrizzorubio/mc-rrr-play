import {LitElement, html} from 'lit-element';

import '../mc-deck-selected-cards/mc-deck-selected-cards.js';
import '../mc-deck-card-pool/mc-deck-card-pool.js';
import styles from './mc-deck-editor.css.js';
import {
    getAspectName,
    getDeckComposition,
    getCardTypeName,
} from '../../utils/deck-presentation.js';
import {dispatchComponentEvent} from '../../utils/dispatch-component-event.js';
import {getSelectedDeckAspects, translateTrait} from 'mc-shared';

export class McDeckEditor extends LitElement {
    static get is() {
        return 'mc-deck-editor';
    }
    static get properties() {
        return {
            deck: {type: Object},
            catalog: {type: Object},
            deckSize: {type: Number},
            selectedCards: {type: Array},
            availableCards: {type: Array},
            search: {type: String},
            saving: {type: Boolean},
            cloning: {type: Boolean},
            readOnly: {type: Boolean},
            canClone: {type: Boolean},
        };
    }
    static get styles() {
        return [styles];
    }
    constructor() {
        super();

        this.deck = null;
        this.catalog = null;
        this.deckSize = 0;
        this.selectedCards = [];
        this.availableCards = [];
        this.search = '';
        this.saving = false;
        this.cloning = false;
        this.readOnly = false;
        this.canClone = false;
    }
    handleNameChange(event) {
        dispatchComponentEvent(this, 'deck-update', {
            changes: {name: event.target.value},
        });
    }
    handleAspectChange(event) {
        dispatchComponentEvent(this, 'deck-update', {
            changes: {aspect: event.target.value},
        });
    }
    handleAspectToggle(aspect, event) {
        const selectedAspects = new Set(getSelectedDeckAspects(this.deck));
        if (event.target.checked) {
            selectedAspects.add(aspect);
        } else {
            selectedAspects.delete(aspect);
        }
        dispatchComponentEvent(this, 'deck-update', {
            changes: {
                aspect: [...selectedAspects],
            },
        });
    }
    handleSave() {
        dispatchComponentEvent(this, 'save-deck');
    }
    handleClone() {
        dispatchComponentEvent(this, 'clone-deck');
    }
    handleLoginClick(event) {
        event.preventDefault();
        dispatchComponentEvent(this, 'navigate-route', {route: '/login'});
    }
    handleClose() {
        dispatchComponentEvent(this, 'close-deck');
    }
    renderValidation() {
        const {validation} = this.deck;
        if (!validation) {
            return '';
        }

        return html`
            <div class="validation ${validation.legal ? 'legal' : 'draft'}" role="status">
                ${validation.legal ? html`Mazo legal.` : html`
                    <strong>Este mazo se guardó como borrador:</strong>
                    <ul>${validation.errors.map(error => html`<li>${error}</li>`)}</ul>
                `}
            </div>
        `;
    }
    renderCloneAction() {
        if (!this.deck.id) {
            return '';
        }
        if (!this.canClone) {
            return html`
                <md-text-button
                    href="/login"
                    @click="${this.handleLoginClick.bind(this)}"
                >
                    Iniciar sesión para clonar
                </md-text-button>
            `;
        }

        return html`
            <md-filled-button
                type="button"
                ?disabled="${this.saving}"
                @click="${this.handleClone.bind(this)}"
            >
                ${this.cloning ? 'Clonando...' : 'Clonar'}
            </md-filled-button>
        `;
    }
    renderAspectSelector() {
        if (this.readOnly) {
            const aspects = getSelectedDeckAspects(this.deck)
                .map(getAspectName)
                .join(', ');

            return html`<p><strong>Aspecto:</strong> ${aspects || 'Sin seleccionar'}</p>`;
        }

        const aspectCount = this.catalog.hero.deckBuildingRules?.aspectCount ?? 1;
        if (aspectCount <= 1) {
            return html`
                <md-filled-select
                    label="Aspecto"
                    .value="${this.deck.aspect}"
                    @change="${this.handleAspectChange.bind(this)}"
                >
                    <md-select-option value="">
                        <div slot="headline">Selecciona un aspecto</div>
                    </md-select-option>
                    ${this.catalog.aspects.map(aspect => html`
                        <md-select-option value="${aspect.id}">
                            <div slot="headline">${getAspectName(aspect.id)}</div>
                        </md-select-option>
                    `)}
                </md-filled-select>
            `;
        }

        const selectedAspects = getSelectedDeckAspects(this.deck);

        return html`
            <fieldset class="aspect-selection">
                <legend>Aspectos (elige ${aspectCount})</legend>
                <div class="aspect-options">
                    ${this.catalog.aspects.map(aspect => html`
                        <label>
                            <input
                                type="checkbox"
                                .checked="${selectedAspects.includes(aspect.id)}"
                                ?disabled="${!selectedAspects.includes(aspect.id) &&
                                    selectedAspects.length >= aspectCount}"
                                @change="${event =>
                                    this.handleAspectToggle(aspect.id, event)}"
                            >
                            ${getAspectName(aspect.id)}
                        </label>
                    `)}
                </div>
            </fieldset>
            ${selectedAspects.length === aspectCount &&
                this.catalog.hero.deckBuildingRules?.equalAspectCardCounts ? html`
                <p class="aspect-rule">
                    Incluye la misma cantidad de cartas de cada aspecto seleccionado.
                </p>
            ` : ''}
        `;
    }
    renderOffAspectCardsRule() {
        const rule = this.catalog.hero.deckBuildingRules?.offAspectCards;
        if (this.readOnly || !Number.isInteger(rule?.maxCount)) {
            return '';
        }

        const types = rule.types?.length ?
            ` de tipo ${rule.types.map(getCardTypeName).join(' o ')}` :
            '';
        const traits = rule.traits?.length ?
            ` con alguno de estos rasgos: ${rule.traits.map(translateTrait).join(' o ')}` :
            '';

        return html`
            <p class="aspect-rule">
                Puedes incluir hasta ${rule.maxCount} cartas de otros aspectos${types}${traits}.
            </p>
        `;
    }
    renderMaxCopiesPerTitleRule() {
        const maxCopiesPerTitle =
            this.catalog.hero.deckBuildingRules?.maxCopiesPerTitle;
        if (this.readOnly || !Number.isInteger(maxCopiesPerTitle) ||
            maxCopiesPerTitle < 0) {
            return '';
        }

        const copyLabel = maxCopiesPerTitle === 1 ? 'copia' : 'copias';

        return html`
            <p class="aspect-rule">
                No puedes incluir más de ${maxCopiesPerTitle} ${copyLabel} de una misma carta en el mazo.
            </p>
        `;
    }
    render() {
        const composition = getDeckComposition(
            this.selectedCards,
            getSelectedDeckAspects(this.deck),
        );
        const cloneAction = this.renderCloneAction();
        const sectionActions = this.readOnly ? html`
            <md-text-button type="button" @click="${this.handleClose.bind(this)}">
                Volver a mazos
            </md-text-button>
            ${cloneAction}
        ` : html`
            <md-text-button type="button" @click="${this.handleClose.bind(this)}">
                Cerrar
            </md-text-button>
            ${cloneAction}
            <md-filled-button
                type="button"
                class="save-button"
                ?disabled="${this.saving}"
                @click="${this.handleSave.bind(this)}"
            >
                ${this.saving ? 'Guardando...' : 'Guardar'}
            </md-filled-button>
        `;

        return html`
            <section class="editor" aria-labelledby="editor-title">
                <div class="section-heading">
                    <h2 id="editor-title">${this.readOnly ?
                        'Ver mazo' :
                        this.deck.id ? 'Editar mazo' : 'Nuevo mazo'}</h2>
                    <div class="section-actions">${sectionActions}</div>
                </div>
                ${this.deck.id ? html`
                    <p class="deck-creator">
                        <strong>Creador:</strong> ${this.deck.creatorName || 'Desconocido'}
                    </p>
                ` : ''}
                <div class="field">
                    ${this.readOnly ? html`
                        <p><strong>Nombre:</strong> ${this.deck.name}</p>
                    ` : html`
                        <md-filled-text-field
                            label="Nombre del mazo"
                            maxlength="100"
                            .value="${this.deck.name}"
                            @input="${this.handleNameChange.bind(this)}"
                        ></md-filled-text-field>
                    `}
                </div>
                <div class="field">
                    ${this.renderAspectSelector()}
                    ${this.renderOffAspectCardsRule()}
                    ${this.renderMaxCopiesPerTitleRule()}
                </div>
                <p class="deck-size">
                    Tamaño: <strong>${this.deckSize}</strong> / 40–50 cartas.
                    Incluye las ${this.catalog.hero.baseCardCount} cartas fijas del héroe;
                    estas no se guardan en el mazo editable.
                </p>
                ${this.readOnly ? '' : html`
                    <p class="draft-help">
                        Puedes guardar borradores; solo los mazos legales aparecen al crear partidas.
                    </p>
                `}
                ${this.renderValidation()}
                <div class="deck-editor-grid">
                    <mc-deck-selected-cards
                        .cards="${this.selectedCards}"
                        .readOnly="${this.readOnly}"
                    ></mc-deck-selected-cards>
                    <div
                        class="deck-editor-middle"
                        role="group"
                        aria-label="${this.readOnly ?
                            'Resumen del mazo' :
                            'Resumen y acciones del mazo'}"
                    >
                        <div class="deck-editor-middle-counts">
                            <p>Mazo actual: <strong>${this.deckSize}</strong> cartas</p>
                            ${composition.length ? html`
                                <p class="deck-composition" aria-label="Composición del mazo">
                                    <strong>Composición:</strong>
                                    ${composition.map((group, index) => html`
                                        ${index ? html`<span aria-hidden="true"> · </span>` : ''}
                                        <span>${group.label}: <strong>${group.count}</strong></span>
                                    `)}
                                </p>
                            ` : ''}
                        </div>
                        ${this.readOnly ? '' : html`
                            <div class="section-actions">
                                <md-text-button
                                    type="button"
                                    @click="${this.handleClose.bind(this)}"
                                >
                                    Cancelar
                                </md-text-button>
                                <md-filled-button
                                    type="button"
                                    class="save-button"
                                    ?disabled="${this.saving}"
                                    @click="${this.handleSave.bind(this)}"
                                >
                                    ${this.saving ? 'Guardando...' : 'Guardar'}
                                </md-filled-button>
                            </div>
                        `}
                    </div>
                    ${this.readOnly ? '' : html`
                        <mc-deck-card-pool
                            .cards="${this.availableCards}"
                            .search="${this.search}"
                            .deckAspects="${getSelectedDeckAspects(this.deck)}"
                            .offAspectCardsRule="${this.catalog.hero.deckBuildingRules?.offAspectCards}"
                        ></mc-deck-card-pool>
                    `}
                </div>
            </section>
        `;
    }
}

if (!window.customElements.get(McDeckEditor.is)) {
    window.customElements.define(McDeckEditor.is, McDeckEditor);
}
