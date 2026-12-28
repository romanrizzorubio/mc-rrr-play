import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import {MatchFactory} from '../../src/factory/match-factory.js';
import {Match} from '../../src/model/match/match.js';

describe('Power Man', () => {
    test('checks the Chi counter cost using Power Man as the calculation target', async () => {
        const catalog = await loadCatalog();
        const antMan = catalog.heroes.find(({_id}) => _id === 'ant-man');
        const definition = catalog.aspects.find(({_id}) =>
            _id === 'leadership-power-man');
        assert.ok(antMan);
        assert.ok(definition);

        const match = new Match({
            mc: {mcSocket: {send() {}}},
            name: 'leadership-power-man-counter-cost',
        });
        const matchFactory = new MatchFactory(match);
        const superhero = matchFactory.createSuperhero({
            ...antMan.config,
            cards: [],
            precon: [],
            nemesis: [],
        });
        const player = match.createPlayer({
            name: 'Ant-Man',
            superhero,
            initial: true,
        });
        player.initPlayer();
        await superhero.initTriggers({match, player});

        const powerMan = matchFactory.cardsFactory.createGameCardFromConfig(
            definition.card,
            {owner: player},
        );
        player.addToGameZone(powerMan);
        await powerMan.initTriggers({match, player});

        const chi = powerMan.abilities.find(({name}) => name === 'Chi');
        assert.ok(chi);
        assert.equal(await chi.canRun({match, player}), false);

        powerMan.placeCounters(2);
        assert.equal(await chi.canRun({match, player}), true);
    });
});
