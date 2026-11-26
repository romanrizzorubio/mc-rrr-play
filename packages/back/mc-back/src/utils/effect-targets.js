import {Effect} from '../effects/effect.js';

function getNestedEffects(value) {
    if (value instanceof Effect) {
        return [value];
    }

    return Array.isArray(value) ?
        value.flatMap(nested => getNestedEffects(nested)) :
        [];
}

async function getTargetEntries(
    effect,
    params,
    visited,
    deferred
) {
    if (!effect || typeof effect.getValidTarget !== 'function' ||
        visited.has(effect)) {
        return [];
    }
    visited.add(effect);

    const targets = await (effect.getTargetSelectionCandidates ?
        effect.getTargetSelectionCandidates(params) :
        effect.getValidTarget(params));
    const entries = [{
        deferred,
        effect,
        targets,
    }];
    const nestedParams = {
        ...params,
        parentTargets: targets.flat(Infinity),
    };
    const resolutionChildren = effect.getResolutionChildEffects ?
        effect.getResolutionChildEffects() :
        new Set();
    const nestedEntries = effect.getTargetSelectionEntries ?
        await effect.getTargetSelectionEntries(params, nestedParams) :
        Array.from(effect.getTargetSelectionChildren ?
            await effect.getTargetSelectionChildren(params) :
            Object.values(effect).flatMap(value => getNestedEffects(value)))
            .map(nestedEffect => ({
                effect: nestedEffect,
                params: nestedParams,
                isResolutionChild: resolutionChildren.has(nestedEffect),
            }));

    for (const {
        effect: nestedEffect,
        params: childParams = nestedParams,
        isResolutionChild,
        deferred: childDeferred,
    } of nestedEntries) {
        entries.push(...await getTargetEntries(
            nestedEffect,
            childParams,
            visited,
            deferred || childDeferred || !(
                isResolutionChild ?? resolutionChildren.has(nestedEffect)
            )
        ));
    }

    return entries;
}

export async function getEffectTargetEntries(
    effect,
    params,
    visited = new Set()
) {
    return getTargetEntries(effect, params, visited, false);
}

export function getResolutionEffectTree(effect) {
    const effects = new Set();
    const addEffectAndChildren = currentEffect => {
        if (!currentEffect || effects.has(currentEffect)) {
            return;
        }

        effects.add(currentEffect);
        currentEffect.getResolutionChildEffects?.().forEach(
            addEffectAndChildren
        );
    };
    addEffectAndChildren(effect);

    return effects;
}

export function canPreselectEffectTarget(effect) {
    return Boolean(
        effect &&
        !effect.isTargetSelectionWrapper &&
        !effect.selectUpTo &&
        !effect.targetCountCalc &&
        (effect.selectCount === undefined || effect.selectCount === 1) &&
        !effect.validTarget?.isMultipleTarget?.({target: effect.target})
    );
}
