import {
    TARGET_ALTEREGO,
    TARGET_ALTEREGO_SIDE,
    TARGET_ATTACHED,
    TARGET_ENGAGED,
    TARGET_ENGAGED_HERO,
    TARGET_HERO_SIDE,
    TARGET_OUTSIDE_NEMESIS,
    TARGET_SIDE,
    TARGET_YOUR_SUPERHERO,
} from 'mc-shared';
import {filterTargetsByCondition} from '../utils/target-condition-utils.js';

export const cardStateTargets = {
    [TARGET_ALTEREGO]: ({condition, player}) =>
        filterTargetsByCondition(
            player?.isAlterEgo ? [player] : [],
            condition
        ),
    [TARGET_ALTEREGO_SIDE]: ({card, condition}) =>
        filterTargetsByCondition(
            (card?.sides ?? []).filter(side => side.isAlterEgo),
            condition
        ),
    [TARGET_ATTACHED]: ({ability, condition}) =>
        filterTargetsByCondition(
            ability?.card?.attachedTo ? [ability.card.attachedTo] : [],
            condition
        ),
    [TARGET_ENGAGED]: ({card, condition}) =>
        filterTargetsByCondition([card?.engaged], condition),
    [TARGET_ENGAGED_HERO]: ({card, condition}) =>
        filterTargetsByCondition(
            card?.engaged?.isHero ? [card.engaged] : [],
            condition
        ),
    [TARGET_HERO_SIDE]: ({card, condition}) =>
        filterTargetsByCondition(
            (card?.sides ?? []).filter(side => side.isHero),
            condition
        ),
    [TARGET_OUTSIDE_NEMESIS]: ({condition, player}) =>
        filterTargetsByCondition(
            player?.superhero?.nemesis ?? [],
            condition
        ),
    [TARGET_SIDE]: ({card, condition}) =>
        filterTargetsByCondition(
            (card?.sides ?? []).filter(side => side !== card.currentSide),
            condition
        ),
    [TARGET_YOUR_SUPERHERO]: ({condition, player}) =>
        filterTargetsByCondition(
            player?.superhero ? [player.superhero] : [],
            condition
        ),
};
