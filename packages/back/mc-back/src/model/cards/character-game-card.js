import {AttackBasicAbility} from '../../abilities/basic/attack-basic-ability.js';
import {RecoveryBasicAbility} from '../../abilities/basic/recovery-basic-ability.js';
import {ThwartBasicAbility} from '../../abilities/basic/thwart-basic-ability.js';
import {QuickstrikeAbility} from '../../abilities/misc/quickstrike-ability.js';
import {REFRESH_EVENTS} from 'mc-endpoints';
import {
    STATUS_NONE,
    STATUS_STALWART,
    STATUS_STEADY,
    KEYWORD_GUARD,
    KEYWORD_RETALIATE,
    KEYWORD_STALWART,
    KEYWORD_TOUGHNESS,
    KEYWORD_VILLAINOUS,
    TRIGGER_CHARACTER_GET_KEYWORD,
} from 'mc-shared';
import {Calc} from '../../engine/calc.js';
import {checkCondition} from '../../engine/utils.js';

import {GameCard} from './game-card.js';
import {GetAttackEffect} from '../../effects/get-attack-effect.js';
import {GetSchemeEffect} from '../../effects/get-scheme-effect.js';
import {
    GetattackConsequentialEffect
} from '../../effects/get-attack-consequencial-effect.js';
import {GetDefenseEffect} from '../../effects/get-defense-effect.js';
import {GetKeywordEffect} from '../../effects/get-keyword-effect.js';
import {GetHitPointsEffect} from '../../effects/get-hit-points-effect.js';
import {GetRecoveryEffect} from '../../effects/get-recovery-effect.js';
import {GetRetaliateEffect} from '../../effects/get-retaliate-effect.js';
import {GetTraitsEffect} from '../../effects/get-traits-effect.js';
import {GetThwartEffect} from '../../effects/get-thwart-effect.js';

export class CharacterGameCard extends GameCard {
    constructor({
// GameCard
        card: _card, index: _index, owner: _owner, sides: _sides = [], abilities: _abilities = [],
    }) {
        super(arguments[0]);

        this.damage = 0;
        this._stunned = 0;
        this._confused = 0;
        this._tough = 0;

        this.modifyHitPoints = 0;
        this.modifyAttack = 0;
        this.modifyDefense = 0;
        this.modifyScheme = 0;
        this.modifyThwart = 0;
        this.extraTraits = [];
        this.traitModifiers = [];

        this.engaged = null;

        if (this.isFriendFront) {
            if (!this.abilities) {
                this.abilities = [];
            }
            this.abilities.unshift(new AttackBasicAbility({
                card: this,
                name: 'Ataque',
                match: this.match,
            }));
            this.abilities.unshift(new ThwartBasicAbility({
                card: this,
                name: 'Intervención',
                match: this.match,
            }));
        }
        if (this.isAlterEgo) {
            if (!this.abilities) {
                this.abilities = [];
            }
            this.abilities.unshift(new RecoveryBasicAbility({
                card: this,
                name: 'Recuperación',
                match: this.match,
            }));
        }
        if (this.quickStrike) {
            if (!this.abilities) {
                this.abilities = [];
            }
            this.abilities.unshift(new QuickstrikeAbility({
                card: this,
                match: this.match,
            }));
        }
    }

