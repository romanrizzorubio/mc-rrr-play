import {
    DAMAGE_TYPE_DIRECT,
    KEYWORD_OVERKILL,
    KEYWORD_PIERCING,
    KEYWORD_RANGED,
} from 'mc-shared';

export const AttackEffect = BaseEffect => class extends BaseEffect {
    constructor(params) {
        super(params);

        this.baseDamageType = params?.damageType ?? DAMAGE_TYPE_DIRECT;
        this.damageType = this.baseDamageType;
        this.isAttackDamageOnly = params?.isAttackDamageOnly ?? false;
        this.attackKeywordModifiers = [];
        this.usedAttackKeywords = new Set();
        this.temporaryAttackKeywords = new Map();
    }
    get isActivation() {
        return !this.isAttackDamageOnly && super.isActivation;
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.resetAttackModifierData();
    }
    resetAttackModifierData() {
        this.damageType = this.baseDamageType;
        this.temporaryAttackKeywords?.forEach((value, keyword) => {
            this.keywords[keyword] = value;
        });
        this.temporaryAttackKeywords = new Map();
        this.attackKeywordModifiers = [];
        this.usedAttackKeywords.clear();
    }
    setTemporaryAttackKeywords(keywords) {
        this.temporaryAttackKeywords ??= new Map();
        Object.entries(keywords).forEach(([keyword, value]) => {
            if (!this.temporaryAttackKeywords.has(keyword)) {
                this.temporaryAttackKeywords.set(keyword, this.keywords[keyword]);
            }
            this.keywords[keyword] = value;
        });
    }
    get overkill() {
        return this.getAttackKeyword(KEYWORD_OVERKILL);
    }
    get piercing() {
        return this.getAttackKeyword(KEYWORD_PIERCING);
    }
    get ranged() {
        return this.getAttackKeyword(KEYWORD_RANGED);
    }
    getAttackKeyword(name) {
        const value = this.attackKeywordModifiers.reduce((current, modifier) => {
            const {source, ability, keyword, lasting} = modifier;
            const sourceIsActive = lasting ?
                source?.match?.lasting?.includes(source) :
                source?.isInPlay === true &&
                    (!ability ||
                        typeof source.hasAbilityTrigger !== 'function' ||
                        source.hasAbilityTrigger(ability));
            if (!sourceIsActive) {
                return current;
            }

            const addedValue = keyword[name];
            if (typeof addedValue === 'number') {
                return (Number(current) || 0) + addedValue;
            }

            return Boolean(current || addedValue);
        }, this.keywords?.[name] ?? false);

        const activationEffect = this._activation?.effect;
        if (this.isAttack &&
            activationEffect &&
            activationEffect !== this &&
            activationEffect.isAttack &&
            typeof activationEffect.getAttackKeyword === 'function') {
            return Boolean(value || activationEffect.getAttackKeyword(name));
        }

        return value;
    }
    addAttackKeywordModifier(source, ability, keyword, lasting = false) {
        const sourceIsActive = lasting ?
            source?.match?.lasting?.includes(source) :
            source?.isInPlay === true &&
                (!ability ||
                    typeof source.hasAbilityTrigger !== 'function' ||
                    source.hasAbilityTrigger(ability));
        if (!sourceIsActive) {
            return false;
        }

        const modifier = this.attackKeywordModifiers.find(existing =>
            existing.source === source &&
            existing.ability === ability &&
            existing.lasting === lasting);

        if (modifier) {
            modifier.keyword = {
                ...modifier.keyword,
                ...keyword,
            };
        } else {
            this.attackKeywordModifiers.push({
                source,
                ability,
                keyword: {...keyword},
                lasting,
            });
        }

        return true;
    }
    markAttackKeywordUsed(keyword) {
        this.usedAttackKeywords.add(keyword);
    }
};
