import {Engine} from '../../engine/engine.js';
import {Icons} from '../commons/icons.js';
import {Keywords} from '../commons/keywords.js';

export class Card extends Engine {
    constructor({
// Card
        id,
        name,
        set,
        image,
        maximum,
        match,
        type,
        traits = [],
        abilities = [],
        unique = false,
        uniqueRuleExempt = false,
        activeVillainForAttachedScheme = false,
        showInTargetDialog = false,
        triggerInstant = false,
        icons = {},
        keywords = {},
        threatThresholdModifier = 0,
        unprintedStats = [],
    }) {
        super(arguments[0]);

        if (id) {
            this.id = id;
        } else {
            this.id = `${name}--${set}`.replaceAll(' ', '_').toLowerCase();
        }
        this.name = name;
        this.set = set;
        this.image = image;
        this.type = type;
        this.traits = traits;
        this.unique = unique;
        this.uniqueRuleExempt = uniqueRuleExempt;
        this.activeVillainForAttachedScheme = activeVillainForAttachedScheme;
        this.showInTargetDialog = showInTargetDialog;
        this.abilities = abilities;
        this.maximum = maximum;
        this.match = match;
        this.triggerInstant = triggerInstant;
        this.icons = new Icons(icons);
        this.keywords = new Keywords({...keywords, match});
        this.threatThresholdModifier = threatThresholdModifier;
        if (unprintedStats.length) {
            this.unprintedStats = [...unprintedStats];
        }

        this.isAttachable = false;
        this.isCharacter = false;
        this.isObligation = false;
        this.isSideScheme = false;
        this.isScheme = false;
        this.isPlayerCard = false;
        this.isEncounterCard = false;
        this.isFriendFront = false;
    }
    get accelerationIcons() {
        return this.icons.acceleration;
    }
    get amplificationIcons() {
        return this.icons.amplification;
    }
    get hasCrisis() {
        return this.icons.crisis;
    }
    get hazardIcons() {
        return this.icons.hazard;
    }
    get quickStrike() {
        return this.keywords.quickStrike;
    }
    get retaliate() {
        return this.keywords.retaliate;
    }
    get restricted() {
        return this.keywords.restricted;
    }
    get surge() {
        return this.keywords.surge;
    }
    get toughness() {
        return this.keywords.toughness;
    }
    get uses() {
        return this.keywords.uses;
    }
    get victory() {
        return this.keywords.victory;
    }
    get hasVictory() {
        return this.keywords.hasVictory;
    }
    get form() {
        return this.keywords.form;
    }
    get isForm() {
        return Boolean(this.form);
    }
    toObj() {
        const {id, name, image} = this;
        const unprintedStats = this.unprintedStats ?? [];

        const card = {
            id,
            name,
            image,
        };

        if (unprintedStats.length) {
            card.unprintedStats = unprintedStats;
        }

        return card;
    }
}