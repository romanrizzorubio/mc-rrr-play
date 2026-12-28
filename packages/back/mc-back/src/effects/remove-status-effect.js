import {
    STATUS_CONFUSED,
    STATUS_STUNNED,
    STATUS_TOUGH,
    TARGET_CHARACTER,
} from 'mc-shared';

import {STATUS_OPTIONS} from '../constants/status-options.js';
import {selectStatusOption} from '../utils/status-dialog.js';
import {Effect} from './effect.js';

export class RemoveStatusEffect extends Effect {
    constructor({
        statuses = STATUS_OPTIONS.map(([status]) => status),
        title = 'Elige una carta de Estado para descartar',
        target = TARGET_CHARACTER,
    }) {
        super({...arguments[0], target});

        this.statuses = statuses;
        this.statusTitle = title;
        this.selectedStatus = undefined;
    }
    getAvailableStatuses(card) {
        return STATUS_OPTIONS
            .filter(([status]) => this.statuses.includes(status))
            .filter(([status]) => (card?.[status] || 0) > 0);
    }
    filterTarget(card) {
        return this.getAvailableStatuses(card).length > 0 &&
            super.filterTarget.apply(this, arguments);
    }
    async canRun(params) {
        if (!await super.canRun(params)) {
            return false;
        }

        return this.selectedTarget ?
            this.getAvailableStatuses(this.selectedTarget).length > 0 :
            (await this.getValidTarget(params)).length > 0;
    }
    removeStatus(card, status) {
        switch (status) {
            case STATUS_STUNNED:
                card.removeStunned(1);
                break;
            case STATUS_CONFUSED:
                card.removeConfused(1);
                break;
            case STATUS_TOUGH:
                card.removeTough(1);
                break;
        }
    }
    async execute(params) {
        const available = this.getAvailableStatuses(this.selectedTarget);
        this.selectedStatus = await selectStatusOption(
            this,
            available,
            this.statusTitle,
            {targetPlayer: params.player}
        );
        this.removeStatus(this.selectedTarget, this.selectedStatus);
        await this.selectedTarget.refresh();
    }
}