    get attack() {
        const card = this.currentSide?.card ?? this.card;
        let attack = card.attack;

        if (attack instanceof Object) {
            const calc = new Calc(attack);
            attack = calc.calculate({
                card: this,
                match: this.match,
            });
        }

        this.attached.forEach(card => {
            if (card.card.attack) {
                attack += card.card.attack;
            }
        });

        if (Number.isFinite(attack)) {
            attack += this.modifyAttack;
        }

        return attack;
    }
    get attackConsequential() {
        const card = this.currentSide?.card ?? this.card;

        return card.attackConsequential ?? 0;
    }
    get canHeal() {
        return !!this.damage;
    }
    get confused() {
        return this._confused;
    }
    set confused(confused) {
        this._confused = confused;

        if (this.parent && this.parent.confused !== confused) {
            this.parent.confused = confused;
        }
        if (this.sides.length) {
            this.sides.forEach(side => {
                if (side.confused !== confused) {
                    side.confused = confused;
                }
            });
        }
    }
    get defense() {
        const card = this.currentSide?.card ?? this.card;
        let defense = card.defense;

        if (defense instanceof Object) {
            const calc = new Calc(defense);
            defense = calc.calculate({
                card: this,
                match: this.match,
            });
        }

        if (Number.isFinite(defense)) {
            defense += this.modifyDefense;
        }

        return defense;
    }
    get gameZone() {
        if (this.isVillain) {
            return this.scenarioZone;
        } else if (this.isMinion) {
            return this.engaged.gameZone;
        } else if (this.isAlly) {
            return this.controller.gameZone;
        }
    }
    get guard() {
        return this.getKeyword(KEYWORD_GUARD);
    }
    get retaliate() {
        return this.attached.reduce(
            (total, attachment) => total + attachment.card.retaliate,
            this.getKeyword(KEYWORD_RETALIATE)
        );
    }
    get hitPoints() {
        if (this.sides.length) {
            return this.currentSide.hitPoints + this.modifyHitPoints;
        }
        return this.card.hitPoints + this.modifyHitPoints;
    }
    async getHitPoints({player: effectPlayer} = {}) {
        const {owner} = this;

        if (owner && owner.isPlayer && this.isSuperhero) {
            return owner.getHitPoints();
        }
        const getHitPointsEffect = new GetHitPointsEffect({
            selectedTarget: this,
            match: this.match,
        });
        const player = effectPlayer || (this.controller?.isPlayer ?
            this.controller :
            this.match.initialPlayer);

        await getHitPointsEffect.runEffect({
            player,
        });

        return getHitPointsEffect.hitPoints;
    }
    async getAttackValue(params) {
        const getAttackEffect = new GetAttackEffect({
            selectedTarget: this,
            match: this.match,
        });

        await getAttackEffect.runEffect(params);

        return getAttackEffect.attack;
    }
    async getSchemeValue(params) {
        const getSchemeEffect = new GetSchemeEffect({
            selectedTarget: this,
            match: this.match,
        });

        await getSchemeEffect.runEffect(params);

        return getSchemeEffect.scheme;
    }
    async getattackConsequentialValue(params) {
        const getattackConsequentialEffect = new GetattackConsequentialEffect({
            selectedTarget: this,
            match: this.match,
        });

        await getattackConsequentialEffect.runEffect(params);

        return getattackConsequentialEffect.attackConsequential;
    }
    async getDefenseValue(params) {
        const getDefenseEffect = new GetDefenseEffect({
            selectedTarget: this,
            match: this.match,
        });

        await getDefenseEffect.runEffect(params);

        return getDefenseEffect.defense;
    }
    async getThwartValue(params) {
        const getThwartEffect = new GetThwartEffect({
            selectedTarget: this,
            match: this.match,
        });

        await getThwartEffect.runEffect(params);

        return getThwartEffect.thwart;
    }
    async getRecoveryValue(params = {}) {
        const getRecoveryEffect = new GetRecoveryEffect({
            selectedTarget: this.currentSide,
            match: this.match,
        });
        const player = params.player ||
            (this.controller?.isPlayer ? this.controller : this.match.initialPlayer);

        if (!player) {
            throw new Error(`Character ${this.id} has no player for recovery calculation.`);
        }

        await getRecoveryEffect.runEffect({
            ...params,
            card: this,
            player,
        });

        return getRecoveryEffect.recovery;
    }
    async getRetaliateValue(params = {}) {
        const player = this.controller?.isPlayer ? this.controller :
            this.owner?.isPlayer ? this.owner :
                params.player ?? this.match?.initialPlayer;
        if (!player) {
            if (!this.isSuperhero) {
                return this.retaliate;
            }

            throw new Error(`Character ${this.id} has no player for Retaliate calculation.`);
        }

        const getRetaliateEffect = new GetRetaliateEffect({
            selectedTarget: this,
            match: this.match,
        });

        await getRetaliateEffect.runEffect({
            ...params,
            card: this,
            player,
        });

        return getRetaliateEffect.retaliate;
    }
    async getKeywordValue(name, params = {}) {
        if (!this.match && !params.match) {
            return this.getKeyword(name);
        }

        if (!this.keywordCalculations) {
            this.keywordCalculations = new Set();
        }
        if (this.keywordCalculations.has(name)) {
            return this.getKeyword(name);
        }

        const match = this.match ?? params.match;
        const player = params.player ??
            (this.engaged?.isPlayer ? this.engaged : undefined) ??
            (this.controller?.isPlayer ? this.controller : undefined) ??
            (this.owner?.isPlayer ? this.owner : undefined) ??
            match.initialPlayer;
        if (!player) {
            throw new Error(
                `Keyword ${name} on character ${this.id} requires a player context.`
            );
        }

        this.keywordCalculations.add(name);
        try {
            const effect = new GetKeywordEffect({
                keyword: name,
                match,
                selectedTarget: this,
            });
            await effect.runEffect({
                ...params,
                card: this,
                match,
                player,
            });

            return effect.value;
        } finally {
            this.keywordCalculations.delete(name);
        }
    }
    async getExtraKeywords({player, card = this.toObj()} = {}) {
        const retaliate = await this.getRetaliateValue({player});
        const printedRetaliate = this.currentSide.card.retaliate ?? 0;
        const extraKeywords = (card.extraKeywords || [])
            .filter(({name}) => name !== KEYWORD_RETALIATE);
        if (!printedRetaliate && retaliate > 0) {
            extraKeywords.push({name: KEYWORD_RETALIATE, value: retaliate});
        }

        const keywordNames = new Set(
            (this.keywordModifiers || []).flatMap(({keyword}) =>
                Object.keys(keyword || {}))
        );
        for (const source of this.match?.inPlayCards || []) {
            for (const ability of source.abilities || []) {
                const triggers = Array.isArray(ability.trigger) ?
                    ability.trigger :
                    [ability.trigger];
                if (triggers.includes(TRIGGER_CHARACTER_GET_KEYWORD)) {
                    Object.keys(ability.effect?.keyword || {})
                        .forEach(name => keywordNames.add(name));
                }
            }
        }

        const displayedKeywordNames = new Set(extraKeywords.map(({name}) => name));
        for (const name of keywordNames) {
            if (name === KEYWORD_RETALIATE || displayedKeywordNames.has(name)) {
                continue;
            }

            const value = await this.getKeywordValue(name, {player});
            const printedValue = this.currentSide.card[name] ??
                this.currentSide.card.keywords?.[name];
            if (!printedValue && (typeof value === 'number' ? value > 0 : value)) {
                extraKeywords.push({name, value});
                displayedKeywordNames.add(name);
            }
        }

        return extraKeywords;
    }
    get isConfused() {
        switch (this.statusAvailable) {
            case STATUS_STEADY:
                return this.confused === 2;
            case STATUS_STALWART:
                return false;
            case STATUS_NONE:
                return this.confused === 1;
        }
    }
    get isNemesis() {
        const card = this.currentSide?.card ?? this.card;

        return card.nemesis;
    }
    get isStunned() {
        switch (this.statusAvailable) {
            case STATUS_STEADY:
                return this.stunned === 2;
            case STATUS_STALWART:
                return false;
            case STATUS_NONE:
                return this.stunned === 1;
        }
    }
    getKeyword(name) {
        const value = super.getKeyword(name);

        if (name === KEYWORD_STALWART && value) {
            if (this.stunned) {
                this.removeStunned();
            }
            if (this.confused) {
                this.removeConfused();
            }
        }

        return value;
    }
    get isTough() {
        return this.tough > 0;
    }
    get life() {
        return Math.max(0, this.hitPoints - this.damage);
    }
    async getLife() {
        const hitPoints = await this.getHitPoints();

        return Math.max(0, hitPoints - this.damage);
    }
    get recovery() {
        const card = this.currentSide?.card ?? this.card;
        let recovery = card.recovery;

        if (recovery instanceof Object) {
            const calc = new Calc(recovery);
            recovery = calc.calculate({
                card: this,
                match: this.match,
            });
        }

        return recovery;
    }
    get scheme() {
        const card = this.sides.length ? this.currentSide : this.card;
        let scheme = card.scheme;

        if (scheme instanceof Object) {
            const calc = new Calc(scheme);
            scheme = calc.calculate({
                card: this,
                match: this.match,
            });
        }

        if (Number.isFinite(scheme)) {
            const modifyScheme = this.sides.length ?
                this.currentSide.modifyScheme :
                this.modifyScheme;
            scheme += modifyScheme ?? 0;

            this.attached.forEach(attachment => {
                let attachedScheme = attachment.card.scheme;
                if (attachedScheme instanceof Object) {
                    const calc = new Calc(attachedScheme);
                    attachedScheme = calc.calculate({
                        card: attachment,
                        match: this.match,
                    });
                }

                if (Number.isFinite(attachedScheme)) {
                    scheme += attachedScheme;
                }
            });
        }

        return scheme;
    }
    get statusAvailable() {
        if (this.getKeyword(KEYWORD_STALWART)) {
            return STATUS_STALWART;
        }

        if (this.sides.length) {
            return this.currentSide.card.statusAvailable;
        }

        return this.card.statusAvailable;
    }
    get stunned() {
        return this._stunned;
    }
    set stunned(stunned) {
        this._stunned = stunned;

        if (this.parent && this.parent.stunned !== stunned) {
            this.parent.stunned = stunned;
        }
        if (this.sides.length) {
            this.sides.forEach(side => {
                if (side.stunned !== stunned) {
                    side.stunned = stunned;
                }
            });
        }
    }
    get traits() {
        let traits = this.card?.traits || [];
        if (this.sides.length) {
            traits = this.currentSide.traits || [];
        }
        const conditionalTraits = this.traitModifiers
            .filter(({source, lasting, modifierCondition}) => {
                const isActive = lasting ?
                    source?.match?.lasting?.includes(source) :
                    source?.isInPlay;

                return isActive && checkCondition({
                    card: this,
                    player: this.engaged,
                    target: this,
                }, modifierCondition);
            })
            .map(({trait}) => trait)
            .filter(trait =>
                !traits.includes(trait) && !this.extraTraits.includes(trait));

        return [...traits, ...this.extraTraits, ...conditionalTraits];
    }
    addTraitModifier(
        source,
        ability,
        trait,
        modifierCondition,
        lasting
    ) {
        const existing = this.traitModifiers.find(modifier =>
            modifier.source === source &&
            modifier.ability === ability &&
            modifier.trait === trait &&
            modifier.lasting === lasting &&
            modifier.modifierCondition === modifierCondition);
        if (existing) {
            return false;
        }

        this.traitModifiers.push({
            source,
            ability,
            trait,
            lasting,
            modifierCondition,
        });

        return true;
    }
    get extraKeywords() {
        const printedCard = this.sides.length ?
            this.currentSide.card :
            this.card;
        const keywordModifiers = [
            ...(this.keywordModifiers || []),
            ...(this.sides.length ? this.currentSide.keywordModifiers || [] : []),
        ];
        const keywordNames = new Set(keywordModifiers.flatMap(({keyword}) =>
            Object.keys(keyword || {})
        ));

        if ((this.attached || []).some(({card}) => card.retaliate > 0)) {
            keywordNames.add(KEYWORD_RETALIATE);
        }

        return [...keywordNames].flatMap(name => {
            const printedValue = printedCard[name] ?? printedCard.keywords?.[name];
            if (printedValue) {
                return [];
            }

            const value = name === KEYWORD_RETALIATE ?
                this.retaliate :
                this.getKeyword(name);
            if (typeof value === 'number' ? value <= 0 : !value) {
                return [];
            }

            return [{name, value}];
        });
    }
    get thwart() {
        const card = this.currentSide?.card ?? this.card;
        let thwart = card.thwart;

        if (thwart instanceof Object) {
            const calc = new Calc(thwart);
            thwart = calc.calculate({
                card: this,
                match: this.match,
            });
        }

        if (Number.isFinite(thwart)) {
            thwart += this.modifyThwart;
        }

        return thwart;
    }
    get thwartConsequential() {
        const card = this.currentSide?.card ?? this.card;

        return card.thwartConsequential;
    }
    get tough() {
        return this._tough;
    }
    set tough(tough) {
        this._tough = tough;

        if (this.parent && this.parent.tough !== tough) {
            this.parent.tough = tough;
        }
        if (this.sides.length) {
            this.sides.forEach(side => {
                if (side.tough !== tough) {
                    side.tough = tough;
                }
            });
        }
    }
    get toughness() {
        return this.getKeyword(KEYWORD_TOUGHNESS);
    }
    get villainous() {
        return this.getKeyword(KEYWORD_VILLAINOUS);
    }
    canBeAttacked(player) {
        return ((this.isVillain && !player?.hasGuard) ||
            this.isMinion);
    }
    confuse() {
        if (this.statusAvailable !== STATUS_STALWART &&
            !this.isConfused) {
            if (this.isInPlay) {
                this.confused++;

                return this.confused;
            }
        }

        return 0;
    }
    async init() {
        await super.init();
        this.stunned = 0;
        this.confused = 0;
        this.tough = 0;
    }
    async defeat(player, {
        defeatAnnounced = false,
        effectParams,
    } = {}) {
        if (this.isVillain) {
            await this.moveAttachedVictoryCardsToVictoryDisplay({
                player,
                refresh: false,
                effectParams,
            });
            await this.match.scenario.selectVillain(player, this, {defeatAnnounced});
            if (this.hasVictory) {
                await this.moveToVictoryDisplay({
                    player,
                    refresh: false,
                    effectParams,
                });
            }
        } else if (this.isSuperhero) {
            this.stunned = 0;
            this.confused = 0;
            this.tough = 0;

            await this.owner.defeat();
        } else {
            this.stunned = 0;
            this.confused = 0;
            this.tough = 0;

            await super.defeat(player, {effectParams});
        }
    }
    healDamage(damage) {
        return this.removeDamage(damage);
    }
    removeConfused(count = 0) {
        if (count) {
            this.confused -= count;
        } else {
            this.confused = 0;
        }
    }
    removeStunned(count = 0) {
        if (count) {
            this.stunned -= count;
        } else {
            this.stunned = 0;
        }
    }
    removeTough(count = 0) {
        if (count) {
            this.tough -= count;
        } else {
            this.tough = 0;
        }
    }
    setTough() {
        const card = this.currentSide?.card ?? this.card;

        if (this.tough < card.maxTough) {
            if (this.isInPlay) {
                this.tough++;
            }
        }
    }
    stun() {
        if (this.statusAvailable !== STATUS_STALWART &&
            !this.isStunned) {
            if (this.isInPlay) {
                this.stunned++;

                return this.stunned;
            }
        }

        return 0;
    }
    async getEffectiveStats({
        attack: attackOverride,
        scheme: schemeOverride,
        player: effectPlayer,
    } = {}) {
        const {controller, match} = this;
        const engagedPlayer = this.isMinion && this.engaged?.isPlayer ?
            this.engaged :
            undefined;
        const player = engagedPlayer ??
            effectPlayer ??
            (controller?.isPlayer ?
                controller :
                match.initialPlayer || controller);

        if (!player) {
            throw new Error(`Character ${this.id} has no player for stat calculation.`);
        }

        const params = {
            player,
            card: this,
        };
        const attack = Number.isFinite(this.attack) ?
            (Number.isFinite(attackOverride) ?
                attackOverride :
                await this.getAttackValue(params)) :
            this.attack;
        const scheme = Number.isFinite(this.scheme) ?
            (Number.isFinite(schemeOverride) ?
                schemeOverride :
                await this.getSchemeValue(params)) :
            this.scheme;
        const thwart = Number.isFinite(this.thwart) ?
            await this.getThwartValue(params) :
            this.thwart;
        const defense = Number.isFinite(this.defense) ?
            await this.getDefenseValue(params) :
            this.defense;
        const hitPoints = await this.getHitPoints({player});
        const recovery = this.isAlterEgo ?
            await this.getRecoveryValue(params) :
            this.recovery;

        return {
            attack,
            scheme,
            thwart,
            defense,
            hitPoints,
            life: Math.max(0, hitPoints - this.damage),
            recovery,
        };
    }
    async getEffectiveTraits({player} = {}) {
        const traitPlayer = this.controller ?? player ?? this.match?.initialPlayer;

        if (!traitPlayer) {
            throw new Error(`Character ${this.id} has no controller for trait calculation.`);
        }

        const getTraitsEffect = new GetTraitsEffect({
            selectedTarget: this.currentSide,
            match: this.match,
        });
        await getTraitsEffect.runEffect({player: traitPlayer});

        return getTraitsEffect.traits;
    }
    async refresh() {
        const {controller, match} = this;
        const player = controller?.isPlayer ? controller : match.initialPlayer;
        const card = await this.toObjWithAbilityAvailability(player);

        match.mc.mcSocket.send(
            match.name,
            REFRESH_EVENTS[this.objectToRefresh],
            GameCard.getRefreshPayload(this, card),
        );
    }
    async toObjWithAbilityAvailability(player) {
        const abilityAvailability = await this.getAbilityAvailability(player);
        const stats = await this.getEffectiveStats({player});
        const effectiveTraits = this.controller || player || this.match?.initialPlayer ?
            await this.getEffectiveTraits({player}) :
            [];
        const card = this.toObj();
        const printedTraits = this.currentSide.card.traits || [];
        const extraTraits = [...new Set([
            ...(card.extraTraits || []),
            ...effectiveTraits,
        ])].filter(trait => !printedTraits.includes(trait));
        const extraKeywords = await this.getExtraKeywords({player, card});

        return {
            ...card,
            ...abilityAvailability,
            ...stats,
            extraTraits,
            extraKeywords,
        };
    }
    toObj() {
        const {
            hitPoints,
            life,
            attack,
            thwart,
            defense,
            recovery,
            scheme,
            extraTraits: ownExtraTraits,
            stunned,
            confused,
            tough,
        } = this;
        const extraTraits = this.sides.length ?
            [...this.currentSide.extraTraits, ...ownExtraTraits] :
            ownExtraTraits;

        return {
            ...super.toObj(arguments[0]),
            hitPoints,
            life,
            attack,
            thwart,
            defense,
            recovery,
            scheme,
            extraTraits: [...new Set(extraTraits)],
            extraKeywords: this.extraKeywords,
            statusCards: {
                stunned,
                confused,
                tough,
            }
        };
    }
}