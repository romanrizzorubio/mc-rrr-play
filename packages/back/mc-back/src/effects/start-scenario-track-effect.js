import {Effect} from './effect.js';
import {
    getScenarioZone,
    getScenarioZoneForCard,
} from '../utils/match-zone-utils.js';

export class StartScenarioTrackEffect extends Effect {
    constructor({
        villainName,
        normalVillainStage,
        expertVillainStage,
        mainSchemeStage,
    }) {
        super(arguments[0]);

        if (typeof villainName !== 'string' || !villainName.trim()) {
            throw new TypeError(
                'StartScenarioTrackEffect requires a villain name.'
            );
        }
        for (const [label, stage] of [
            ['normalVillainStage', normalVillainStage],
            ['expertVillainStage', expertVillainStage],
        ]) {
            if (!Number.isSafeInteger(stage) || stage < 1) {
                throw new TypeError(
                    `StartScenarioTrackEffect ${label} must be a positive integer.`
                );
            }
        }
        if (mainSchemeStage !== undefined &&
            (!Number.isSafeInteger(mainSchemeStage) || mainSchemeStage < 1)) {
            throw new TypeError(
                'StartScenarioTrackEffect mainSchemeStage must be a positive integer.'
            );
        }

        this.villainName = villainName;
        this.normalVillainStage = normalVillainStage;
        this.expertVillainStage = expertVillainStage;
        this.mainSchemeStage = mainSchemeStage;
    }
    async execute(params) {
        const {scenario} = this.match;
        const player = params.player ?? this.match.initialPlayer;
        const zone = this.mainSchemeStage === undefined ?
            getScenarioZoneForCard(
                this.match,
                params.card ?? this.ability?.card
            ) ?? getScenarioZone(this.match, player) :
            scenario.createZone();

        if (this.mainSchemeStage !== undefined) {
            await scenario.advanceMainScheme(
                zone,
                this.mainSchemeStage,
                player,
            );
        }

        await scenario.addVillainToZone({
            zone,
            name: this.villainName,
            stage: this.match.expert ?
                this.expertVillainStage :
                this.normalVillainStage,
            player,
        });
    }
}
