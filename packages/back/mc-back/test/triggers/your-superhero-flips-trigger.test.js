import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {TRIGGER_YOUR_SUPERHERO_FLIPS} from 'mc-shared';
import {TriggersFactory} from '../../src/factory/triggers/triggers-factory.js';
import {YourSuperheroFlipsTrigger} from '../../src/triggers/your-superhero-flips-trigger.js';

describe('YourSuperheroFlipsTrigger', () => {
    test('matches its controller flipping their own superhero or additional identity', () => {
        let isHero = true;
        const superhero = {
            currentSide: {isHero: true},
            sides: [],
        };
        const player = {
            get isHero() {
                return isHero;
            },
            isPlayer: true,
            superhero,
        };
        const card = {controller: player};
        const trigger = new TriggersFactory({}).createTrigger({
            ability: {canTrigger: () => true},
            card,
            type: TRIGGER_YOUR_SUPERHERO_FLIPS,
        });
        const params = {
            player,
            triggeredCard: superhero,
        };

        assert.ok(trigger instanceof YourSuperheroFlipsTrigger);
        assert.equal(trigger.canTrigger(params), true);

        const additionalForm = {controller: player, isForm: true};
        assert.equal(trigger.canTrigger({
            ...params,
            triggeredCard: additionalForm,
        }), true);

        isHero = false;
        assert.equal(trigger.canTrigger(params), true);

        const otherSuperhero = {currentSide: {isHero: true}};
        const otherPlayer = {
            isHero: true,
            isPlayer: true,
            superhero: otherSuperhero,
        };
        assert.equal(Boolean(trigger.canTrigger({
            ...params,
            player: otherPlayer,
            triggeredCard: otherSuperhero,
        })), false);

        const otherForm = {controller: otherPlayer, isForm: true};
        assert.equal(Boolean(trigger.canTrigger({
            ...params,
            triggeredCard: otherForm,
        })), false);
    });
});
