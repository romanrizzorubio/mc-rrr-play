import {Effect} from './effect.js';
import {path} from '../engine/utils.js';
import {selectItemForResolution} from '../utils/select-item-for-resolution.js';
import {checkConditionWithEffectiveTraits} from '../utils/effective-condition.js';

export class ResolveCardsInOrderEffect extends Effect {
    constructor({
        cards: cardsSource,
        cardCondition,
        effectDefinition,
        title = 'Elige la próxima carta que se resolverá',
        chooseOrder = true,
        showSingleCardDialog = false,
    }) {
        super(arguments[0]);

        if (!effectDefinition || typeof effectDefinition !== 'object' ||
            Array.isArray(effectDefinition)) {
            throw new TypeError(
                'ResolveCardsInOrderEffect requires an effect definition.'
            );
        }

        this.cardsSource = cardsSource;
        this.cardCondition = cardCondition;
        this.effectDefinition = effectDefinition;
        this.title = title;
        this.chooseOrder = chooseOrder;
        this.showSingleCardDialog = showSingleCardDialog;
        this.cards = [];
        this.results = [];
        this.value = 0;
    }
    resetResolutionData() {
        super.resetResolutionData();
        this.cards = [];
        this.results = [];
        this.value = 0;
    }
    getCards(params) {
        const cards = typeof this.cardsSource === 'string' ?
            path(params, this.cardsSource) :
            this.cardsSource;
        if (!Array.isArray(cards)) {
            throw new TypeError(
                'ResolveCardsInOrderEffect cards must resolve to a card list.'
            );
        }

        return cards.slice();
    }
    async getMatchingCards(params) {
        const cards = this.getCards(params);
        if (!this.cardCondition) {
            return cards;
        }

        const matchingCards = [];
        for (const card of cards) {
            const conditionContext = Object.create(card);
            conditionContext.player = params.player;
            if (await checkConditionWithEffectiveTraits(
                conditionContext,
                this.cardCondition
            )) {
                matchingCards.push(card);
            }
        }

        return matchingCards;
    }
    async selectNextCard(cards, params) {
        return selectItemForResolution({
            items: cards,
            openDialog: dialog => this.openDialog(dialog),
            targetPlayer: params.player,
            title: this.title,
            showSingleCardDialog: this.showSingleCardDialog,
            showCounters: true,
            getCard: card => ({
                ...card.toObj(params),
                id: card.id,
            }),
            getText: card => card.toObj(params).name ??
                card.card?.name ??
                card.id,
            invalidSelectionMessage:
                'ResolveCardsInOrderEffect received an invalid card selection.',
        });
    }
    async execute(params) {
        const effectParams = {
            ...params,
            match: params.match ?? this.match,
        };
        this.cards = await this.getMatchingCards(effectParams);
        this.results = [];
        this.value = 0;

        const remainingCards = this.cards.slice();
        while (remainingCards.length) {
            const card = this.chooseOrder ?
                await this.selectNextCard(remainingCards, effectParams) :
                remainingCards[0];
            remainingCards.splice(remainingCards.indexOf(card), 1);

            const effect = this.match.effectsFactory.parseEffect(
                this.effectDefinition
            );
            if (!effect) {
                throw new Error(
                    'ResolveCardsInOrderEffect could not create its nested effect.'
                );
            }

            effect.ability = this.ability;
            await effect.runEffect({
                ...effectParams,
                card,
                resolvedCard: card,
                resolvedCards: this.cards,
            });

            const value = Number.isFinite(effect.value) ?
                effect.value :
                0;
            this.results.push({card, effect, value});
            this.value += value;
        }
    }
}
