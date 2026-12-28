import {
    DIALOG_SELECT_TARGET,
    KEYWORD_STALWART,
    STATUS_CONFUSED,
    STATUS_STALWART,
    STATUS_STUNNED,
    STATUS_TOUGH,
    TARGET_CHARACTER,
} from 'mc-shared';

import {STATUS_OPTIONS} from '../constants/status-options.js';
import {calculateKeywordForCards} from '../utils/keyword-utils.js';
import {selectStatusOption} from '../utils/status-dialog.js';
import {Effect} from './effect.js';

export class ReplaceStatusEffect extends Effect {
    constructor({
        statuses = STATUS_OPTIONS.map(([status]) => status),
        title = 'Elige una carta de Estado para sustituir',
    }) {
        super({...arguments[0], target: arguments[0].target || TARGET_CHARACTER});

        this.statuses = statuses;
        this.statusTitle = title;
        this.selectedStatus = undefined;
        this.replacementStatus = undefined;
    }
    getAvailableStatuses(card) {
        return this.getAllowedStatuses(card)
            .filter(([status]) => (card[status] || 0) > 0);
    }
    getAllowedStatuses(card) {
        return STATUS_OPTIONS
            .filter(([status]) => this.statuses.includes(status))
            .filter(([status]) =>
                card.statusAvailable !== STATUS_STALWART ||
                (status !== STATUS_STUNNED && status !== STATUS_CONFUSED));
    }
    hasReplacement(card, selectedStatus) {
        return this.getAllowedStatuses(card).some(([status]) =>
            status !== selectedStatus);
    }
    filterTarget(card) {
        return this.getAvailableStatuses(card).some(([status]) =>
            this.hasReplacement(card, status)) &&
            super.filterTarget.apply(this, arguments);
    }
    async canRun(params) {
        await calculateKeywordForCards(
            this.match?.inPlayCards || [],
            KEYWORD_STALWART,
            {...params, match: this.match},
        );

        if (!await super.canRun(params)) {
            return false;
        }

        return this.selectedTarget ?
            this.getAvailableStatuses(this.selectedTarget)
                .some(([status]) =>
                    this.hasReplacement(this.selectedTarget, status)) :
            (await this.getValidTarget(params)).length > 0;
    }
    async selectTarget(params) {
        const validTargets = (
            await this.getValidTarget(params)
        ).flat(Infinity);
        if (!validTargets.length) {
            return null;
        }

        const response = await this.openDialog({
            dialogType: DIALOG_SELECT_TARGET,
            targetPlayer: params.player,
            title: 'Elige un personaje con una carta de Estado',
            data: {
                cards: validTargets.map(card => card.toObj(params)),
            },
        });
        const selectedId = response?.selected?.id;
        const selectedTarget = validTargets.find(target =>
            target.id === selectedId || target.parentId === selectedId);

        if (!selectedTarget) {
            throw new Error('La selección del personaje no es válida.');
        }

        return selectedTarget;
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
    addStatus(card, status) {
        switch (status) {
            case STATUS_STUNNED:
                card.stun();
                break;
            case STATUS_CONFUSED:
                card.confuse();
                break;
            case STATUS_TOUGH:
                card.setTough();
                break;
        }
    }
    async execute(params) {
        const card = this.selectedTarget;
        const available = this.getAvailableStatuses(card);
        this.selectedStatus = await selectStatusOption(
            this,
            available,
            this.statusTitle,
            {targetPlayer: params.player}
        );

        const replacements = this.getAllowedStatuses(card)
            .filter(([status]) => status !== this.selectedStatus);
        this.replacementStatus = await selectStatusOption(
            this,
            replacements,
            'Elige la nueva carta de Estado',
            {
                alwaysDialog: true,
                targetPlayer: params.player,
            }
        );

        this.removeStatus(card, this.selectedStatus);
        this.addStatus(card, this.replacementStatus);
        await card.refresh();
    }
}
