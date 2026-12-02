import {LitElement, html} from 'lit-element';

import styles from './mc-create-match.css.js';
import '../../config/mc-form-scenario/mc-form-scenario.js';
import '../../common/mc-panel/mc-panel.js';

const compareSetNames = (left, right) =>
    left.name.localeCompare(right.name, 'es', {sensitivity: 'base'}) ||
    left.id.localeCompare(right.id);

export class McCreateMatch extends LitElement {
    static get is() {
        return 'mc-create-match';
    }
    static get styles() {
        return [styles];
    }

    static get properties() {
        return {
            name: {type: String},
            maxPlayers: {type: Number},
            currentStep: {type: Number},
            expert: {type: Boolean},
            autoSave: {type: Boolean},
            scenario: {type: Object},
            scenariosList: {type: Array},
            modularSetsList: {type: Array},
            selectedModularSets: {type: Array},
            modularSetFilter: {type: String},
        };
    }

    static normalizeSearchText(text) {
        return text.normalize('NFD')
            .replace(/[\u0300-\u036f]/gu, '')
            .toLocaleLowerCase('es');
    }

    constructor() {
        super();

        this.name = 'RRR';
        this.maxPlayers = 4;
        this.currentStep = 1;
        this.expert = false;
        this.autoSave = true;
        this.scenario = {};
        this.scenariosList = [];
        this.modularSetsList = [];
        this.selectedModularSets = [];
        this.modularSetFilter = '';
    }
    get disabled() {
        return !this.validate();
    }
    validateFirstStep() {
        const {name, maxPlayers} = this;

        return Boolean(name) &&
            Number.isInteger(maxPlayers) &&
            maxPlayers >= 1 &&
            maxPlayers <= 4;
    }
    validateSecondStep() {
        return Boolean(this.scenario.scenario);
    }
    validate() {
        return this.validateFirstStep() &&
            this.validateSecondStep();
    }
    validateCurrentStep() {
        switch (this.currentStep) {
            case 1:
                return this.validateFirstStep();
            case 2:
                return this.validateSecondStep();
            default:
                return false;
        }
    }
    handleNext() {
        if (this.currentStep >= 2 || !this.validateCurrentStep()) {
            return;
        }

        this.currentStep++;
    }
    handleBack() {
        if (this.currentStep > 1) {
            this.currentStep--;
        }
    }
    handleClick() {
        if (this.currentStep !== 2 || !this.validate()) {
            return;
        }

        const {name, maxPlayers, expert, autoSave, scenario} = this;

        this.dispatchEvent(new CustomEvent('create-match', {
            bubbles: true,
            composed: true,
            detail: {
                name, maxPlayers, expert, autoSave, scenario
            }
        }));
    }
    handleNameChange(e) {
        this.name = e.target.value;
    }
    handleMaxPlayersChange(event) {
        const value = Number(event.target.value);
        if (Number.isInteger(value) && value >= 1 && value <= 4) {
            this.maxPlayers = value;
        }
    }
    handleExpertChange(e) {
        this.expert = e.target.checked;
    }
    handleAutoSaveChange(e) {
        this.autoSave = e.target.checked;
    }
    handleScenarioChanged(e) {
        const {scenario} = e.detail;
        const configuredScenario = this.scenariosList.find(item => item.folder === scenario);
        const availableSetIds = new Set(this.modularSetsList.map(({id}) => id));
        const requiredSetIds = new Set(
            configuredScenario.requiredSets.map(({id}) => id)
        );

        this.selectedModularSets = [...new Set(configuredScenario.defaultModularSets || [])]
            .filter(id => availableSetIds.has(id) && !requiredSetIds.has(id));

        this.scenario = {
            scenario,
            modularSets: this.selectedModularSets,
        };
    }
    get requiredSets() {
        const configuredScenario = this.scenariosList.find(
            item => item.folder === this.scenario.scenario
        );

        return configuredScenario?.requiredSets || [];
    }
    get requiredSetIds() {
        return new Set(this.requiredSets.map(({id}) => id));
    }
    get requiredSetNames() {
        return this.requiredSets.map(({id, name}) =>
            id === 'standard' ? 'Normal' : name);
    }
    get sortedModularSets() {
        return [...this.modularSetsList].sort(compareSetNames);
    }
    get availableModularSets() {
        const selected = new Set(this.selectedModularSets);
        const required = this.requiredSetIds;

        return this.sortedModularSets.filter(({id}) =>
            !selected.has(id) && !required.has(id));
    }
    get filteredAvailableModularSets() {
        const filter = McCreateMatch.normalizeSearchText(this.modularSetFilter.trim());

        if (!filter) {
            return this.availableModularSets;
        }

        return this.availableModularSets.filter(({name}) =>
            McCreateMatch.normalizeSearchText(name).includes(filter));
    }
    get chosenModularSets() {
        const selected = new Set(this.selectedModularSets);

        return this.sortedModularSets.filter(({id}) => selected.has(id));
    }
    handleModularSetFilter(event) {
        this.modularSetFilter = event.target.value;
    }
    clearModularSetFilter() {
        this.modularSetFilter = '';
    }
    addModularSet(id) {
        if (this.selectedModularSets.includes(id) ||
            this.requiredSetIds.has(id)) {
            return;
        }

        this.selectedModularSets = [...this.selectedModularSets, id];
        this.scenario = {
            ...this.scenario,
            modularSets: this.selectedModularSets,
        };
    }
    removeModularSet(id) {
        if (this.requiredSetIds.has(id)) {
            return;
        }

        this.selectedModularSets = this.selectedModularSets.filter(setId => setId !== id);
        this.scenario = {
            ...this.scenario,
            modularSets: this.selectedModularSets,
        };
    }
    renderButton() {
        return html`
            <md-filled-button
                class="button"
                .disabled="${this.disabled}"
                @click="${this.handleClick.bind(this)}"
            >
                Crear partida
            </md-filled-button>
        `;
    }
    renderStepActions() {
        if (this.currentStep < 2) {
            return html`
                <div class="step-actions ${
                    this.currentStep === 1 ? 'step-actions-next' : ''
                }">
                    ${this.currentStep > 1 ? html`
                        <md-text-button @click="${this.handleBack.bind(this)}">
                            Volver
                        </md-text-button>
                    ` : ''}
                    <md-filled-button
                        class="button"
                        .disabled="${!this.validateCurrentStep()}"
                        @click="${this.handleNext.bind(this)}"
                    >
                        Continuar
                    </md-filled-button>
                </div>
            `;
        }

        return html`
            <div class="step-actions">
                <md-text-button @click="${this.handleBack.bind(this)}">
                    Volver
                </md-text-button>
                ${this.renderButton()}
            </div>
        `;
    }
    renderMatch() {
        const {name, maxPlayers} = this;

        return html`
            <mc-panel title="Partida">
                <md-filled-text-field
                    class="field field-match-name"
                    label="Nombre de la partida"
                    .value="${name}"
                    @change="${this.handleNameChange}"
                ></md-filled-text-field>
                <md-filled-select
                    class="max-players"
                    label="Máximo de superhéroes"
                    value="${String(maxPlayers)}"
                    @change="${this.handleMaxPlayersChange.bind(this)}"
                >
                    ${[1, 2, 3, 4].map(count => html`
                        <md-select-option value="${count}">
                            <div slot="headline">${count}</div>
                        </md-select-option>
                    `)}
                </md-filled-select>
                <label class="match-option">
                    <input
                        type="checkbox"
                        .checked="${this.autoSave}"
                        @change="${this.handleAutoSaveChange.bind(this)}"
                    >
                    <span>Guardado automático</span>
                </label>
            </mc-panel>
        `;
    }
    renderScenario() {
        const {scenariosList, scenario} = this;

        return html`
            <mc-panel title="Escenario">
                <mc-form-scenario
                    .scenariosList="${scenariosList}"
                    .scenario="${scenario.scenario || ''}"
                    @scenario-changed="${this.handleScenarioChanged.bind(this)}"
                >
                </mc-form-scenario>
                <label class="match-option">
                    <input
                        type="checkbox"
                        .checked="${this.expert}"
                        @change="${this.handleExpertChange.bind(this)}"
                    >
                    <span>Modo Experto</span>
                </label>
            </mc-panel>
            `;
    }
    renderModularSets() {
        if (!this.scenario.scenario) {
            return html`
                <mc-panel title="Conjuntos modulares">
                    <p>Selecciona un escenario para configurar los conjuntos modulares.</p>
                </mc-panel>
            `;
        }

        const availableModularSets = this.availableModularSets;
        const filteredAvailableModularSets = this.filteredAvailableModularSets;

        return html`
            <mc-panel title="Conjuntos modulares">
                ${this.requiredSets.length ? html`
                    <section class="required-modular-sets" aria-labelledby="required-sets-title">
                        <h3 id="required-sets-title">Obligatorios</h3>
                        <p class="required-modular-set-names">
                            ${this.requiredSetNames.join(', ')}
                        </p>
                    </section>
                ` : ''}
                <div class="modular-sets">
                    <section aria-labelledby="available-sets-title">
                        <h3 id="available-sets-title">Disponibles</h3>
                        <md-filled-text-field
                            class="modular-set-filter"
                            label="Buscar conjuntos disponibles"
                            type="search"
                            .value="${this.modularSetFilter}"
                            @input="${this.handleModularSetFilter.bind(this)}"
                        >
                            ${this.modularSetFilter ? html`
                                <button
                                    class="clear-modular-set-filter"
                                    slot="trailing-icon"
                                    type="button"
                                    aria-label="Limpiar filtro"
                                    @click="${this.clearModularSetFilter.bind(this)}"
                                >×</button>
                            ` : ''}
                        </md-filled-text-field>
                        ${availableModularSets.length ? filteredAvailableModularSets.length ? html`
                            <ul class="modular-set-list">
                                ${filteredAvailableModularSets.map(set => html`
                                    <li>
                                        <button
                                            type="button"
                                            aria-label="Añadir ${set.name}"
                                            @click="${() => this.addModularSet(set.id)}"
                                        >
                                            <span>${set.name}</span>
                                            <span aria-hidden="true">+</span>
                                        </button>
                                    </li>
                                `)}
                            </ul>
                        ` : html`
                            <p class="empty-list" role="status">
                                No hay conjuntos que coincidan con el filtro.
                            </p>
                        ` : html`<p class="empty-list">No hay conjuntos disponibles.</p>`}
                    </section>
                    <section aria-labelledby="selected-sets-title">
                        <h3 id="selected-sets-title">Seleccionados</h3>
                        ${this.chosenModularSets.length ? html`
                            <ul class="modular-set-list">
                                ${this.chosenModularSets.map(set => html`
                                    <li>
                                        <button
                                            type="button"
                                            aria-label="Quitar ${set.name}"
                                            @click="${() => this.removeModularSet(set.id)}"
                                        >
                                            <span>${set.name}</span>
                                            <span aria-hidden="true">-</span>
                                        </button>
                                    </li>
                                `)}
                            </ul>
                        ` : html`<p class="empty-list">No hay conjuntos seleccionados.</p>`}
                    </section>
                </div>
            </mc-panel>
        `;
    }
    render() {
        const stepTitles = {
            1: 'Partida',
            2: 'Escenario y conjuntos modulares',
        };

        return html`
            <p class="step-status" role="status" aria-live="polite">
                Paso ${this.currentStep} de 2: ${stepTitles[this.currentStep]}
            </p>
            ${this.currentStep === 1 ? html`
                ${this.renderMatch()}
            ` : html`
                ${this.renderScenario()}
                ${this.renderModularSets()}
            `}
            ${this.renderStepActions()}
        `;
    }
}

window.customElements.define(McCreateMatch.is, McCreateMatch);
