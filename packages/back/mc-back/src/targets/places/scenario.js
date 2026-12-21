import {
    PLACE_ASIDE_MATCH,
    PLACE_ENCOUNTER_DECK_CARDS,
    PLACE_ENCOUNTER_DISCARD,
    PLACE_SCENARIO_ZONE,
} from 'mc-shared';
import {getScenarioZone} from '../../utils/match-zone-utils.js';

export const scenarioPlaces = {
    [PLACE_ASIDE_MATCH]: ({match}) => match.scenario.apart,
    [PLACE_ENCOUNTER_DECK_CARDS]: ({match}) => match.scenario.deck.cards,
    [PLACE_ENCOUNTER_DISCARD]: ({match}) => match.scenario.deck.discardPile,
    [PLACE_SCENARIO_ZONE]: ({match, player}) => {
        const zones = match.scenario?.sharedScenarioTracks ?
            match.scenario.zones :
            [getScenarioZone(match, player)];

        return zones.flatMap(zone => zone ?
            zone.cards.concat(zone.schemes, zone.currentVillain)
                .filter(Boolean) :
            []);
    },
};
