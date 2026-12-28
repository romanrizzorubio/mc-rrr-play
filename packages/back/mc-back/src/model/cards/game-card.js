import {
    ABILITY_ACTION,
    EFFECT_DISCARD_GAME,
    KEYWORD_GUARD,
    KEYWORD_HINDER,
    KEYWORD_INCITE,
    KEYWORD_OVERKILL,
    KEYWORD_PATROL,
    KEYWORD_PERIL,
    KEYWORD_PERMANENT,
    KEYWORD_PIERCING,
    KEYWORD_QUICK_STRIKE,
    KEYWORD_RANGED,
    KEYWORD_RESTRICTED,
    KEYWORD_RETALIATE,
    KEYWORD_SETUP,
    KEYWORD_SURGE,
    KEYWORD_TOUGHNESS,
    KEYWORD_USES,
    KEYWORD_VILLAINOUS,
    KEYWORD_VICTORY,
    TARGET_SIDE,
} from 'mc-shared';
import {DiscardFromGameEffect} from '../../effects/discard-from-game-effect.js';
import {FlipEffect} from '../../effects/flip-effect.js';
import {Engine} from '../../engine/engine.js';
import {checkCondition} from '../../engine/utils.js';
import {FaceDown} from '../match/facedown.js';
import {getAbilitiesWithAvailability} from '../../utils/ability-availability.js';
import {canPlayCardDuringTurn} from '../../utils/player-turn-permissions.js';
import {getPlayerCardPlayFromLocation} from '../../utils/player-card-play-from.js';
import {canPlayCardWithMaximum} from '../../utils/maximum-utils.js';
import {REFRESH_EVENTS} from 'mc-endpoints';

