import {
    ACTIVATION_ATTACK,
    ACTIVATION_DEFENSE,
    ACTIVATION_RECOVERY,
    ACTIVATION_SCHEME,
    ACTIVATION_THWART,

    PRIORITY_CONSTANT,
    PRIORITY_FORCED_INTERRUPT,
    PRIORITY_FORCED_RESPONSE,
    PRIORITY_INTERRUPT,
    PRIORITY_RESPONSE,
    TARGET_PARENT,
    TARGET_YOU,
} from 'mc-shared';
import {Calc} from '../engine/calc.js';
import {Engine} from '../engine/engine.js';
import {path, pathSet} from '../engine/utils.js';
import {ValidTarget} from '../targets/valid-target.js';
import {Keywords} from '../model/commons/keywords.js';
import {EFFECT_RESOLUTION_CONTEXT} from '../utils/effect-resolution-context.js';
import {hasReferentialTargetCondition} from '../utils/referential-ability-utils.js';

export class Effect extends Engine {
    constructor(params) {
        super(params);
        const {
            selectedTarget,
            source,
            paramsCalc,
            paramsLastStep,
            thenEffect,
            match,
            ability,
            referenceCard,
            excludeTarget,
            condition,
            activation,
            keywords = {},
            isCost = false,
            isArrow = false,
            isAttack,
            isDefense = false,
            isRecovery = false,
            isScheme = false,
            isThwart = false,
            suppressAbilityThwart = false,
            saveData = [],
            target = TARGET_YOU,
            refreshTarget = false,
            selectCount,
            selectUpTo = false,
            multipleTarget = false,
            title = '',
            dialogTitle = '',
            showCancel = false,
            showSingleTargetDialog = false,
            locations = [],
            effectType,
        } = params;

        this.effectType = effectType;
        this.target = target;
        this.hasExplicitTarget = Object.hasOwn(params, 'target');
        this.locations = locations;
        this.refreshTarget = refreshTarget;
        this.selectCount = selectCount;
        this.selectUpTo = selectUpTo;
        this.showCancel = showCancel;
        this.showSingleTargetDialog = showSingleTargetDialog;
        this.dialogTitle = dialogTitle;
        this.source = source;
        this.title = title || params.title || '';
        this.paramsCalc = paramsCalc;
        this.paramsLastStep = paramsLastStep;
        this.thenEffect = thenEffect;
        this.match = match;
        this.referenceCard = referenceCard;
        this.saveData = saveData;
        this.excludeTarget = excludeTarget;
        this.condition = condition;
        this.activation = activation;
        this.isCost = isCost || isArrow;
        this.isArrow = isArrow;
        this._isAttack = isAttack;
        this._isDefense = isDefense;
        this._isRecovery = isRecovery;
        this._isScheme = isScheme;
        this._isThwart = isThwart;
        this.suppressAbilityThwart = suppressAbilityThwart;
        this._selectedTarget = selectedTarget;
        this._ability = ability;

        this.savedData = {};
        this.delayedEffects = [];
        this.lastingEffects = [];
        this.keywords = new Keywords(keywords);
        this.validTarget = new ValidTarget({
            condition,
            effect: this,
            match: this.match,
            filter: this.filterTarget.bind(this),
            multipleTarget,
        });

        this.resolved = false;
        this.fullResolved = false;
        this.paymentCancelled = false;
        this.triggerResolutionId = 0;

        this.isChoose = false;
        this._keepTriggering = false;
    }
    createInstance(overrides = {}, effectInstances = new Map()) {
        const definition = this._effectInstanceDefinition;
        if (!definition) {
            throw new TypeError('Cannot create an effect instance without its definition.');
        }

        if (effectInstances.has(this)) {
            return effectInstances.get(this);
        }

        const effectsFactory = this.match?.effectsFactory;
        if (typeof effectsFactory?.createEffect !== 'function' ||
            typeof effectsFactory.constructor?.cloneEffectDependencies !== 'function') {
            throw new TypeError('Cannot create an effect instance without an effects factory.');
        }

        const instance = effectsFactory.createEffect({
            type: definition.type,
            params: {
                ...effectsFactory.constructor.cloneEffectDependencies(
                    definition.params,
                    effectInstances
                ),
                ...overrides,
            },
        });
        if (overrides.ability) {
            instance.ability = overrides.ability;
        }
        effectInstances.set(this, instance);
        this._modifiedConfigValues?.forEach((value, property) =>
            instance.setConfigValue(property, value));

        return instance;
    }
    setConfigValue(property, value) {
        this[property] = value;
        if (this._effectInstanceDefinition) {
            this._effectInstanceDefinition.params[property] = value;
            this._modifiedConfigValues?.set(property, value);
        }
    }
    resetResolutionData() {
        this.delayedEffects = [];
        this.lastingEffects = [];
    }
    canRollbackCost() {
        return false;
    }
    async rollbackCost() {
        return false;
    }
    getResolutionChildEffects() {
        const nestedEffects = new Set();

        Object.entries(this).forEach(([key, value]) => {
            if (key === '_selectedTarget') {
                return;
            }

            if (value instanceof Effect) {
                nestedEffects.add(value);
            } else if (Array.isArray(value)) {
                value.flat(Infinity).forEach(nestedEffect => {
                    if (nestedEffect instanceof Effect) {
                        nestedEffects.add(nestedEffect);
                    }
                });
            }
        });

        return nestedEffects;
    }
    async getTargetSelectionCandidates(params) {
        if (this.isActivation) {
            await this.activation?.prepareTargetValidation?.(params);
        }

        return this.isTargetSelectionWrapper ?
            [] :
            this.getValidTarget(params);
    }
    getTargetSelectionChildren() {
        return this.getResolutionChildEffects();
    }
    resetResolutionState({
        preserveSelectedTarget = false,
        preserveNestedSelectedTargets = false,
        preselectedEffectTargets,
        preservePreparedEffects,
        visited = new Set(),
    } = {}) {
        if (visited.has(this) ||
            preservePreparedEffects?.isPrepared?.(this)) {
            return;
        }
        visited.add(this);

        this.triggerResolutionId++;
        this.resolved = false;
        this.fullResolved = false;
        this.paymentCancelled = false;
        if (!preserveSelectedTarget) {
            this.selectedTarget = undefined;
        }
        this.resetResolutionData();

        this.getResolutionChildEffects().forEach(effect => effect.resetResolutionState({
            preserveSelectedTarget: preserveNestedSelectedTargets ||
                preselectedEffectTargets?.has(effect),
            preserveNestedSelectedTargets,
            preselectedEffectTargets,
            preservePreparedEffects,
            visited,
        }));
    }
    get ability() {
        return this._ability;
    }
    set ability(ability) {
        this._ability = ability;

        if (this.thenEffect) {
            this.thenEffect.ability = ability;
        }
    }
    getPaymentResourcePreferences() {
        return this.thenEffect ?
            this.thenEffect.getPaymentResourcePreferences() :
            [];
    }
    getExclusivePaymentResourcePreferences() {
        return this.thenEffect ?
            this.thenEffect.getExclusivePaymentResourcePreferences() :
            [];
    }
    async getRequiredPaymentResources() {
        return [];
    }
    get character() {
        return path(this, 'ability.character');
    }
    get selectedTarget() {
        return this._selectedTarget;
    }
    set selectedTarget(selectedTarget) {
        this._selectedTarget = selectedTarget;
    }
    get activation() {
        if (!this._activation && this.isActivation) {
            if (this.isAttack) {
                this._activation = this.match.activationsFactory.createActivation({
                    type: ACTIVATION_ATTACK,
                    effect: this,
                });
            } else if (this.isDefense) {
                this._activation = this.match.activationsFactory.createActivation({
                    type: ACTIVATION_DEFENSE,
                    effect: this,
                });
            } else if (this.isScheme) {
                this._activation = this.match.activationsFactory.createActivation({
                    type: ACTIVATION_SCHEME,
                    effect: this,
                });
            } else if (this.isThwart) {
                this._activation = this.match.activationsFactory.createActivation({
                    type: ACTIVATION_THWART,
                    effect: this,
                });
            } else if (this.isRecovery) {
                this._activation = this.match.activationsFactory.createActivation({
                    type: ACTIVATION_RECOVERY,
                    effect: this,
                });
            }
        }
        return this._activation;
    }
    set activation(activation) {
        this._activation = activation;
    }
    resetActivation() {
        if (this.isActivation) {
            this._activation = undefined;
        }
    }
    get activationEnd() {
        return this.resolved;
    }
    get isActivation() {
        const {isAttack, isDefense, isRecovery, isScheme, isThwart} = this;

        return isAttack || isDefense || isRecovery || isScheme || isThwart;
    }
    get isAttack() {
        return this._isAttack ?? (!this.isCost && this.ability && this.ability.isAttack);
    }
    set isAttack(isAttack) {
        this._isAttack = isAttack;
    }
    get isDefense() {
        return this._isDefense || (!this.isCost && this.ability && this.ability.isDefense);
    }
    set isDefense(isDefense) {
        this._isDefense = isDefense;
    }
    get isRecovery() {
        return this._isRecovery;
    }
    set isRecovery(isRecovery) {
        this._isRecovery = isRecovery;
    }
    get isScheme() {
        return this._isScheme;
    }
    set isScheme(isScheme) {
        this._isScheme = isScheme;
    }
    get isThwart() {
        return this._isThwart ||
            (!this.suppressAbilityThwart &&
                !this.isCost &&
                this.ability &&
                this.ability.isThwart);
    }
    set isThwart(isThwart) {
        this._isThwart = isThwart;
    }
    get keepTriggering() {
        return this._keepTriggering;
    }
    get effectCategories() {
        return [];
    }
    get isTargetSelectionWrapper() {
        return false;
    }
    get usesActivationTargetFilter() {
        return true;
    }
    calculate(params) {
        const {paramsCalc} = this;

        const calc = new Calc(paramsCalc);

        return calc.calculate({
            ...params,
            match: params.match ?? this.match,
            effect: this,
        });
    }
    async resolveParams(params) {
        return params;
    }
    getLastStepParam(name, params) {
        if (params.isLastStep &&
            this.paramsLastStep &&
            Object.hasOwn(this.paramsLastStep, name)) {
            return this.paramsLastStep[name];
        }
    }
    async canRun(params) {
        if (this.isActivation) {
            await this.activation?.prepareTargetValidation?.(params);
        }

        const validTarget = await this.getValidTarget(params);
        if (!this.refreshTarget &&
            this.target !== undefined &&
            this.selectedTarget !== undefined &&
            this.selectedTarget !== null) {
            const selectedTargets = Array.isArray(this.selectedTarget) ?
                this.selectedTarget.flat(Infinity) :
                [this.selectedTarget];
            const availableTargets = validTarget.flat(Infinity);
            if (selectedTargets.some(selected =>
                !availableTargets.some(target =>
                    target === selected ||
                    (selected?.id !== undefined &&
                        target?.id === selected.id)
                )
            )) {
                return false;
            }
        }

        if (this.selectCount !== undefined &&
            !this.selectUpTo &&
            !this.targetCountCalc &&
            validTarget.flat(Infinity).length < this.selectCount) {
            return false;
        }

        if (this.selectUpTo) {
            return validTarget.length > 0 && this.selectCount !== 0;
        }

        if (validTarget.length) {
            return true;
        }
        if (this.selectCount === 0 &&
            Array.isArray(this.selectedTarget)) {
            return true;
        }

        const {isActivation} = this;

        if (isActivation) {
            const {activation} = this;

            return activation.canRun(params);
        }
    }
    async checkStatus(params) {
        const {isActivation, activation} = this;

        if (isActivation) {
            if (!activation) {
                console.log('No hay activation');
            }
            return activation.checkStatus(params);
        }

        return true;
    }
    async resolveStatusBeforeInterrupts() {
        return true;
    }
    checkTrigger() {
        return true;
    }
    createDelayedEffect(effect) {
        this.delayedEffects.push(effect);
    }
    /** @returns {void | Promise<unknown>} */
    execute(_params) {
        throw new Error('This effect is not created.');
    }
    isInvalidTarget() {
        return false;
    }
    filterTarget(card, params) {
        const {excludeTarget, activation, isCost} = this;

        if (activation &&
            this.usesActivationTargetFilter &&
            !isCost &&
            !params.isCost) {
            if (!activation.filterTarget(card, params)) {
                return false;
            }
        }

        if (excludeTarget) {
            const origin = path(params, excludeTarget);

            return card !== origin;
        }

        return true;
    }
    getEffectProperty(name, _params) {
        return path(this, name);
    }
    isActivationActive(params) {
        const activationEffect = this._activation?.effect;

        return activationEffect === this ||
            typeof activationEffect?.checkTrigger !== 'function' ||
            activationEffect.checkTrigger(params);
    }
    getTitle() {
        return this.title;
    }
    getTriggersEnds(params) {
        const {activation, isActivation} = this;

        return isActivation && activation ?
            activation.getTriggersEnds(params) :
            [];
    }
    getForcedInterruptTriggersEnds() {
        return [];
    }
    getTriggersInit(params) {
        const {activation} = this;

        return activation ?
            activation.getTriggersInit(params) :
            [];
    }
    getTriggersParams(params) {
        const {activation} = this;
        let newParams = {
            ...params,
            effect: this,
        };
        delete newParams.deferredTriggerCallbacks;

        if (activation) {
            newParams = {
                ...newParams,
                ...activation.getTriggersParams(newParams),
            };
        }

        return newParams;
    }
    getTriggersWould(params) {
        const {activation} = this;

        return activation ?
            activation.getTriggersWould(params) :
            [];
    }
    getValidTarget(params) {
        const {target, selectedTarget, ability} = this;
        const targetParams = {
            ...params,
            ability,
            effect: this,
            source: this.source ?? params.source,
            target,
        };
        if (this.validTarget.sharedTraitsWith !== undefined) {
            return this.getValidTargetWithSharedTraits(
                params,
                targetParams
            );
        }

        const referentialCondition =
            this.validTarget.getReferentialCondition(
                target,
                this.validTarget.condition ?? this.condition
            );
        const usesReferentialTargets = hasReferentialTargetCondition(
            referentialCondition,
            this.referenceCard ?? targetParams.ability?.card
        );
        const revalidateSelectedTargets = usesReferentialTargets ||
            target === TARGET_PARENT;

        if ((params.fixedPreselectedTarget ||
            params.preselectedEffectTargets?.has(this)) &&
            selectedTarget) {
            const selectedTargets = Array.isArray(selectedTarget) ?
                selectedTarget :
                [selectedTarget];
            const validTargets = revalidateSelectedTargets ?
                this.validTarget.resolveSelectedTargets(
                    selectedTarget,
                    targetParams
                ) :
                selectedTargets.filter(selected =>
                    this.validTarget.filter(selected, targetParams));

            return validTargets.every(Boolean) &&
                validTargets.length === selectedTargets.length ?
                [Array.isArray(selectedTarget) ? validTargets : validTargets[0]] :
                [];
        }

        if (!this.refreshTarget && Array.isArray(selectedTarget)) {
            const validTargets = revalidateSelectedTargets ?
                this.validTarget.resolveSelectedTargets(
                    selectedTarget,
                    targetParams
                ).filter(Boolean) :
                selectedTarget.filter(selected =>
                    this.validTarget.filter(selected, targetParams));
            if (validTargets.length !== selectedTarget.length) {
                this.selectedTarget = validTargets;
            }

            return validTargets.length ? [validTargets] : [];
        }
        if (!this.refreshTarget && selectedTarget) {
            const [validTarget] = revalidateSelectedTargets ?
                this.validTarget.resolveSelectedTargets(
                    selectedTarget,
                    targetParams
                ) :
                this.validTarget.filter(selectedTarget, targetParams) ?
                    [selectedTarget] :
                    [];

            return validTarget ? [validTarget] : [];
        }

        return this.validTarget.getValidTarget(targetParams);
    }
    async getValidTargetWithSharedTraits(params, targetParams) {
        const {selectedTarget} = this;
        const selectedTargets = Array.isArray(selectedTarget) ?
            selectedTarget :
            [selectedTarget];
        const isPreselected = params.fixedPreselectedTarget ||
            params.preselectedEffectTargets?.has(this);

        if (isPreselected && selectedTarget) {
            const validTargets = await this.validTarget.resolveSelectedTargets(
                selectedTarget,
                targetParams
            );

            return validTargets.every(Boolean) &&
                validTargets.length === selectedTargets.length ?
                [Array.isArray(selectedTarget) ?
                    validTargets :
                    validTargets[0]] :
                [];
        }
        if (!this.refreshTarget && Array.isArray(selectedTarget)) {
            const validTargets = (
                await this.validTarget.resolveSelectedTargets(
                    selectedTarget,
                    targetParams
                )
            ).filter(Boolean);
            if (validTargets.length !== selectedTarget.length) {
                this.selectedTarget = validTargets;
            }

            return validTargets.length ? [validTargets] : [];
        }
        if (!this.refreshTarget && selectedTarget) {
            const [validTarget] =
                await this.validTarget.resolveSelectedTargets(
                    selectedTarget,
                    targetParams
                );

            return validTarget ? [validTarget] : [];
        }

        return this.validTarget.getValidTarget(targetParams);
    }
    isResolved() {
        return true;
    }
    isFullResolved() {
        return this.isResolved();
    }
    resolveDelayedEffects(params) {
        const {player} = params;

        return this.promisesSequential(this.delayedEffects, delayed => delayed.resolve({
            ...(params.attack !== undefined ? {attack: params.attack} : {}),
            effect: this,
            player,
        }));
    }
    resolveStatus() {
        const {isActivation, activation} = this;

        if (isActivation && activation) {
            activation.resolveStatus();
        }
    }
    selectTarget(params) {
        if (this.validTarget.sharedTraitsWith !== undefined) {
            return this.selectTargetWithSharedTraits(params);
        }

        const {target, selectedTarget, ability} = this;

        if ((params.fixedPreselectedTarget ||
            params.preselectedEffectTargets?.has(this)) &&
            selectedTarget) {
            return this.getValidTarget(params).length ? selectedTarget : null;
        }

        if (selectedTarget && !this.refreshTarget) {
            return selectedTarget;
        }

        return this.validTarget.selectTarget({
            ...params,
            ability,
            source: this.source ?? params.source,
            target,
            selectCount: params.selectCount ?? this.selectCount,
            selectUpTo: this.selectUpTo,
            showCancel: params.showCancel ?? this.showCancel,
            showSingleTargetDialog:
                params.showSingleTargetDialog ??
                this.showSingleTargetDialog,
            ...(params.dialogTitle || this.dialogTitle ? {
                dialogTitle: params.dialogTitle || this.dialogTitle,
            } : {}),
        });
    }
    async selectTargetWithSharedTraits(params) {
        const {target, selectedTarget, ability} = this;
        if ((params.fixedPreselectedTarget ||
            params.preselectedEffectTargets?.has(this)) &&
            selectedTarget) {
            return (await this.getValidTarget(params)).length ?
                selectedTarget :
                null;
        }

        if (selectedTarget && !this.refreshTarget) {
            return (await this.getValidTarget(params)).length ?
                selectedTarget :
                null;
        }

        const targetCandidates = (
            await this.getValidTarget(params)
        ).flat(Infinity);

        return this.validTarget.selectTarget({
            ...params,
            ability,
            source: this.source ?? params.source,
            target,
            selectCount: params.selectCount ?? this.selectCount,
            selectUpTo: this.selectUpTo,
            showCancel: params.showCancel ?? this.showCancel,
            showSingleTargetDialog:
                params.showSingleTargetDialog ??
                this.showSingleTargetDialog,
            ...(params.dialogTitle || this.dialogTitle ? {
                dialogTitle: params.dialogTitle || this.dialogTitle,
            } : {}),
            targetCandidates,
        });
    }
    async refreshTargetSelection(previousTarget, params) {
        if (!this.refreshTarget || this.target === previousTarget) {
            return;
        }

        this.selectedTarget = undefined;
        this.selectedTarget = await this.selectTarget(params);
    }
    async prepare(params){
        if (this.isActivation) {
            await this.activation?.prepareTargetValidation?.(params);
        }

        if (!this.selectedTarget) {
            this.selectedTarget = await this.selectTarget(params);
        }
    }
    setEffectProperty(name, value, _params) {
        pathSet(this, name, value);
    }
    async triggerWould(params, {
        allowForcedInterrupts = true,
        allowOptionalInterrupts = true,
        beforeForcedInterrupts,
    } = {}) {
        const type = this.getTriggersWould(params);

        if (await this.trigger(PRIORITY_CONSTANT, type, params)) {
            if (!await this.resolveStatusBeforeInterrupts(params)) {
                return false;
            }

            if (await this.checkStatus(params)) {
                if (beforeForcedInterrupts &&
                    !await beforeForcedInterrupts(type, params)) {
                    return false;
                }
                if (!allowForcedInterrupts) {
                    return allowOptionalInterrupts ?
                        this.trigger(PRIORITY_INTERRUPT, type, params) :
                        true;
                }
                if (await this.trigger(PRIORITY_FORCED_INTERRUPT, type, params)) {
                    if (!allowOptionalInterrupts) {
                        return true;
                    }
                    if (await this.trigger(PRIORITY_INTERRUPT, type, params)) {
                        return true;
                    }
                }
            } else {
                await this.resolveStatus(params);
            }
        }

        return false;
    }
    async triggerInit(params) {
        const type = this.getTriggersInit(params);

        if (await this.trigger(PRIORITY_CONSTANT, type, params)) {
            if (await this.trigger(PRIORITY_FORCED_INTERRUPT, type, params)) {
                if (await this.trigger(PRIORITY_INTERRUPT, type, params)) {
                    return true;
                }
            }
        }

        return false;
    }
    async triggerEnds(params, {
        triggerTypes = this.getTriggersEnds(params),
        interruptTriggerTypes = [],
        resolveDelayedEffects = true,
        resolveInterrupts = false,
    } = {}) {

        if (resolveDelayedEffects && !this.isAttack) {
            await this.resolveDelayedEffects(params);
        }
        await this.trigger(PRIORITY_CONSTANT, triggerTypes, params);
        const forcedInterruptTypes = resolveInterrupts ?
            triggerTypes :
            interruptTriggerTypes;
        if (forcedInterruptTypes.length &&
            await this.trigger(
                PRIORITY_FORCED_INTERRUPT,
                forcedInterruptTypes,
                params
            )) {
            await this.trigger(
                PRIORITY_INTERRUPT,
                forcedInterruptTypes,
                params
            );
        }

        const {isActivation, activation} = this;
        const additionalForcedResponses = isActivation && activation &&
            typeof activation.getForcedResponseTriggers === 'function' ?
            activation.getForcedResponseTriggers(triggerTypes, params) :
            [];

        const resolveResponses = async () => {
            await this.trigger(
                PRIORITY_FORCED_RESPONSE,
                triggerTypes,
                params,
                additionalForcedResponses
            );

            await this.trigger(PRIORITY_RESPONSE, triggerTypes, params);

            if (isActivation && activation && activation.afterTriggerEnds) {
                await activation.afterTriggerEnds(params);
            }
            if (resolveDelayedEffects && this.isAttack) {
                await this.resolveDelayedEffects(params);
            }
        };
        const {costPaymentSession} = params;

        if (costPaymentSession?.committing) {
            costPaymentSession.deferResponse(resolveResponses);
        } else {
            await resolveResponses();
        }
    }
    saveDataCard() {
        const card = path(this, 'ability.card');

        if (card && this.saveData.length) {
            this.savedData = this.saveData.reduce((ret, key) => {
                return {
                    ...ret,
                    [key]: card[key],
                };
            }, {});
        }
    }
    getCostPaymentEffects(_params) {
        return [];
    }
    shouldPromptForPayment() {
        return true;
    }
    async prepareCost(params, session) {
        this.resetResolutionState({
            preserveSelectedTarget: params.preselectedEffectTargets?.has(this),
            preselectedEffectTargets: params.preselectedEffectTargets,
        });

        this.saveDataCard();

        const effectParams = await this.resolveParams(params);

        await this.prepare({
            ...effectParams,
            source: this.source,
        });

        if (!await this.canRun(effectParams)) {
            return false;
        }

        const triggersParams = this.getTriggersParams(effectParams);
        if (!await this.triggerWould(triggersParams) ||
            !await this.triggerInit(triggersParams)) {
            return false;
        }

        if (!await this.canRun(effectParams)) {
            return false;
        }

        session.prepareEffect(this, effectParams, triggersParams);

        return true;
    }
    async resolvePrepared(effectParams, triggersParams) {
        await this.execute(effectParams);

        this.resolved = this.isResolved();
        this.fullResolved = this.isFullResolved();

        if (this.resolved &&
            this.fullResolved &&
            !this.paymentCancelled &&
            this.thenEffect) {
            if (this.thenEffect.target === this.target) {
                this.thenEffect.selectedTarget = this.selectedTarget;
            }

            await this.thenEffect.runEffect(effectParams);
            if (this.thenEffect.paymentCancelled) {
                this.paymentCancelled = true;
            }
        }

        await this.triggerEnds({
            ...triggersParams,
            ...this.getTriggersParams(effectParams),
        }, {
            interruptTriggerTypes:
                this.getForcedInterruptTriggersEnds(effectParams),
        });
    }
    refreshMatchAfterResolution(params) {
        const resolutionContext = params?.[EFFECT_RESOLUTION_CONTEXT];
        if (resolutionContext) {
            resolutionContext.afterResolution.set(this.match, () =>
                this.match.refresh()
            );
            return;
        }

        return this.match.refresh();
    }
    async runEffect(params) {
        const resolutionContext = params[EFFECT_RESOLUTION_CONTEXT] || {
            depth: 0,
            afterResolution: new Map(),
            params: new Set(),
        };
        resolutionContext.params ||= new Set();
        const trackParams = effectParams => {
            effectParams[EFFECT_RESOLUTION_CONTEXT] = resolutionContext;
            resolutionContext.params.add(effectParams);
        };
        trackParams(params);
        resolutionContext.depth++;

        try {
            const prepared = params.costPaymentSession?.takePreparedEffect(this);
            if (prepared) {
                trackParams(prepared.effectParams);
                await this.resolvePrepared(prepared.effectParams, prepared.triggersParams);
                return;
            }

            this.resetResolutionState({
                preserveSelectedTarget: true,
                preserveNestedSelectedTargets: true,
                preservePreparedEffects: params.costPaymentSession,
            });

            this.saveDataCard();

            const resolvedEffectParams = await this.resolveParams(params);
            trackParams(resolvedEffectParams);

            await this.prepare({
                ...resolvedEffectParams,
                source: this.source,
            });

            const triggersParams = this.getTriggersParams(resolvedEffectParams);

            if (await this.triggerWould(triggersParams)) {
                if (await this.triggerInit(triggersParams)) {
                    await this.resolvePrepared(resolvedEffectParams, triggersParams);
                }
            }
        } finally {
            resolutionContext.depth--;
            if (resolutionContext.depth === 0) {
                const deferredResolutions = [
                    ...resolutionContext.afterResolution.values(),
                ];
                resolutionContext.afterResolution.clear();
                for (const effectParams of resolutionContext.params) {
                    delete effectParams[EFFECT_RESOLUTION_CONTEXT];
                }
                resolutionContext.params.clear();
                for (const deferredResolution of deferredResolutions) {
                    await deferredResolution();
                }
            }
        }
    }
    toObj() {
        const {overkill, piercing, ranged} = this;

        return {
            ...super.toObj(arguments[0]),
            overkill,
            piercing,
            ranged,
        };
    }
}