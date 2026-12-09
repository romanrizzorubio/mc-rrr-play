import {Calc} from '../engine/calc.js';

import {Effect} from './effect.js';

export class ExhaustEffect extends Effect {
    constructor(params) {
        super(params);

        this.targetCountCalc = params.targetCountCalc;
        this.exhaustedTargets = [];
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.exhaustedTargets = [];
    }
    canRollbackCost() {
        return this.resolved &&
            this.fullResolved &&
            this.exhaustedTargets.length > 0;
    }
    async rollbackCost() {
        if (!this.canRollbackCost()) {
            throw new Error('Cannot roll back an unresolved exhaust cost.');
        }

        const gameZones = new Set();
        for (const target of this.exhaustedTargets) {
            if (!target.exhausted) {
                continue;
            }

            target.ready();
            await target.refresh();

            const gameZone = target.gameZone ||
                target.controller?.gameZone ||
                target.owner?.gameZone;
            if (gameZone) {
                gameZones.add(gameZone);
            }
        }

        await this.promisesSequential([...gameZones], gameZone => gameZone.refresh());
        this.exhaustedTargets = [];
        this.resolved = false;
        this.fullResolved = false;

        return true;
    }
    async resolveParams(params) {
        const resolvedParams = await super.resolveParams(params);

        if (!this.targetCountCalc) {
            return resolvedParams;
        }

        const selectCount = await new Calc(this.targetCountCalc)
            .calculate({
                ...resolvedParams,
                match: resolvedParams.match ?? this.match,
                effect: this,
            });
        if (!Number.isSafeInteger(selectCount) || selectCount < 0) {
            throw new Error(
                'El número calculado de objetivos debe ser un entero no negativo.'
            );
        }

        this.selectCount = selectCount;

        return {
            ...resolvedParams,
            selectCount,
        };
    }
    async prepareCost(params, session) {
        if (!await super.prepareCost(params, session)) {
            return false;
        }

        if (this.isCost || params.isCost) {
            const targets = Array.isArray(this.selectedTarget) ?
                this.selectedTarget.flat(Infinity) :
                [this.selectedTarget];
            targets.forEach(target =>
                session.reserveResourcePaymentCard(target));
        }

        return true;
    }
    filterTarget(card, params) {
        const isControlledByPlayer = card.isPlayer ?
            card === params.player :
            card.controller === params.player;
        const conditions = Array.isArray(this.condition) ?
            this.condition :
            [this.condition];
        const hasNamedCondition = conditions.length > 0 &&
            conditions.every(condition => condition &&
                typeof condition === 'object' &&
                (Object.hasOwn(condition, 'name') ||
                    Object.hasOwn(condition, 'card.name')));

        return !card.exhausted &&
            (!this.isCost || hasNamedCondition || isControlledByPlayer) &&
            super.filterTarget.apply(this, arguments);
    }
    async execute() {
        const selectedTargets = Array.isArray(this.selectedTarget) ?
            this.selectedTarget :
            [this.selectedTarget];
        const gameZones = new Set();

        for (const target of selectedTargets) {
            const wasExhausted = target.exhausted;
            target.exhaust();
            if (!wasExhausted) {
                this.exhaustedTargets.push(target);
            }
            await target.refresh();

            const gameZone = target.gameZone ||
                target.controller?.gameZone ||
                target.owner?.gameZone;
            if (gameZone) {
                gameZones.add(gameZone);
            }
        }

        await this.promisesSequential([...gameZones], gameZone => gameZone.refresh());
    }
}