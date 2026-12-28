import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {Match} from '../../src/model/match/match.js';

describe('Removed card owners', () => {
    test('serializes player, nemesis, and scenario owners for display grouping', () => {
        const player = {
            id: 'player-a',
            superhero: {nemesis: []},
            toObj() {
                return {id: this.id};
            },
        };
        const scenario = {
            name: 'scenario',
            toObj() {
                return {name: this.name};
            },
        };
        const playerCard = {
            id: 'player-card',
            owner: player,
            toObj() {
                return {id: this.id};
            },
        };
        const nemesisCard = {
            id: 'nemesis-card',
            owner: scenario,
            toObj() {
                return {id: this.id};
            },
        };
        const scenarioCard = {
            id: 'scenario-card',
            owner: scenario,
            toObj() {
                return {id: this.id};
            },
        };
        player.superhero.nemesis.push(nemesisCard);
        const match = new Match({name: 'removed-card-owners'});
        match.players = [player];
        match.scenario = scenario;
        match.removedCards = [playerCard, nemesisCard, scenarioCard];

        const removedCards = match.toObj().removedCards;

        assert.deepEqual(
            removedCards.map(({originalOwner}) => originalOwner),
            [
                {type: 'player', id: 'player-a'},
                {type: 'player', id: 'player-a'},
                {type: 'scenario'},
            ]
        );
    });
});
