import {DIALOG_LIST, EFFECT_CATEGORY_LEAVE_PLAY} from 'mc-shared';

import {Effect} from './effect.js';

export class RemoveCardEffect extends Effect {
    constructor(params = {}) {
        super(params);

        this.showDialog = params.showDialog ?? false;
    }
    get effectCategories() {
        return [EFFECT_CATEGORY_LEAVE_PLAY];
    }
    async execute(params) {
        const card = this.selectedTarget;
        let removedFromPlayerDeck = false;

        if (card.isInPlay) {
            await card.remove({effectParams: params});
        } else {
            const {scenario} = this.match;
            removedFromPlayerDeck = card.owner?.deck?.cards?.includes(card) === true;
            const collections = [
                scenario?.deck?.cards,
                scenario?.deck?.discardPile,
                scenario?.apart,
                card.owner?.deck?.cards,
                card.owner?.deck?.discardPile,
                card.owner?.hand?.cards,
                ...(this.match.players || []).flatMap(player => [
                    player.encounters,
                    player.gameZone?.encounters,
                ]),
                ...(this.match.players || []).map(player =>
                    player.superhero?.nemesis),
            ];
            let removed = false;

            collections.forEach(collection => {
                if (!Array.isArray(collection)) {
                    return;
                }

                const index = collection.indexOf(card);
                if (index >= 0) {
                    collection.splice(index, 1);
                    removed = true;
                }
            });
            if (!removed && card.isResolvingFromEncounterDeck) {
                removed = true;
            }
            if (!removed) {
                throw new Error(
                    `No se encontró "${card.name}" en una zona desde la que se pueda retirar.`
                );
            }

            if (scenario?.deck?.knownCards) {
                scenario.deck.knownCards = scenario.deck.knownCards.filter(
                    knownCard => knownCard !== card
                );
            }
            card.inEncounterDeck = false;
            card.isResolvingFromEncounterDeck = false;
            this.match.removeCard(card);
            await card.init();
            await scenario?.deck?.refresh?.();
            await card.owner?.hand?.refresh?.();
        }

        card.inEncounterDeck = false;
        card.isResolvingFromEncounterDeck = false;
        await card.refresh?.();
        if (this.showDialog && removedFromPlayerDeck) {
            const player = card.owner;
            if (!player) {
                throw new Error(
                    'No se pudo identificar al jugador cuyo mazo perdió una carta.'
                );
            }

            await this.openPublicDialog({
                dialogType: DIALOG_LIST,
                title: 'Carta retirada del juego',
                hideResponsiblePlayer: true,
                data: {
                    options: [],
                    card: card.toObj(),
                },
            }, player);
        }
    }
}