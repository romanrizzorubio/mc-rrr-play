import {
    DIALOG_DISCARD_ORDER,
    DIALOG_LIST,
    DIALOG_SELECT_CARD,
    DIALOG_USE_CARD,
    MANDATORY_PRIORITIES,
    PRIORITY_CONSTANT,
    PRIORITY_FORCED_INTERRUPT,
    PRIORITY_FORCED_RESPONSE,
    PRIORITY_INTERRUPT,
    PRIORITY_RESPONSE,
    TRIGGER_INSTANT,
} from 'mc-shared';
import {REFRESH_EVENTS} from 'mc-endpoints';
import {TriggersFactory} from '../factory/triggers/triggers-factory.js';
import {Trigger} from '../triggers/base/trigger.js';
import {getTriggerCardPlayer} from '../utils/trigger-card-player.js';

import {path} from './utils.js';

export class Engine {
    static isMandatory(priority) {
        return MANDATORY_PRIORITIES.some(p => p === priority);
    }
    constructor() {
        this.triggers = {};
    }
    get triggersFactory() {
        if (!Engine.triggersFactory) {
            Engine.triggersFactory = new TriggersFactory();
        }

        return Engine.triggersFactory;
    }
    get currentRound() {
        return Engine.currentRound;
    }
    get objectToRefresh() {
        return '';
    }
    get socket() {
        return global.socket;
    }
    _getTriggers(type, priority, params, exclude = []) {
        const {match} = this;
        if (!match) {
            console.log('Falta Match');
        }

        return this.promisesSequentialReduce(Object.keys(match.triggerCards), async (ret, cardId) => {
            // A previous awaited trigger check can remove this snapshotted entry.
            if (!Object.hasOwn(match.triggerCards, cardId)) {
                return ret;
            }

            const card = match.triggerCards[cardId];
            if (!card) {
                throw new Error(`Missing card registered for trigger key "${cardId}"`);
            }

            await this.promisesSequential(Object.keys(card.triggers), async triggerKey => {
                if (type.includes(triggerKey)) {
                    const trigger = card.triggers[triggerKey];

                    await this.promisesSequential(Object.keys(trigger), async triggersPriority => {
                        if (triggersPriority === priority) {
                            const filtered = await this.promisesSequentialFilter(trigger[triggersPriority], async _trigger =>
                                !exclude.includes(_trigger) &&
                                (typeof match.isScenarioZoneAbilityAllowed !== 'function' ||
                                    match.isScenarioZoneAbilityAllowed(
                                        _trigger.ability,
                                        params
                                    )) &&
                                !(_trigger instanceof Trigger &&
                                    _trigger.hasTriggeredFor(params.effect) &&
                                    !_trigger.keepTriggering) &&
                                await _trigger.canTrigger(params));

                            ret = ret.concat(filtered);
                        }
                    });
                }
            });

            return ret;
        }, []);
    }
    _getDialogTitle(priority, singular) {
        switch (priority) {
            case PRIORITY_CONSTANT:
                return singular ? 'Se va a activar la siguiente Carta' : '¿Qué Constante quieres activar primero?';
            case PRIORITY_FORCED_INTERRUPT:
                return singular ? 'Se va a activar la siguiente Interrupción' : '¿Qué Interrupción quieres activar primero?';
            case PRIORITY_INTERRUPT:
                return '¿Quieres usar alguna Interrupción?';
            case PRIORITY_FORCED_RESPONSE:
                return singular ? 'Se va a activar la siguiente Respuesta' : '¿Qué Respuesta quieres activar primero?';
            case PRIORITY_RESPONSE:
                return '¿Quieres usar alguna Respuesta?';
        }
    }
    async _openTriggersDialogCard(cards, cardsTriggers, title, mandatory, params, priority, showCounters) {
        const {player} = params;
        const cardId = cards.length === 1 ?
            this._getTriggerCardId(cards[0]) :
            undefined;
        const cardTriggers = cards.length === 1 ?
            cardsTriggers[cardId] :
            undefined;
        const informationalTrigger = cardTriggers?.triggers.length === 1 ?
            cardTriggers.triggers[0] :
            undefined;
        const informationalDialogId = mandatory && informationalTrigger instanceof Trigger ?
            JSON.stringify([
                this._getTriggerCardId(informationalTrigger.card),
                informationalTrigger.ability.id ||
                    informationalTrigger.ability.name ||
                    informationalTrigger.getName(params),
                informationalTrigger.trigger,
                priority,
            ]) :
            undefined;

        const _shouldShow = () => {
            if (cards.length > 1) {
                return true;
            }

            const card = cardsTriggers[this._getTriggerCardId(cards[0])];

            if (card.triggers.length === 1) {
                const trigger = card.triggers[0];

                if (trigger instanceof Trigger) {
                    return !(trigger.ability.isEndLasting ||
                        trigger.ability.hideDialog ||
                        trigger.ability.hideDialogIfSoleTrigger ||
                        (informationalDialogId &&
                            this.match.suppressedInformationalDialogIds?.includes(informationalDialogId)));
                }
            }

            return false;
        };

        if (_shouldShow()) {
            const response = await this.openDialog({
                dialogType: DIALOG_USE_CARD,
                targetPlayer: player,
                title,
                hand: player.hand.cards.map(card => card.toObj(arguments[0])),
                hideOk: mandatory,
                data: {
                    cards: cards.map(card => ({
                        ...card.toObj(arguments[0]),
                        abilityNames: cardsTriggers[this._getTriggerCardId(card)].triggers
                            .map(trigger => trigger instanceof Trigger ?
                                trigger.ability?.name :
                                trigger.name)
                            .filter((name, index, names) =>
                                name && names.indexOf(name) === index),
                    })),
                    mandatory,
                    showCounters,
                    ...(informationalDialogId ? {informationalDialogId} : {}),
                },
            });

            if (informationalDialogId &&
                response?.suppressedInformationalDialogId === informationalDialogId) {
                const suppressedDialogs = this.match.suppressedInformationalDialogIds || [];
                if (!suppressedDialogs.includes(informationalDialogId)) {
                    this.match.suppressedInformationalDialogIds = [
                            ...suppressedDialogs,
                            informationalDialogId,
                    ];
                }
            }

            const {selected} = response || {};
            if (selected) {
                return cardsTriggers[selected.id];
            }
        } else {
            return cardsTriggers[this._getTriggerCardId(cards[0])];
        }

    }
    async _openTriggersDialogTriggers(card, mandatory, params, showCounters) {
        const {player} = params;
        const requiresOrdering = this._getLeafOptions(card.triggers).length > 1;

        const _createOptions = (triggers, prefix = '') => {
            const _createId = index => prefix ? `${prefix}.${index}` : `${index}`;

            return triggers.reduce((ret, trigger, index) => {
                const id = _createId(index);

                const text = trigger instanceof Trigger ?
                    trigger.getName(params) :
                    trigger.name;

                const option = {
                    id,
                    text,
                };

                if (trigger.triggers) {
                    const {optionsToShow} = _createOptions(trigger.triggers, id);
                    option.triggers = optionsToShow;
                    ret.optionsToShow.push(option);
                } else if (!trigger.ability.hideDialog &&
                    (!trigger.ability.hideDialogIfSoleTrigger ||
                        requiresOrdering)) {
                    ret.optionsToShow.push(option);
                }

                ret.options.push(option);

                return ret;
            }, {
                options: [],
                optionsToShow: [],
            });
        };

        const {options, optionsToShow} = _createOptions(card.triggers);
        const selectableOptions = this._getLeafOptions(optionsToShow);
        let selected;
        if (selectableOptions.length > 1) {
            const result = await this.openDialog({
                dialogType: DIALOG_LIST,
                targetPlayer: player,
                hideOk: mandatory,
                hand: player.hand.cards.map(card => card.toObj(arguments[0])),
                title: 'Elige una opción',
                data: {
                    options: optionsToShow,
                    card: card.card.toObj(arguments[0]),
                    showCounters,
                },
            });

            selected = result.selected;
        } else {
            selected = selectableOptions[0] ||
                this._getLeafOptions(options)[0];
        }

        const _getOption = (triggers, id) => {
            const parts = id.split('.');
            const first = parseInt(parts.shift());

            const val = triggers[first];

            if (parts.length) {
                return _getOption(val.triggers, parts.join('.'));
            }

            return val;
        };

        return _getOption(card.triggers, selected.id);
    }
    async _getCardTriggers(triggers, params) {
        const cards = [];

        const cardsTriggers = await this.promisesSequentialReduce(triggers, async (ret, trigger) => {
            const cardId = this._getTriggerCardId(trigger.card);
            if (!ret[cardId]) {
                cards.push(trigger.card);
                ret[cardId] = {
                    card: trigger.card,
                    triggers: [],
                };
            }

            if (trigger.isChooseAbility) {
                const options = path(trigger, 'ability.effect.options');
                const name = path(trigger, 'ability.name');

                const filtered = await this
                    .promisesSequentialFilter(options,
                            option => option.canRun(trigger.getAbilityParams(params)));

                ret[cardId].triggers.push({
                    name,
                    triggers: filtered
                        .map(option => this.triggersFactory.createTrigger({
                            card: trigger.card,
                            ability: option,
                            type: trigger.trigger,
                            triggerParams: trigger.triggerParams,
                        }))
                });
            } else {
                ret[cardId].triggers.push(trigger);
            }

            return ret;
        }, {});

        return {
            cards,
            cardsTriggers,
        };
    }
    _getLeafOptions(options) {
        return options.flatMap(option => option.triggers ?
            this._getLeafOptions(option.triggers) :
            [option]);
    }
    _getTriggerCardId(card) {
        return card.currentSide?.id || card.id;
    }
    _getPlayersTriggers(triggers, params = {}) {
        return triggers.reduce((players, trigger) => {
            const triggerPlayer = trigger.abilityPlayer !== undefined ?
                trigger.getAbilityParams(params).player :
                getTriggerCardPlayer(trigger.card);
            const player = triggerPlayer?.isPlayer ?
                triggerPlayer :
                trigger.card.owner;

            if (player && !players.includes(player)) {
                players.push(player);
            }

            return players;
        }, []);
    }
    async _openTriggersDialog(triggers, priority, params, isEffectActive) {
        const {cards, cardsTriggers} = await this._getCardTriggers(triggers, params);

        const players = this._getPlayersTriggers(triggers, params);
        const player = players[0];
        if (!params.player) {
            params.player = player;
        }
        const dialogPlayer = players.find(_player => _player.isPlayer) || params.player;
        const dialogParams = dialogPlayer && params.player !== dialogPlayer ?
            {...params, player: dialogPlayer} :
            params;

        const cardTriggers = cards.length === 1 ?
            cardsTriggers[this._getTriggerCardId(cards[0])]?.triggers :
            undefined;
        const informationalTrigger = cardTriggers?.length === 1 ?
            cardTriggers[0] :
            undefined;
        const title = (informationalTrigger instanceof Trigger ?
            informationalTrigger.getDialogTitle(dialogParams) :
            undefined) ?? this._getDialogTitle(priority, cards.length === 1);
        const mandatory = Engine.isMandatory(priority);
        const showCounters = priority === PRIORITY_FORCED_INTERRUPT ||
            priority === PRIORITY_INTERRUPT;

        const selectedCard = await this._openTriggersDialogCard(
            cards,
            cardsTriggers,
            title,
            mandatory,
            dialogParams,
            priority,
            showCounters
        );

        if (selectedCard) {
            const selectedTrigger = await this._openTriggersDialogTriggers(
                selectedCard,
                mandatory,
                dialogParams,
                showCounters
            );

            if (selectedTrigger) {
                await selectedTrigger.runTrigger(params, isEffectActive);

                return selectedTrigger;
            }
        }
    }
    calcPerPlayer(value) {
        if (Array.isArray(value)) {
            const [_value, _perPlayer] = value;

            if (_perPlayer) {
                return _value * this.match.numPlayers;
            }
        }

        return value;
    }
    endLimit(target) {
        if (this.match.limits[target]) {
            this.match.limits[target].forEach(limit => {
                limit.clean();
            });
        }

        delete this.match.limits[target];
    }
    endTriggers() {
        const {match, id} = this;
        if (!match) {
            console.log('Falta Match');
        }

        this.triggers = {};

        delete match.triggerCards[id];
    }
    initTrigger({
        type,
        priority,
        ability,
        card,
    }) {
        if (Array.isArray(type)) {
            [...new Set(type)].forEach(triggerType => this.initTrigger({
                type: triggerType,
                priority,
                ability,
                card,
            }));

            return;
        }

        const {match} = this;
        if (!match) {
            console.log('Falta Match');
        }
        const trigger = this.triggersFactory.createTrigger({
            card,
            type,
            ability,
            triggerParams: ability.triggerParams,
        });
        if (!card.triggers[type]) {
            card.triggers[type] = {};
        }
        const triggersType = card.triggers[type];

        if (!triggersType[priority]) {
            triggersType[priority] = [];
        }
        const triggersPriority = triggersType[priority];

        triggersPriority.push(trigger);

        match.triggerCards[card.id] = card;
    }
    openDialog(params) {
        if (!this.match) {
            console.log('Falta Match');
        }

        const {
            showSingleCardDialog = false,
            ...dialogParams
        } = params;
        const cards = dialogParams.data?.cards;
        if (dialogParams.dialogType === DIALOG_SELECT_CARD &&
            cards?.length === 1 &&
            !dialogParams.showCancel &&
            !dialogParams.data?.upTo &&
            !showSingleCardDialog) {
            return Promise.resolve({selected: cards});
        }

        return this.match.openDialog(dialogParams);
    }
    openPublicDialog(params, player) {
        return this.openDialog({
            ...params,
            targetPlayer: player ?? this.match.initialPlayer,
            showToAll: true,
        });
    }
    async selectDiscardOrder(
        cards,
        title = 'Elige el orden de las cartas que se descartan',
        {subtitle, targetPlayer} = {}
    ) {
        if (cards.length < 2 || this.match.skipDiscardOrderDialog) {
            return cards.slice();
        }

        const response = await this.openDialog({
            dialogType: DIALOG_DISCARD_ORDER,
            targetPlayer,
            title,
            ...(subtitle ? {subtitle} : {}),
            data: {
                cards: cards.map(card => ({
                    ...card.toObj(),
                    id: card.id,
                })),
            },
        });

        if (response?.skipDiscardOrderDialog === true) {
            this.match.skipDiscardOrderDialog = true;
        }

        const selected = response?.selected;
        if (!Array.isArray(selected) || selected.length !== cards.length) {
            throw new Error('La selección del orden de descarte no es válida.');
        }

        const selectedIds = new Set();
        const orderedCards = selected.map(selectedCard => {
            const id = selectedCard?.id;
            const card = cards.find(candidate => candidate.id === id);
            if (!card || selectedIds.has(id)) {
                throw new Error('La selección del orden de descarte no es válida.');
            }

            selectedIds.add(id);
            return card;
        });

        return orderedCards.reverse();
    }
    refresh() {
        const {match, objectToRefresh} = this;

        if (!match) {
            console.log('Falta Match');
        }

        match.mc.mcSocket.send(match.name, REFRESH_EVENTS[objectToRefresh], this.toObj());
    }
    setLimit(limit) {
        const {target} = limit;
        if (!target) {
            throw new Error('Un límite requiere un objetivo.');
        }

        if (!this.match.limits[target]) {
            this.match.limits[target] = [];
        }

        this.match.limits[target].push(limit);
    }
    checkTrigger() {
        return true;
    }
    createLasting(lasting) {
        this.match.lasting.push(lasting);
    }
    async trigger(priority, type, params, additionalTriggers = []) {
        const triggered = [];
        const isInstantTrigger = Array.isArray(type) ?
            type.includes(TRIGGER_INSTANT) :
            type === TRIGGER_INSTANT;
        let mandatoryTriggerResolved = false;
        const isEffectActive = () => {
            const {effect} = params;

            return this.checkTrigger(params) &&
                (effect === this ||
                    typeof effect?.checkTrigger !== 'function' ||
                    effect.checkTrigger(params));
        };

        const getTriggers = async exclude => {
            const registeredTriggers = await this._getTriggers(type, priority, params, exclude);
            const availableAdditionalTriggers = await this.promisesSequentialFilter(
                additionalTriggers,
                async trigger => !exclude.includes(trigger) &&
                    !(trigger instanceof Trigger &&
                        trigger.hasTriggeredFor(params.effect) &&
                        !trigger.keepTriggering) &&
                    await trigger.canTrigger(params)
            );

            const availableTriggers = registeredTriggers.concat(availableAdditionalTriggers);

            return isInstantTrigger && mandatoryTriggerResolved ?
                availableTriggers.filter(trigger => !trigger.isOptional) :
                availableTriggers;
        };

        if (!isEffectActive()) {
            return false;
        }

        let triggers = await getTriggers([]);

        while (triggers.length) {
            if (!isEffectActive()) {
                return false;
            }

            const automaticTrigger = triggers.find(_trigger => _trigger.ability.hideDialog);
            let trigger;
            if (automaticTrigger) {
                if (!params.player) {
                    params.player = this._getPlayersTriggers(triggers, params)[0];
                }
                trigger = automaticTrigger;
                await trigger.runTrigger(params, isEffectActive);
            } else {
                trigger = await this._openTriggersDialog(
                    triggers,
                    priority,
                    params,
                    isEffectActive
                );
            }

            if (!trigger) {
                break;
            }

            if (!isEffectActive()) {
                return false;
            }

            if (!trigger.paymentCancelled) {
                if (isInstantTrigger && !trigger.isOptional) {
                    mandatoryTriggerResolved = true;
                }

                if (trigger.ability.isOptionAbility) {
                    triggered.push(trigger);
                    triggers.forEach(_trigger => {
                        if (_trigger.ability.effect === trigger.ability.parent) {
                            triggered.push(_trigger);
                        }
                    });
                } else if (!trigger.keepTriggering) {
                    triggered.push(trigger);
                }
            }

            triggers = await getTriggers(triggered);
        }

        return isEffectActive();
    }
    async promisesSequential(items, callback) {
        for (const item of items) {
            const result = await callback(item);

            if (result === false) {
                break;
            }
        }
    }
    async promisesSequentialEvery(items, callback) {
        for (const item of items) {
            const result = await callback(item);

            if (!result) {
                return false;
            }
        }

        return true;
    }
    async promisesSequentialFilter(items, callback) {
        const result = [];

        for (const item of items) {
            const insert = await callback(item);

            if (insert) {
                result.push(item);
            }
        }

        return result;
    }
    async promisesSequentialReduce(items, callback, result) {
        let _result = result;

        for (const item of items) {
            _result = await callback(_result, item);
        }

        return _result;
    }
    async promisesSequentialSome(items, callback) {
        for (const item of items) {
            const result = await callback(item);

            if (result) {
                return true;
            }
        }

        return false;
    }
    toObj() {
        return {};
    }
}