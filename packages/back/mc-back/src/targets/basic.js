import {checkCondition, path} from '../engine/utils.js';
import {
    TARGET_ACTIVATION,
    TARGET_CARD,
    TARGET_EFFECT,
    TARGET_EFFECT_PLAY_CARD,
    TARGET_INITIAL_PLAYER,
    TARGET_INITIAL_PLAYER_SUPERHERO,
    TARGET_PARENT,
    TARGET_PLAYER,
    TARGET_REVEALED_ABILITY,
    TARGET_ROUND,
    TARGET_SCENARIO,
    TARGET_SOURCE,
    TARGET_THIS,
    TARGET_TRIGGERED_CARD,
    TARGET_TRIGGERED_TARGET,
    TARGET_YOU,
} from 'mc-shared';
import {filterTargetsByCondition} from '../utils/target-condition-utils.js';

export const basicTargets = {
    [TARGET_ACTIVATION]: ({activation, condition}) =>
        filterTargetsByCondition([activation], condition),
    [TARGET_CARD]: ({card, condition}) =>
        filterTargetsByCondition([card], condition),
    [TARGET_EFFECT]: ({condition, effect}) =>
        filterTargetsByCondition([effect], condition),
    [TARGET_EFFECT_PLAY_CARD]: ({condition, playCardEffect}) =>
        filterTargetsByCondition([playCardEffect], condition),
    [TARGET_INITIAL_PLAYER]: ({condition, match}) => {
        const initialPlayer = match.initialPlayer;

        return filterTargetsByCondition(
            initialPlayer ? [initialPlayer] : [],
            condition
        );
    },
    [TARGET_INITIAL_PLAYER_SUPERHERO]: ({condition, match}) => {
        const initialPlayer = match.initialPlayer;

        return filterTargetsByCondition(
            initialPlayer?.superhero ? [initialPlayer.superhero] : [],
            condition
        );
    },
    [TARGET_PARENT]: ({condition, params}) =>
        filterTargetsByCondition(params.parentTargets || [], condition),
    [TARGET_PLAYER]: ({player}) => [player],
    [TARGET_REVEALED_ABILITY]: ({condition, params}) => {
        const ability = path(params, TARGET_REVEALED_ABILITY);

        return filterTargetsByCondition(ability ? [ability] : [], condition);
    },
    [TARGET_ROUND]: ({condition, currentRound}) =>
        filterTargetsByCondition([currentRound], condition),
    [TARGET_SCENARIO]: ({condition, match}) =>
        filterTargetsByCondition([match.scenario], condition),
    [TARGET_SOURCE]: ({condition, params, source}) => {
        const targets = path(params, source);
        const candidates = Array.isArray(targets) ?
            targets :
            targets && typeof targets === 'object' ?
                [targets] :
                [];

        return condition ?
            candidates.filter(target => checkCondition(target, condition)) :
            candidates;
    },
    [TARGET_THIS]: ({ability, condition}) =>
        filterTargetsByCondition([path(ability, 'card')], condition),
    [TARGET_TRIGGERED_CARD]: ({condition, triggeredCard}) =>
        filterTargetsByCondition([triggeredCard], condition),
    [TARGET_TRIGGERED_TARGET]: ({condition, params}) =>
        filterTargetsByCondition(
            params.triggeredTarget ? [params.triggeredTarget] : [],
            condition
        ),
    [TARGET_YOU]: ({player}) => [player],
};