export class GameCard extends Engine {
    static getRefreshPayload(card, snapshot) {
        const controller = card.controller;

        return {
            ...snapshot,
            ...(controller?.isPlayer ? {playerId: controller.id} : {}),
        };
    }
    constructor({
        card,
        index,
        owner,
        boostAbility,
        parent,
        sameCard = false,
        sides = [],
        abilities = [],
    }) {
        super(arguments[0]);

        this.card = card;
        this.index = index;
        this.sides = sides;
        this.abilities = abilities;
        this.owner = owner;
        this.parent = parent;
        this.boostAbility = boostAbility;
        this.sameCard = sameCard;
        this.inEncounterDeck = false;
        this.isResolvingFromEncounterDeck = false;

        this.faceDown = [];
        this.attached = [];
        this.tuckedCards = [];
        this.keywordModifiers = [];
        this.blankTextModifiers = [];
        this.perilPlayer = undefined;
        this.isPlaying = false;
        this.printedTextBlank = false;

        this.reset();

        if (this.sides.length) {
            this.id = this.sides.reduce((res, side) => `${res}--${side.id}`, '');

            this.selectedSide = 0;

            this.sides.forEach(sideCard => {
                sideCard.parent = this;
                sideCard.owner = this.owner;
            });
            this.initAbilities();
        } else {
            this.id = index ?`${card.id}-${index}` : card.id;

            this.initAbilities();
        }

        this.isCard = true;
    }
    get damage() {
        if (this.parent?.sides?.includes(this)) {
            return this.parent.damage;
        }
        return this._damage;
    }
    get printedTextBlank() {
        const parentTextBlank = this.parent?.sides?.includes(this) &&
            this.parent.printedTextBlank;

        return this._printedTextBlank ||
            parentTextBlank ||
            (this.blankTextModifiers || []).some(({
                source,
                blank,
                modifierCondition,
            }) =>
                blank &&
                source?.isInPlay &&
                (!modifierCondition || checkCondition({
                    card: this,
                    player: this.engaged,
                    target: this,
                }, modifierCondition)));
    }
    set printedTextBlank(blank) {
        this._printedTextBlank = Boolean(blank);
    }
    addBlankTextModifier(
        source,
        ability,
        blank = true,
        modifierCondition
    ) {
        if (!Array.isArray(this.blankTextModifiers)) {
            this.blankTextModifiers = [];
        }

        const modifier = this.blankTextModifiers.find(existing =>
            existing.source === source &&
            existing.ability === ability &&
            existing.modifierCondition === modifierCondition);

        if (modifier) {
            modifier.blank = blank;
        } else {
            this.blankTextModifiers.push({
                source,
                ability,
                blank,
                modifierCondition,
            });
        }
    }
    set damage(damage) {
        if (this.parent?.sides?.includes(this)) {
            this.parent.damage = damage;
        } else {
            this._damage = damage;
        }
    }
    get owner() {
        return this._owner;
    }
    set owner(owner) {
        this._owner = owner;
        const sides = this.sides || [];

        if (sides.length) {
            sides.forEach(side => {
                side.owner = owner;
            });
        }

        const abilities = this.abilities || [];

        if (abilities.length) {
            abilities.forEach(ability => {
                ability.owner = owner;
            });
        }
    }
    get accelerationIcons() {
        if (this.sides.length) {
            return this.currentSide.accelerationIcons;
        }
        return this.card.accelerationIcons;
    }
    get amplificationIcons() {
        if (this.sides.length) {
            return this.currentSide.amplificationIcons;
        }
        return this.card.amplificationIcons;
    }
    get boost() {
        if (this.sides.length) {
            return this.currentSide.boost;
        }
        return this.card.boost;
    }
    get hasBoostAbility() {
        return Boolean(this.boostAbility);
    }
    get canDefendBasic() {
        if (this.card.canDefendBasic) {
            return !this.exhausted;
        }

        return false;
    }
    get countsTowardAllyLimit() {
        return this.card.countsTowardAllyLimit !== false;
    }
    get controller() {
        if (this.sides.length) {
            return this.currentSide.controller;
        }

        return this._controller;
    }
    set controller(controller) {
        const sides = this.sides || [];
        if (sides.length) {
            sides.forEach(side => {
                side.controller = controller;
            });
        } else {
            this._controller = controller;
        }
    }
    get isInHand() {
        const card = this.parent?.sides?.includes(this) ? this.parent : this;

        return Boolean(card.owner?.hand?.cards?.includes(card));
    }
    get cost() {
        if (this.sides.length) {
            return this.currentSide.cost;
        }

        return this.card.cost;
    }
    get currentSide() {
        if (this.sides.length) {
            return this.sides[this.selectedSide];
        }

        return this;
    }
    get faceTo() {
        if (this.sides.length) {
            return this.currentSide.faceTo;
        }

        return this.card.faceTo;
    }
    get giveToOwner() {
        if (this.sides.length) {
            return this.currentSide.giveToOwner;
        }

        return this.card.giveToOwner;
    }
    get handSize() {
        let handSize = this.card.handSize;

        if (this._modifyHandSize && !this.sides.length) {
            handSize += this._modifyHandSize;
        }

        return handSize;
    }
    set modifyHandSize(modifyHandSize) {
        this._modifyHandSize = modifyHandSize;

        if (this.parent && this.parent.modifyHandSize !== modifyHandSize) {
            this.parent.modifyHandSize = modifyHandSize;
        }
    }
    get hasCrisis() {
        if (this.sides.length) {
            return this.currentSide.hasCrisis;
        }

        return this.card.hasCrisis;
    }
    get hazardIcons() {
        if (this.sides.length) {
            return this.currentSide.hazardIcons;
        }

        return this.card.hazardIcons;
    }
    get isAlly() {
        if (this.sides.length) {
            return this.currentSide.isAlly;
        }

        return this.card.isAlly;
    }
    get isAlterEgo() {
        if (this.sides.length) {
            return this.currentSide.isAlterEgo;
        }

        return this.card.isAlterEgo;
    }
    get currentName() {
        return this.name;
    }
    get isAttachable() {
        if (this.sides.length) {
            return this.currentSide.isAttachable;
        }

        return this.card.isAttachable;
    }
    get isAttached() {
        return !!this.attachedTo;
    }
    get isCharacter() {
        if (this.sides.length) {
            return this.currentSide.isCharacter;
        }

        return this.card.isCharacter;
    }
    getKeyword(name) {
        const printedValue = this.sides.length ?
            this.currentSide.getKeyword(name) :
            this.card[name] ?? this.card.keywords?.[name];
        const defaultValue = name === KEYWORD_RETALIATE ||
            name === KEYWORD_VICTORY ? 0 :
            name === KEYWORD_USES ? undefined : false;

        return (this.keywordModifiers || []).reduce((value, modifier) => {
            const isActive = modifier.lasting ?
                modifier.source?.match?.lasting?.includes(modifier.source) :
                modifier.source?.isInPlay;
            if (!isActive) {
                return value;
            }
            const conditionName = modifier.ability?.effect?.condition?.name;
            if (this.sides.length && conditionName !== undefined &&
                this.currentSide.name !== conditionName) {
                return value;
            }
            if (modifier.modifierCondition &&
                !checkCondition({
                    card: this,
                    player: this.engaged,
                    target: this,
                }, modifier.modifierCondition)) {
                return value;
            }

            const addedValue = modifier.keyword[name];
            if (typeof addedValue === 'number') {
                return (Number(value) || 0) + addedValue;
            }

            return Boolean(value || addedValue);
        }, printedValue ?? defaultValue);
    }
    addKeywordModifier(
        source,
        ability,
        keyword,
        lasting,
        modifierCondition,
        modifierEffect
    ) {
        if (!Array.isArray(this.keywordModifiers)) {
            this.keywordModifiers = [];
        }

        const modifier = this.keywordModifiers.find(existing =>
            existing.source === source &&
            existing.ability === ability &&
            existing.lasting === lasting &&
            existing.modifierEffect === modifierEffect &&
            (modifierEffect !== undefined ||
                existing.modifierCondition === modifierCondition));
        if (modifier) {
            const changed = Object.entries(keyword).some(([name, value]) =>
                modifier.keyword[name] !== value);
            modifier.keyword = {
                ...modifier.keyword,
                ...keyword,
            };
            modifier.modifierCondition = modifierCondition;

            return changed;
        } else {
            this.keywordModifiers.push({
                source,
                ability,
                keyword: {...keyword},
                lasting,
                modifierCondition,
                modifierEffect,
            });

            return true;
        }
    }
    get isAttachment() {
        if (this.sides.length) {
            return this.currentSide.isAttachment;
        }

        return this.card.isAttachment;
    }
    get isEncounterCard() {
        if (this.inEncounterDeck) {
            return true;
        }

        if (this.sides.length) {
            return this.currentSide.isEncounterCard;
        }

        return this.card.isEncounterCard;
    }
    get isPlayerCardInEncounterDeck() {
        return Boolean(this.inEncounterDeck && this.card.isPlayerCard);
    }
    get isEnemy() {
        return this.isMinion || this.isVillain;
    }
    get isEvent() {
        if (this.sides.length) {
            return this.currentSide.isEvent;
        }

        return this.card.isEvent;
    }
    get isEnvironment() {
        if (this.sides.length) {
            return this.currentSide.isEnvironment;
        }

        return this.card.isEnvironment;
    }
    get isFriendFront() {
        if (this.sides.length) {
            return this.currentSide.isFriendFront;
        }

        return this.card.isFriendFront;
    }
    get isInPlay() {
        const controller = this.controller;
        const scenario = this.match.scenario;
        const scenarioZones = scenario?.zones?.length ?
            scenario.zones :
            [scenario?.gameZone].filter(Boolean);

        return !!controller ||
            scenarioZones.some(zone =>
                zone?.currentVillain === this ||
                zone?.currentScheme === this ||
                zone?.cards?.includes(this)) ||
            this.match.villain === this;
    }
    get form() {
        if (this.sides.length) {
            return this.sides.find(side => side.form)?.form;
        }

        return this.card.form;
    }
    get isForm() {
        return Boolean(this.form);
    }
    get isHero() {
        if (this.sides.length) {
            return this.currentSide.isHero;
        }

        return this.card.isHero;
    }
    get isMain() {
        if (this.sides.length) {
            return this.currentSide.isMain;
        }

        return this.card.isMain;
    }
    get isMainScheme() {
        if (this.sides.length) {
            return this.currentSide.isMainScheme;
        }

        return this.card.isMainScheme;
    }
    get isMinion() {
        if (this.sides.length) {
            return this.currentSide.isMinion;
        }

        return this.card.isMinion;
    }
    get isObligation() {
        if (this.sides.length) {
            return this.currentSide.isObligation;
        }

        return this.card.isObligation;
    }
    get isPlayerCard() {
        if (this.sides.length) {
            return this.currentSide.isPlayerCard;
        }

        return this.card.isPlayerCard;
    }
    get isResource() {
        if (this.sides.length) {
            return this.currentSide.isResource;
        }

        return this.card.isResource;
    }
    get isScheme() {
        if (this.sides.length) {
            return this.currentSide.isScheme;
        }

        return this.card.isScheme;
    }
    get isSideScheme() {
        if (this.sides.length) {
            return this.currentSide.isSideScheme;
        }

        return this.card.isSideScheme;
    }
    get isSuperhero() {
        if (this.sides.length) {
            return this.currentSide.isSuperhero;
        }

        return this.card.isSuperhero;
    }
    get isSupport() {
        if (this.sides.length) {
            return this.currentSide.isSupport;
        }

        return this.card.isSupport;
    }
    get isUpgrade() {
        if (this.sides.length) {
            return this.currentSide.isUpgrade;
        }

        return this.card.isUpgrade;
    }
    get isTreachery() {
        if (this.sides.length) {
            return this.currentSide.isTreachery;
        }

        return this.card.isTreachery;
    }
    get isVillain() {
        if (this.sides.length) {
            return this.currentSide.isVillain;
        }

        return this.card.isVillain;
    }
    get hasUncancellableAbilities() {
        const abilities = this.currentSide?.abilities || this.abilities;

        return Boolean(
            this.isVillain ||
            this.isMainScheme ||
            this.getKeyword(KEYWORD_PERMANENT) ||
            abilities.some(ability => ability.uncancellable === true)
        );
    }
    get match() {
        if (this.sides.length) {
            return this.currentSide.match;
        }

        return this.card.match;
    }
    get maxAttach() {
        return this.card.maxAttach;
    }
    get name() {
        if (this.sides.length) {
            return this.currentSide.name;
        }

        return this.card.name;
    }
    get objectToRefresh() {
        return 'card';
    }
    refresh() {
        const {match, objectToRefresh} = this;

        match.mc.mcSocket.send(
            match.name,
            REFRESH_EVENTS[objectToRefresh],
            GameCard.getRefreshPayload(this, this.toObj()),
        );
    }
    get quickStrike() {
        return this.getKeyword(KEYWORD_QUICK_STRIKE);
    }
    get incite() {
        return this.getKeyword(KEYWORD_INCITE);
    }
    get retaliate() {
        return this.getKeyword(KEYWORD_RETALIATE);
    }
    get victory() {
        return this.getKeyword(KEYWORD_VICTORY);
    }
    get hasVictory() {
        const printedHasVictory = this.sides.length ?
            this.currentSide.hasVictory :
            this.card.hasVictory;

        return Boolean(printedHasVictory || this.victory);
    }
    get guard() {
        return this.getKeyword(KEYWORD_GUARD);
    }
    get patrol() {
        return this.getKeyword(KEYWORD_PATROL);
    }
    get villainous() {
        return this.getKeyword(KEYWORD_VILLAINOUS);
    }
    get overkill() {
        return this.getKeyword(KEYWORD_OVERKILL);
    }
    get peril() {
        return this.getKeyword(KEYWORD_PERIL);
    }
    get piercing() {
        return this.getKeyword(KEYWORD_PIERCING);
    }
    get ranged() {
        return this.getKeyword(KEYWORD_RANGED);
    }
    get restricted() {
        return this.getKeyword(KEYWORD_RESTRICTED);
    }
    get requirement() {
        return this.card.requirement;
    }
    get resourceType() {
        return this.card.resourceType;
    }
    get resources() {
        if (this.sides.length) {
            return this.currentSide.resources;
        }

        return this.card.resources || [];
    }
    get set() {
        if (this.sides.length) {
            return this.currentSide.set;
        }

        return this.card.set;
    }
    get stage() {
        if (this.sides.length) {
            return this.currentSide.stage;
        }

        return this.card.stage;
    }
    get surge() {
        return this.getKeyword(KEYWORD_SURGE);
    }
    get toughness() {
        return this.getKeyword(KEYWORD_TOUGHNESS);
    }
    get permanent() {
        return this.getKeyword(KEYWORD_PERMANENT);
    }
    get setupKeyword() {
        return this.getKeyword(KEYWORD_SETUP);
    }
    get hinder() {
        return this.getKeyword(KEYWORD_HINDER);
    }
    get traits() {
        if (this.sides.length) {
            return this.currentSide.traits;
        }

        return this.card.traits;
    }
    get type() {
        if (this.sides.length) {
            return this.currentSide.type;
        }

        return this.card.type;
    }
    get triggerInstant() {
        if (this.sides.length) {
            return this.currentSide.triggerInstant;
        }

        return this.card.triggerInstant;
    }
    get unique() {
        if (this.sides.length) {
            return this.currentSide.unique;
        }

        return this.card.unique;
    }
    get uniqueRuleExempt() {
        if (this.sides.length) {
            return this.currentSide.uniqueRuleExempt;
        }

        return this.card.uniqueRuleExempt;
    }
    get activeVillainForAttachedScheme() {
        if (this.sides.length) {
            return this.currentSide.activeVillainForAttachedScheme;
        }

        return this.card.activeVillainForAttachedScheme;
    }
    get uses() {
        return this.getKeyword(KEYWORD_USES);
    }
    addFaceDown(card, {isFutureBoost = false} = {}) {
        if (Array.isArray(card)) {
            card.forEach(_card => {
                this.addFaceDown(_card, {isFutureBoost});
            });
        } else {
            this.faceDown.push(new FaceDown({
                attached: this,
                card,
                isFutureBoost,
            }));
        }
    }
    canAttach() {
        const card = this.sides.length ? this.currentSide : this.card;

        if (card.canAttach) {
            return card.canAttach(arguments[0]);
        }

        return true;
    }
    async canPlay(params) {
        if (! await this.card.canPlay({
            ...params,
            gameCard: this,
        })) {
            return false;
        }

        if (this.card.isPlayerCard) {
            const players = this.card.controllerTarget ?
                this.match.players :
                [params.player ?? this.owner];
            const available = await Promise.all(players.map(player =>
                canPlayCardWithMaximum(this, player)));
            if (!available.some(Boolean)) {
                return false;
            }
        }

        if (params.checkPlayRestrictions &&
            typeof params.player?.canPlayCard === 'function' &&
            !await params.player.canPlayCard({
                card: this,
                playCardEffect: params.playCardEffect,
            })) {
            return false;
        }

        return true;
    }
    async defeat(player, {effectParams} = {}) {
        await this.moveAttachedVictoryCardsToVictoryDisplay({
            player,
            refresh: false,
            effectParams,
        });
        if (this.hasVictory) {
            return this.moveToVictoryDisplay({
                player,
                refresh: false,
                effectParams,
            });
        }

        return this.discard({player, effectParams});
    }
    async moveAttachedVictoryCardsToVictoryDisplay({
        player,
        refresh = true,
        effectParams,
    } = {}) {
        const cards = this.getAttachedCards().filter(card => card.hasVictory);
        for (const card of cards) {
            await card.moveToVictoryDisplay({
                player,
                refresh,
                effectParams,
            });
        }
    }
    async moveToVictoryDisplay({
        player,
        refresh = true,
        effectParams,
    } = {}) {
        if (!this.match ||
            typeof this.match.addToVictoryDisplay !== 'function') {
            throw new Error('No se pudo encontrar la zona de victoria de la partida.');
        }
        if (this.match.victoryDisplay?.includes(this)) {
            return;
        }

        if (this.scenarioZone?.currentVillain === this) {
            this.scenarioZone.currentVillain = null;
        }
        const controller = this.controller;
        const wasInPlay = this.isInPlay;
        await this.discard({player, toVictoryDisplay: true});
        if (refresh) {
            await this.match.refresh();
        }
        if (wasInPlay && controller?.isPlayer) {
            await DiscardFromGameEffect.schedulePlayerLimitReconciliation(
                effectParams,
                this.match,
                controller
            );
        }
    }
    async discard({
        player,
        toAdditionalZoneId,
        toVictoryDisplay = false,
        skipWouldDiscardTrigger = false,
        effect,
        effectParams,
        asBoost = false,
    } = {}) {
        if (!toAdditionalZoneId &&
            !toVictoryDisplay &&
            !asBoost &&
            !this.isPlayerCardInEncounterDeck &&
            this.isPlayerCard &&
            this.owner?.deck?.discardPile?.includes(this)) {
            return;
        }

        const scenario = this.match?.scenario;
        if (!toAdditionalZoneId &&
            !toVictoryDisplay &&
            !skipWouldDiscardTrigger &&
            this.match &&
            this.isInPlay) {
            const discardEffect = new DiscardFromGameEffect({
                selectedTarget: this,
                effectType: EFFECT_DISCARD_GAME,
                match: this.match,
            });
            await discardEffect.runEffect({
                ...effectParams,
                match: this.match,
                player: player ?? this.match.initialPlayer,
            });
            return;
        }

        const destinationZone = toAdditionalZoneId ?
            scenario?.getAdditionalZone(toAdditionalZoneId) :
            undefined;
        if (toAdditionalZoneId && !destinationZone) {
            throw new Error(
                `No se pudo encontrar la zona adicional "${toAdditionalZoneId}".`
            );
        }

        const previousZone =
            typeof scenario?.findAdditionalZoneForCard === 'function' ?
                scenario.findAdditionalZoneForCard(this) :
                undefined;
        if (previousZone && previousZone.id === toAdditionalZoneId) {
            return;
        }
        if (previousZone) {
            await scenario.removeFromAdditionalZone(this, {
                player,
                effect,
                refresh: false,
            });
        }

        let encounterDeck;

        if (this.isPlayerCard) {
            const isPlayerCardInEncounterDeck =
                this.isPlayerCardInEncounterDeck;
            if (isPlayerCardInEncounterDeck) {
                encounterDeck = scenario?.deck;
                encounterDeck?.removeCardFromDeck?.(this);
                encounterDeck?.searchDiscard?.(this);
                if (encounterDeck?.knownCards) {
                    encounterDeck.knownCards =
                        encounterDeck.knownCards.filter(card => card !== this);
                }
                (this.match?.players || []).forEach(matchPlayer => {
                    const index = matchPlayer.encounters?.indexOf(this) ?? -1;
                    if (index >= 0) {
                        matchPlayer.encounters.splice(index, 1);
                    }
                });
            }
            if (this.controller) {
                this.controller.gameZone.discard(this);
            }
            if (!toAdditionalZoneId && !toVictoryDisplay) {
                if (isPlayerCardInEncounterDeck && asBoost) {
                    if (!encounterDeck) {
                        throw new Error(
                            `No se pudo encontrar el mazo de Encuentros para descartar "${this.name}" como aumento.`
                        );
                    }
                    await encounterDeck.discard(this, {asBoost: true});
                } else {
                    if (isPlayerCardInEncounterDeck) {
                        this.inEncounterDeck = false;
                        this.isResolvingFromEncounterDeck = false;
                    }
                    await this.owner.deck.discard(this);
                }
            } else if (isPlayerCardInEncounterDeck) {
                this.inEncounterDeck = false;
                this.isResolvingFromEncounterDeck = false;
            }
        } else if (this.isEncounterCard) {
            const wasInPlay = this.isInPlay;
            const extraDeck = !toAdditionalZoneId && wasInPlay && this.isSideScheme &&
                typeof scenario.getExtraDeckForCard === 'function' ?
                scenario.getExtraDeckForCard(this) :
                undefined;
            encounterDeck = extraDeck || scenario.deck;
            const controllerZone = this.controller?.gameZone;
            const discardZone = controllerZone?.cards?.includes(this) ?
                controllerZone :
                this.scenarioZone ??
                this.match.getScenarioZone?.(this.controller) ??
                this.match.scenario.gameZone;

            await discardZone.discard(this);
            if (!toAdditionalZoneId && !toVictoryDisplay) {
                await encounterDeck.discard(this);
            }
        }

        await this.init();

        if (toVictoryDisplay) {
            this.match.addToVictoryDisplay(this);
        } else if (toAdditionalZoneId) {
            await scenario.addToAdditionalZone(toAdditionalZoneId, this, {
                player: player ?? this.match.initialPlayer,
                effect,
            });
        } else if (previousZone) {
            await this.match.refresh();
        }

        if (encounterDeck?.discardPile.includes(this)) {
            await encounterDeck.refresh();
        }
    }
    endTriggers(force) {
        if (force) {
            this.triggers = {};
        } else {
            this.triggers = Object.keys(this.triggers).reduce((typeRet, typeKey) => {
                const priority = this.triggers[typeKey];

                const _priority = Object.keys(priority).reduce((priorityRet, priorityKey) => {
                    const triggers = priority[priorityKey];

                    const triggersRet = triggers.filter(trigger =>
                        trigger.keepTriggering || trigger.ability?.lasting);

                    if (triggersRet.length) {
                        priorityRet[priorityKey] = triggersRet;
                    }

                    return priorityRet;
                }, {});

                if (Object.keys(_priority).length) {
                    typeRet[typeKey] = _priority;
                }

                return typeRet;
            }, {});
        }

        if (!Object.keys(this.triggers).length) {
            delete this.match.triggerCards[this.id];
        }
    }
    removeLastingTriggers(lasting) {
        Object.keys(this.triggers).forEach(type => {
            const priorities = this.triggers[type];

            Object.keys(priorities).forEach(priority => {
                const remaining = priorities[priority]
                    .filter(trigger => trigger.ability?.lasting !== lasting);

                if (remaining.length) {
                    priorities[priority] = remaining;
                } else {
                    delete priorities[priority];
                }
            });

            if (!Object.keys(priorities).length) {
                delete this.triggers[type];
            }
        });

        if (!Object.keys(this.triggers).length) {
            delete this.match.triggerCards[this.id];
        }
    }
    setExhausted(exhausted) {
        const card = this.parent?.sides?.includes(this) ? this.parent : this;

        card.exhausted = exhausted;
        card.sides.forEach(side => {
            side.exhausted = exhausted;
        });
    }
    exhaust() {
        this.setExhausted(true);
    }
    flip(params) {
        const effect = new FlipEffect({
            selectedTarget: this,
            formTarget: TARGET_SIDE,
            match: this.match,
        });

        return effect.runEffect({
            ...params,
            card: this,
        });
    }
    getAbilitiesType(type, params = {}) {
        return this.promisesSequentialFilter(this.abilities, ability => {
            switch (type) {
                case ABILITY_ACTION:
                    if (!ability.isAction) {
                        return false;
                    }
                    break;
                default:
                    return false;
            }

            return ability.canRun({
                ...params,
                player: this.owner,
            });
        });
    }
    getCard(cardId) {
        if (this.id === cardId) {
            return this;
        }

        return this.getAttachedCards().find(card => card.id === cardId);
    }
    hasResourceGenerators(cardToPay, resourceType) {
        return this.promisesSequentialSome(this.abilities, ability => {
            if (ability.isResource) {
                return ability.canRun({
                    player: this.controller,
                    card: this,
                    cardToPay,
                    resourceType,
                });
            }

            return false;
        });
    }
    async init() {
        if (this.attachedTo) {
            await this.attachedTo.removeAttached(this);
        }

        if (this.engaged) {
            this.engaged.removeEngaged(this);
        }

        await this.discardCardsUnder();
        await this.removeAttached();

        this.reset();
    }
    async flipToSide(sideIndex, params) {
        const previousName = this.name;
        const nextSide = this.sides[sideIndex];
        const wasInPlay = this.isInPlay;

        if (!nextSide) {
            throw new Error(`Side ${sideIndex} does not exist on card ${this.id}.`);
        }

        this.endTriggers();
        this.selectedSide = sideIndex;

        if (previousName !== this.name && this.isEncounterCard && wasInPlay) {
            if (!this.sameCard) {
                await this.discardCardsUnder();
                await this.removeAttached();
                this.reset();
                if (this.isCharacter) {
                    this.damage = 0;
                    this.stunned = 0;
                    this.confused = 0;
                    this.tough = 0;
                    this.modifyHitPoints = 0;
                    this.modifyAttack = 0;
                    this.modifyScheme = 0;
                    this.modifyThwart = 0;
                }
                this.accelerationTokens = 0;
            } else if (!params.reveal) {
                await this.initTriggers(params);
            }
            await this.refresh();

            if (params.reveal) {
                await params.reveal(this);
            }
            return;
        }

        await this.initTriggers(params);
        await this.refresh();
    }
    addAccelerationToken(count = 1) {
        this.accelerationTokens += count;
    }
    initAbilities() {
        const {abilities, boostAbility} = this;

        if (abilities) {
            abilities.forEach(ability => {
                ability.card = this;
            });
        }

        if (boostAbility) {
            boostAbility.card = this;
        }
    }
    hasAbilityTrigger(ability) {
        return Object.values(this.triggers).some(triggersByPriority =>
            Object.values(triggersByPriority).some(triggers =>
                triggers.some(trigger => trigger.ability === ability)
            )
        );
    }
    initTriggers(params, {
        workInHandOnly = false,
        workBeforeEnterPlayOnly = false,
    } = {}) {
        const abilities = this.currentSide.abilities.filter(ability =>
            (!workInHandOnly || ability.workInHand) &&
            (!workBeforeEnterPlayOnly || ability.workBeforeEnterPlay) &&
            !this.hasAbilityTrigger(ability));

        return this.promisesSequential(abilities, async ability => {
            await ability.initTriggers(this, params);
        });
    }
    placeCounters(counters) {
        if (this.counters === undefined) {
            this.counters = 0;
        }
        this.counters += counters;

        return counters;
    }
    canRemoveThreat() {
        return this.threat > 0;
    }
    placeThreat(threat) {
        this.threat += threat > 0 ? threat : 0;
    }
    removeThreat(threat) {
        this.threat = Math.max(0, this.threat - threat);
    }
    placeDamage(damage) {
        this.damage += damage;

        return damage;
    }
    ready() {
        this.setExhausted(false);
    }
    async remove({effectParams} = {}) {
        const controller = this.controller;
        const wasInPlay = this.isInPlay;
        this.controller.gameZone.remove(this);
        this.owner.gameZone.remove(this);

        this.match.removeCard(this);

        await this.init();
        if (wasInPlay && controller?.isPlayer) {
            await DiscardFromGameEffect.schedulePlayerLimitReconciliation(
                effectParams,
                this.match,
                controller
            );
        }
    }
    async removeAttached(card) {
        if (card) {
            const index = this.attached.indexOf(card);
            if (index > -1) {
                this.attached.splice(index, 1);
            }
        } else {
            await this.promisesSequential(this.attached, async attached => {
                attached.attachedTo = undefined;
                await attached.discard();
            });

            this.attached = [];
        }
    }
    removeDamage(damage) {
        let heal;

        if (damage > this.damage) {
            heal = this.damage;
        } else {
            heal = damage;
        }

        this.damage -= heal;

        return heal;
    }
    async removeFaceDown() {
        const playerDecks = new Set();

        await this.promisesSequential(this.faceDown, async facedown => {
            const {card} = facedown;

            if (card.isPlayerCard && !card.controller) {
                const deck = card.owner?.deck;
                if (!deck) {
                    throw new Error('A facedown player card has no owner deck.');
                }

                await card.init();
                await deck.discard(card);
                playerDecks.add(deck);
            } else {
                await facedown.discard();
            }
        });

        this.faceDown = [];

        await this.promisesSequential([...playerDecks], deck => deck.refresh());
    }
    async removeTuckedCards() {
        const tuckedCards = this.tuckedCards;
        const playerDecks = new Set();
        this.tuckedCards = [];

        await this.promisesSequential(tuckedCards, async card => {
            if (card.isPlayerCard) {
                const deck = card.owner?.deck;
                if (!deck) {
                    throw new Error('A tucked player card has no owner deck.');
                }

                await card.init();
                await deck.discard(card);
                playerDecks.add(deck);
            } else if (card.isEncounterCard) {
                await card.discard();
            } else {
                throw new Error(`Cannot discard tucked card "${card.name}".`);
            }
        });

        await this.promisesSequential([...playerDecks], deck => deck.refresh());
    }
    async discardCardsUnder() {
        await this.removeFaceDown();
        await this.removeTuckedCards();
    }
    removeCounters(count) {
        this.counters -= count;
    }
    reset() {
        this.damage = 0;
        this.counters = undefined;
        this.threat = 0;
        this.printedTextBlank = false;
        this.perilPlayer = undefined;
        this.setExhausted(false);
        this.attachedTo = undefined;
        this.accelerationTokens = 0;
        this.controller = undefined;
        this.canceled = undefined;
    }
    resolveAbility(params) {
        const {currentSide: {abilities}} = this;

        const {abilityIndex} = params;
        const ability = abilities[abilityIndex];

        if (ability &&
            (ability.isAction || ability.isBasic)) {
            return ability.resolveAbility({
                ...params,
                card: this
            });
        }
    }
    async resolveBoost(params) {
        if (this.card.boostAbility) {
            await this.card.boostAbility.resolveAbility({
                ...params,
                card: this
            });
        }
        return this.card.boost || 0;
    }
    resolveResourceAbility() {
        const ability = this.abilities.find(_ability => _ability.isResource);

        return ability.resolveAbility(arguments[0]);
    }
    returnFaceDown(faceDown) {
        if (faceDown === undefined) {
            this.faceDown.forEach(f => {
                this.returnFaceDown(f);
            });
        } else {
            faceDown.owner.hand.addCards([faceDown.card]);
            const index = this.faceDown.indexOf(faceDown);
            if (index > -1) {
                this.faceDown.splice(index, 1);
            }
        }
    }
    setup() {
        if (this.sides.length) {
            return this.currentSide.setup(arguments[0]);
        }
        const ability = this.abilities.find(_ability => _ability.isSetup);

        if (ability) {
            return ability.resolveAbility(arguments[0]);
        }
    }
    toObj() {
        if (this.sides.length) {
            const threat = this.currentSide.threat ?? this.threat;

            return {
                ...this.currentSide.toObj(arguments[0]),
                permanent: this.permanent,
                attached: this.getAttachedCards().map(card =>
                    card.toObj(arguments[0])),
                counters: this.currentSide.counters ?? this.counters,
                ...(threat > 0 ? {threat} : {}),
                faceDown: this.faceDown.map(faceDown => faceDown.toObj(arguments[0])),
                tuckedCards: this.tuckedCards.map(card => card.toObj(arguments[0])),
            };
        }

        const {
            id,
            abilities,
            accelerationTokens,
            faceDown,
            boost,
            card,
            cost,
            counters,
            damage,
            exhausted,
            parent,
            isAttached,
            isAlly,
            isEnvironment,
            isObligation,
            isResource,
            isSideScheme,
            isSupport,
            isUpgrade,
            printedTextBlank,
            threat,
            tuckedCards,
        } = this;

        return {
            ...card.toObj(arguments[0]),
            id,
            parentId: parent?.id,
            cost,
            counters,
            ...(threat > 0 ? {threat} : {}),
            exhausted,
            damage,
            boost,
            accelerationTokens,
            isAttached,
            isAlly,
            isEnvironment,
            isObligation,
            isResource,
            isSideScheme,
            isSupport,
            isUpgrade,
            permanent: this.permanent,
            printedTextBlank,
            attached: this.getAttachedCards().map(attached =>
                attached.toObj(arguments[0])),
            faceDown: faceDown.map(_facedown => _facedown.toObj(arguments[0])),
            tuckedCards: tuckedCards.map(_tuckedCard => _tuckedCard.toObj(arguments[0])),
            abilities: abilities.map((ability, index) => ({
                ...ability.toObj(arguments[0]),
                index,
            })),
        };
    }
    getAttachedCards() {
        const attached = new Set([
            ...(this.parent?.attached ?? []),
            ...(this.attached ?? []),
            ...this.sides.flatMap(side => side.attached ?? []),
        ]);

        return [...attached];
    }
    async getAbilityAvailability(player) {
        const attached = await Promise.all(this.getAttachedCards().map(card =>
            card.toObjWithAbilityAvailability(player)));
        const abilities = await getAbilitiesWithAvailability(this, player);

        return {
            attached,
            abilities,
            playable: abilities.some(ability =>
                (ability.isAction || ability.isBasic) && !ability.disable),
        };
    }
    async toObjWithAbilityAvailability(player) {
        const abilityAvailability = await this.getAbilityAvailability(player);
        const tuckedCards = await Promise.all(this.tuckedCards.map(async card => {
            const source = player && getPlayerCardPlayFromLocation(
                card,
                card.card.playFrom,
                player
            );
            const playable = Boolean(
                source &&
                canPlayCardDuringTurn(card, player) &&
                card.isPlayerCard &&
                await card.canPlay({
                    player,
                    abilityType: ABILITY_ACTION,
                    checkOnly: true,
                    checkPlayRestrictions: true,
                })
            );

            return {
                ...card.toObj({player}),
                playable,
            };
        }));

        return {
            ...this.toObj(),
            ...abilityAvailability,
            tuckedCards,
        };
    }
}
