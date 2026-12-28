import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {describe, test} from 'node:test';

import {Match} from '../../src/model/match/match.js';
import {ScenarioZone} from '../../src/model/match/scenario-zone.js';
import {CardsFactory} from '../../src/factory/cards/cards-factory.js';
import {loadCatalog} from '../../../mc-data/seed/catalog.js';
import bombScare from '../../../mc-data/seed/catalog/sets/bomb-scare.js';
import {hydraTerrorist} from '../../../mc-data/seed/catalog/shared/minions.js';

describe('Bomb Scare catalog and images', () => {
    test('Amenaza de bomba is listed as a selectable modular set', async () => {
        const {sets} = await loadCatalog();
        const set = sets.find(({_id}) => _id === 'bomb-scare');

        assert.ok(set);
        assert.equal(set.config.name, 'Amenaza de bomba');
        assert.equal(set.config.standard, false);
    });

    test('uses the new PNG artwork for every card, including the shared Hydra minion', async () => {
        const images = Object.fromEntries(bombScare.config.cards.map(({card}) => [
            card.params.name, card.params.image,
        ]));
        assert.deepEqual(images, {
            'Amenaza de bomba': 'sets/bomb-scare/01109.png',
            'Terrorista de Hydra': 'sets/bomb-scare/01110.png',
            'Explosión': 'sets/bomb-scare/01111.png',
            'Falsa Alarma': 'sets/bomb-scare/01112.png',
        });
        assert.equal(hydraTerrorist.params.image, images['Terrorista de Hydra']);
        await Promise.all(Object.values(images).map(image => access(new URL(
            `../../../../front/mc-static/src/assets/images/cards/${image}`,
            import.meta.url,
        ))));
    });

    test('Explosión surges only when Amenaza de bomba is not in play', async () => {
        const getCardConfig = name =>
            bombScare.config.cards.find(({card}) =>
                card.params.name === name).card;
        const match = new Match({
            mc: {},
            name: 'bomb-scare-test',
            autoSave: false,
        });
        const scenarioZone = new ScenarioZone({owner: {match}});
        match.scenario = {
            searchCard: condition => scenarioZone.searchCard(condition),
        };
        const cardsFactory = new CardsFactory({match});
        const bombThreat = cardsFactory.createGameCardFromConfig(
            getCardConfig('Amenaza de bomba')
        );
        const explosion = cardsFactory.createGameCardFromConfig(
            getCardConfig('Explosión')
        );
        const effect = explosion.abilities[0].effect;
        const resolvedBranches = [];

        scenarioZone.addToGameZone(bombThreat);
        effect.effect.canRun = async () => true;
        effect.effect.runEffect = async () => resolvedBranches.push('damage');
        effect.effectNot.canRun = async () => true;
        effect.effectNot.runEffect = async () => resolvedBranches.push('surge');

        await effect.execute({match});

        assert.deepEqual(resolvedBranches, ['damage']);

        scenarioZone.remove(bombThreat);
        await effect.execute({match});

        assert.deepEqual(resolvedBranches, ['damage', 'surge']);
    });
});
