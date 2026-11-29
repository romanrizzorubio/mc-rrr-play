import {DIALOG_LIST, TARGET_ALL_PLAYERS, TARGET_YOU} from 'mc-shared';

import {path} from '../engine/utils.js';
import {
    canPreselectEffectTarget,
    getEffectTargetEntries,
} from '../utils/effect-targets.js';
import {Effect} from './effect.js';

export class ChooseEffect extends Effect {
    constructor({
        options = [],
        players = TARGET_YOU,
        contextCards = [],
    }) {
        super(arguments[0]);

        if (!Array.isArray(contextCards)) {
            throw new TypeError('ChooseEffect contextCards must be a list.');
        }

        this.options = options;
        this.playersTarget = players;
        this.contextCards = contextCards;
        this.preselectedEffectTargetsByOption = new Map();

        options.forEach(effect => {
            if (!effect.target) {
                effect.target = this.target;
            }

            return effect;
        });

        this.isChoose = true;
    }
    get isTargetSelectionWrapper() {
        return !this.hasExplicitTarget;
    }
    get ability() {
        return super.ability;
    }
    set ability(ability) {
        this._ability = ability;
        this.options.forEach(option => {
            option.ability = ability;
        });
    }
    async prepare(params) {
        if (this.isTargetSelectionWrapper &&
            this.selectedTarget === undefined) {
            return;
        }

        await super.prepare(params);
    }
    async getValidTarget(params) {
        if (!this.isTargetSelectionWrapper) {
            return super.getValidTarget(params);
        }

        const targets = new Set();
        const targetParams =
            params.isCost || params.costPaymentSession?.requireAllCosts ?
                params :
                {...params, matchAll: false};
        const optionParams = {
            ...targetParams,
            parentTargets: params.parentTargets || [],
        };
        for (const option of this.options) {
            if (!await option.canRun(optionParams)) {
                continue;
            }

            const entries = await getEffectTargetEntries(
                option,
                optionParams
            );
            entries.forEach(({deferred, effect, targets: optionTargets}) => {
                if (deferred || !effect.hasExplicitTarget ||
                    !canPreselectEffectTarget(effect)) {
                    return;
                }

                optionTargets.flat(Infinity).forEach(target =>
                    targets.add(target));
            });
        }

        return [...targets];
    }
    async getOptionParams(params) {
        const optionParams =
            params.isCost || params.costPaymentSession?.requireAllCosts ?
            params :
            {...params, matchAll: false};
        const parentTargets = this.selectedTarget === undefined ?
            (await this.getValidTarget(params)).flat(Infinity) :
            this.selectedTarget === null ?
                [] :
                Array.isArray(this.selectedTarget) ?
                    this.selectedTarget.flat(Infinity) :
                    [this.selectedTarget];

        return {
            ...optionParams,
            parentTargets,
            ...(this.isTargetSelectionWrapper &&
                this.selectedTarget !== undefined &&
                this.selectedTarget !== null ? {
                    fixedPreselectedTarget: true,
                } : {}),
        };
    }
    getPlayers(params) {
        if (this.playersTarget !== TARGET_ALL_PLAYERS) {
            return [params.player];
        }

        const {players, initialPlayer} = this.match;
        const initialPlayerIndex = players.indexOf(initialPlayer);

        if (initialPlayerIndex < 0) {
            throw new Error('No se pudo determinar al primer jugador para resolver las elecciones.');
        }

        return players.slice(initialPlayerIndex).concat(players.slice(0, initialPlayerIndex));
    }
    resetOptionTargets() {
        if (this.playersTarget === TARGET_ALL_PLAYERS) {
            this.options.forEach(option => {
                option.selectedTarget = undefined;
            });
        }
    }

