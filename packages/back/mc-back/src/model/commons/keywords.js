import {
    KEYWORD_GUARD,
    KEYWORD_HINT,
    KEYWORD_HINDER,
    KEYWORD_FORM,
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
    KEYWORD_STALWART,
    KEYWORD_SURGE,
    KEYWORD_TEAM_UP,
    KEYWORD_TOUGHNESS,
    KEYWORD_USES,
    KEYWORD_VILLAINOUS,
    KEYWORD_VICTORY,
} from 'mc-shared';

import {Engine} from '../../engine/engine.js';

export const resolveNumericKeyword = (value, match) => {
    if (value && typeof value === 'object' && !Array.isArray(value) &&
        (Object.hasOwn(value, 'fixed') ||
            Object.hasOwn(value, 'perPlayer'))) {
        const {fixed, perPlayer} = value;
        if (Object.keys(value).length !== 2 ||
            !Number.isFinite(fixed) ||
            !Number.isFinite(perPlayer)) {
            throw new TypeError(
                'Numeric keywords must use {fixed, perPlayer}.'
            );
        }
        if (!Number.isFinite(match?.numPlayers)) {
            throw new TypeError(
                'Per-player numeric keywords require a match with a valid player count.'
            );
        }

        return fixed + perPlayer * match.numPlayers;
    }

    if (!Array.isArray(value)) {
        return value;
    }

    const [amount, perPlayer] = value;
    if (value.length !== 2 ||
        !Number.isFinite(amount) ||
        typeof perPlayer !== 'boolean') {
        throw new TypeError('Numeric keywords must use [value, perPlayer].');
    }
    if (!perPlayer) {
        return amount;
    }

    if (!Number.isFinite(match?.numPlayers)) {
        throw new TypeError(
            'Per-player numeric keywords require a match with a valid player count.'
        );
    }

    return amount * match.numPlayers;
};

export class Keywords extends Engine {
    constructor(params = {}) {
        const {
            [KEYWORD_GUARD]: guard = false,
            [KEYWORD_PATROL]: patrol = false,
            [KEYWORD_PERIL]: peril = false,
            [KEYWORD_PERMANENT]: permanent = false,
            [KEYWORD_FORM]: form,
            [KEYWORD_SETUP]: setup = false,
            [KEYWORD_TOUGHNESS]: toughness = false,
            [KEYWORD_QUICK_STRIKE]: quickStrike = false,
            [KEYWORD_SURGE]: surge = false,
            [KEYWORD_STALWART]: stalwart = false,
            [KEYWORD_VILLAINOUS]: villainous = false,
            [KEYWORD_OVERKILL]: overkill = false,
            [KEYWORD_PIERCING]: piercing = false,
            [KEYWORD_RANGED]: ranged = false,
            [KEYWORD_RESTRICTED]: restricted = false,
            [KEYWORD_INCITE]: incite = 0,
            [KEYWORD_HINDER]: hinder = 0,
            [KEYWORD_RETALIATE]: retaliate = 0,
            [KEYWORD_VICTORY]: victory = 0,
            [KEYWORD_TEAM_UP]: teamUp,
            [KEYWORD_USES]: uses,
            [KEYWORD_HINT]: hint,
            match,
        } = params;
        super(params);

        if (teamUp !== undefined &&
            (!Array.isArray(teamUp) ||
                teamUp.length !== 2 ||
                teamUp.some(name =>
                    typeof name !== 'string' || !name.trim()))) {
            throw new TypeError('Team-Up keyword must name exactly two characters.');
        }
        if (form !== undefined &&
            (typeof form !== 'string' || !form.trim())) {
            throw new TypeError(
                'Form keyword must be a non-empty identity name string.'
            );
        }

        this.match = match;
        this.guard = guard;
        this.patrol = patrol;
        this.peril = peril;
        this.permanent = permanent;
        this.form = form;
        this.setup = setup;
        this.toughness = toughness;
        this.quickStrike = quickStrike;
        this.surge = surge;
        this.stalwart = stalwart;
        this.villainous = villainous;
        this.overkill = overkill;
        this.piercing = piercing;
        this.ranged = ranged;
        this.restricted = restricted;
        this._incite = incite;
        this._hinder = hinder;
        this._retaliate = retaliate;
        this._victory = victory;
        this._hasVictory = Object.hasOwn(params, KEYWORD_VICTORY);
        this.teamUp = teamUp ? [...teamUp] : undefined;
        this._uses = uses;
        this._hint = hint;
    }
    getNumericValue(value) {
        return resolveNumericKeyword(value, this.match);
    }
    get incite() {
        return this.getNumericValue(this._incite);
    }
    get hinder() {
        return this.getNumericValue(this._hinder);
    }
    get retaliate() {
        return this.getNumericValue(this._retaliate);
    }
    get victory() {
        return this.getNumericValue(this._victory);
    }
    get hasVictory() {
        return this._hasVictory || Boolean(this._victory);
    }
    get uses() {
        return this.getNumericValue(this._uses);
    }
    get hint() {
        return this.getNumericValue(this._hint);
    }
}