    async canRun(params) {
        const players = this.getPlayers(params);

        return this.promisesSequentialSome(players, async player => {
            this.resetOptionTargets();

            return (await this.getValidOptions({...params, player})).length > 0;
        });
    }
    async getValidOptions(params) {
        const {options} = this;
        const optionParams = await this.getOptionParams(params);
        this.preselectedEffectTargetsByOption = new Map();

        if (!this.isTargetSelectionWrapper ||
            this.selectedTarget === undefined ||
            this.selectedTarget === null) {
            return this.promisesSequentialFilter(options, option =>
                option.canRun(optionParams));
        }

        return this.promisesSequentialFilter(options, async option => {
            const entries = await getEffectTargetEntries(
                option,
                optionParams
            );
            let matchesSelectedTarget = false;

            entries.forEach(({deferred, effect, targets}) => {
                if (deferred || !effect.hasExplicitTarget) {
                    return;
                }

                const selectedTarget = targets.flat(Infinity).find(target =>
                    target === this.selectedTarget ||
                    (this.selectedTarget?.id !== undefined &&
                        (target?.id === this.selectedTarget.id ||
                            target?.parentId === this.selectedTarget.id))
                );
                if (!selectedTarget) {
                    return;
                }

                matchesSelectedTarget = true;
                if (canPreselectEffectTarget(effect)) {
                    effect.selectedTarget = selectedTarget;
                    const preselectedEffectTargets =
                        this.preselectedEffectTargetsByOption.get(option) ??
                        new Set();
                    preselectedEffectTargets.add(effect);
                    this.preselectedEffectTargetsByOption.set(
                        option,
                        preselectedEffectTargets
                    );
                }
            });

            return matchesSelectedTarget &&
                await option.canRun(optionParams);
        });
    }
    getOptionExecutionParams(params, option) {
        const preselectedEffectTargets = new Set(
            params.preselectedEffectTargets || []
        );
        this.preselectedEffectTargetsByOption.get(option)?.forEach(effect =>
            preselectedEffectTargets.add(effect));

        return preselectedEffectTargets.size ?
            {...params, preselectedEffectTargets} :
            params;
    }
    getContextCards(params) {
        return this.contextCards.map(contextCard => {
            if (!contextCard || typeof contextCard !== 'object' ||
                Array.isArray(contextCard)) {
                throw new TypeError(
                    'ChooseEffect context cards must be card descriptors.'
                );
            }

            const {card: cardSource, label} = contextCard;
            if (typeof label !== 'string' || !label.trim()) {
                throw new TypeError(
                    'ChooseEffect context cards require a label.'
                );
            }
            const card = typeof cardSource === 'string' ?
                path(params, cardSource) :
                cardSource;
            if (!card || typeof card.toObj !== 'function') {
                throw new TypeError(
                    `ChooseEffect could not resolve context card "${cardSource}".`
                );
            }

            return {card: card.toObj(params), label};
        });
    }
    async execute(params) {
        if (this.showCancel && this.selectedTarget === null) {
            this.paymentCancelled = true;
            return;
        }

        const card = params.forEachTarget || this.ability.card || params.card;

        for (const player of this.getPlayers(params)) {
            let returnToChoice = false;

            while (true) {
                const playerParams = {...params, player};
                const optionParams = await this.getOptionParams(playerParams);

                this.resetOptionTargets();

                const options = await this.getValidOptions(playerParams);
                if (!options.length) {
                    break;
                }
                if (options.length === 1 && !returnToChoice) {
                    const selectedOption = options[0];
                    await selectedOption.runEffect(
                        this.getOptionExecutionParams(
                            optionParams,
                            selectedOption
                        )
                    );
                    if (selectedOption.paymentCancelled) {
                        if (this.isCost || params.isCost) {
                            this.paymentCancelled = true;
                            return;
                        }

                        returnToChoice = true;
                        continue;
                    }
                    break;
                }
                const contextCards = this.getContextCards(playerParams);

                const response = await this.openDialog({
                    dialogType: DIALOG_LIST,
                    hideOk: true,
                    hand: player.hand.cards.map(card => card.toObj(playerParams)),
                    title: 'Elige una opción',
                    ...(this.showCancel ? {showCancel: true} : {}),
                    targetPlayer: player.id ||
                        player.userId ||
                        player.name,
                    targetPlayerName: player.name,
                    data: {
                        card: card.toObj(playerParams),
                        ...(contextCards.length ? {contextCards} : {}),
                        options: options.map((option, index) => ({
                            id: index,
                            text: option.getTitle(),
                        }))
                    },
                });

                const selected = response?.selected;
                if (selected?.id === undefined) {
                    if (this.showCancel &&
                        (selected === null || selected === undefined)) {
                        this.paymentCancelled = true;
                        return;
                    }

                    throw new Error('ChooseEffect received an invalid option selection.');
                }

                const selectedOption = options[selected.id];
                if (!selectedOption) {
                    throw new Error('ChooseEffect received an invalid option selection.');
                }

                await selectedOption.runEffect({
                    ...this.getOptionExecutionParams(
                        optionParams,
                        selectedOption
                    ),
                    isChosenOption: true,
                });
                if (!selectedOption.paymentCancelled) {
                    break;
                }
                if (this.isCost || params.isCost) {
                    this.paymentCancelled = true;
                    return;
                }

                returnToChoice = true;
            }
        }
    }
}