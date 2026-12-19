import {CLASSIFICATION_BASIC} from '../constants/classifications.js';
import {TARGET_DECK} from '../constants/targets.js';
import {translateAspect} from './aspect-translation.js';
import {hasClassification} from './classification.js';
import {uniqueCardsShareIdentity} from './unique-card-identity.js';

export const MAX_PLAYER_DECK_SIZE = 50;
export const MAX_PLAYER_DECK_COPIES_PER_TITLE = 3;

const getPlayerDeckCardCount = card => card.permanent ? 0 : card.count;

const isValidOffAspectCardRule = rule =>
    rule &&
    Number.isInteger(rule.maxCount) &&
    rule.maxCount >= 0 &&
    (rule.types === undefined || Array.isArray(rule.types)) &&
    (rule.traits === undefined || Array.isArray(rule.traits)) &&
    Boolean(rule.types?.length || rule.traits?.length);

const isValidMaxCopiesPerTitle = maxCopiesPerTitle =>
    Number.isInteger(maxCopiesPerTitle) && maxCopiesPerTitle >= 0;

const getHeroIdentityNames = hero => new Set([
    hero?.name,
    ...(hero?.identities || []).flatMap(identity => [
        identity.name,
        ...(identity.relatedNames || []),
    ]),
].filter(name => typeof name === 'string' && name.length));

const canHeroIncludeTeamUpCard = (card, hero) => {
    const teamUp = card?.keywords?.teamUp;
    if (teamUp === undefined) {
        return true;
    }
    if (!Array.isArray(teamUp) ||
        teamUp.length !== 2 ||
        teamUp.some(name => typeof name !== 'string' || !name.trim())) {
        return false;
    }

    const heroNames = getHeroIdentityNames(hero);

    return teamUp.some(name => heroNames.has(name));
};

export const isAllowedOffAspectCard = (card, deckBuildingRules) => {
    const rule = deckBuildingRules?.offAspectCards;
    if (!isValidOffAspectCardRule(rule)) {
        return false;
    }

    return (!rule.types?.length || rule.types.includes(card?.type)) &&
        (!rule.traits?.length ||
            rule.traits.some(trait => card?.traits?.includes(trait)));
};

const getOffAspectCardCount = (cards, selectedAspects, deckBuildingRules) => {
    if (!selectedAspects.length) {
        return 0;
    }

    return cards.reduce((total, {entry, card}) => {
        if (hasClassification(card.classification, CLASSIFICATION_BASIC) ||
            selectedAspects.includes(card.aspect) ||
            !isAllowedOffAspectCard(card, deckBuildingRules)) {
            return total;
        }

        return total + entry.count;
    }, 0);
};

const getDeclaredDeckMaximum = (cards, title) => cards
    .filter(card => card.name === title && card.maximum?.target === TARGET_DECK)
    .reduce((maximum, card) => Number.isInteger(card.maximum.count) &&
        card.maximum.count >= 0 ?
        Math.min(maximum, card.maximum.count) : maximum, Infinity);

export const getSelectedDeckAspects = deck => {
    if (Array.isArray(deck?.aspect)) {
        return deck.aspect;
    }

    return typeof deck?.aspect === 'string' && deck.aspect ? [deck.aspect] : [];
};

export const getPlayerDeckCardCopyLimit = (deck, catalog, cardId) => {
    const {hero, cards = [], aspects = []} = catalog || {};
    const card = cards.find(item => item.id === cardId);
    const selectedAspects = getSelectedDeckAspects(deck);
    const availableAspects = new Set(aspects.map(aspect => aspect.id));
    const selectedAspectsAreValid = selectedAspects.length ===
        new Set(selectedAspects).size &&
        selectedAspects.every(aspect => availableAspects.has(aspect));
    const isBasicCard = hasClassification(
        card?.classification,
        CLASSIFICATION_BASIC,
    );
    const isOffAspectCard = selectedAspects.length > 0 &&
        !isBasicCard &&
        !selectedAspects.includes(card?.aspect);
    const cardAspectIsAvailable = isBasicCard ||
        availableAspects.has(card?.aspect);
    if (!hero || !card || !selectedAspectsAreValid || !cardAspectIsAvailable ||
        !canHeroIncludeTeamUpCard(card, hero) ||
        (isOffAspectCard &&
            !isAllowedOffAspectCard(card, hero.deckBuildingRules))) {
        return 0;
    }

    const cardsById = new Map(cards.map(item => [item.id, item]));
    const otherCards = (deck?.cards || [])
        .filter(entry => entry.id !== cardId)
        .map(entry => ({entry, card: cardsById.get(entry.id)}))
        .filter(item => item.card);
    const otherCopiesByTitle = otherCards.reduce((copies, {entry, card: otherCard}) =>
        copies + (otherCard.name === card.name ? entry.count : 0), 0);
    const declaredDeckMaximum = getDeclaredDeckMaximum(cards, card.name);
    const otherNonUniqueCopiesByTitle = otherCards.reduce((copies, {entry, card: otherCard}) => {
        if (!otherCard.unique && otherCard.name === card.name) {
            copies += entry.count;
        }
        return copies;
    }, 0);
    let copyLimit = card.unique ? 1 : MAX_PLAYER_DECK_COPIES_PER_TITLE -
        otherNonUniqueCopiesByTitle;
    if (Number.isFinite(declaredDeckMaximum)) {
        copyLimit = Math.min(
            copyLimit,
            declaredDeckMaximum - otherCopiesByTitle,
        );
    }
    const maxCopiesPerTitle = hero.deckBuildingRules?.maxCopiesPerTitle;
    if (isValidMaxCopiesPerTitle(maxCopiesPerTitle)) {
        copyLimit = Math.min(
            copyLimit,
            maxCopiesPerTitle - otherCopiesByTitle,
        );
    }
    if (isOffAspectCard) {
        const remainingOffAspectCopies = hero.deckBuildingRules.offAspectCards.maxCount -
            getOffAspectCardCount(
                otherCards,
                selectedAspects,
                hero.deckBuildingRules,
            );
        copyLimit = Math.min(copyLimit, remainingOffAspectCopies);
    }

    if (card.unique) {
        const fixedUniqueCards = [
            ...(hero.identities || []),
            ...(hero.fixedCards || []),
        ].filter(fixedCard => fixedCard.unique);
        const selectedUniqueCards = otherCards
            .map(({card: otherCard}) => otherCard)
            .filter(otherCard => otherCard.unique);

        if ([...fixedUniqueCards, ...selectedUniqueCards].some(otherCard =>
            uniqueCardsShareIdentity(card, otherCard))) {
            return 0;
        }
    }

    const sizeWithoutCard = (hero.baseCardCount || 0) + otherCards.reduce(
        (total, {entry, card: otherCard}) =>
            total + getPlayerDeckCardCount({...otherCard, count: entry.count}),
        0,
    );
    if (!card.permanent) {
        copyLimit = Math.min(copyLimit, MAX_PLAYER_DECK_SIZE - sizeWithoutCard);
    }

    return Math.max(0, copyLimit);
};

export const validatePlayerDeck = (deck, catalog) => {
    const errors = [];
    const {hero, cards = [], aspects = []} = catalog || {};
    const selectedAspects = getSelectedDeckAspects(deck);
    const availableAspects = new Set(aspects.map(({id}) => id));

    if (!hero) {
        return {
            legal: false,
            size: 0,
            errors: ['No se encontró el héroe para validar el mazo.'],
        };
    }
    const requiredAspectCount = hero.deckBuildingRules?.aspectCount ?? 1;
    const maxCopiesPerTitle = hero.deckBuildingRules?.maxCopiesPerTitle;
    if (!Number.isInteger(requiredAspectCount) || requiredAspectCount < 1) {
        errors.push('Las reglas de construcción del héroe tienen un número de aspectos no válido.');
    } else if (selectedAspects.length !== requiredAspectCount) {
        errors.push(requiredAspectCount === 1 ?
            'Elige exactamente un aspecto para el mazo.' :
            `Elige exactamente ${requiredAspectCount} aspectos para el mazo.`);
    }
    if (maxCopiesPerTitle !== undefined &&
        !isValidMaxCopiesPerTitle(maxCopiesPerTitle)) {
        errors.push('Las reglas de construcción del héroe tienen un máximo de copias por carta no válido.');
    }
    const offAspectCardRule = hero.deckBuildingRules?.offAspectCards;
    if (offAspectCardRule !== undefined &&
        !isValidOffAspectCardRule(offAspectCardRule)) {
        errors.push('Las reglas de construcción para cartas de otros aspectos no son válidas.');
    }
    if (selectedAspects.length !== new Set(selectedAspects).size) {
        errors.push('No puedes seleccionar el mismo aspecto más de una vez.');
    }
    for (const selectedAspect of selectedAspects) {
        if (!availableAspects.has(selectedAspect)) {
            errors.push(`El aspecto "${selectedAspect}" no está disponible para este mazo.`);
        }
    }

    const cardsById = new Map(cards.map(card => [card.id, card]));
    const selectedCards = [];
    const copiesByTitle = new Map();
    const deckCopiesByTitle = new Map();
    let playerDeckCardCount = 0;
    let offAspectCardCount = 0;

    for (const entry of deck?.cards || []) {
        const card = cardsById.get(entry.id);
        if (!card) {
            errors.push(`La carta "${entry.id}" no está disponible para este mazo.`);
            continue;
        }

        playerDeckCardCount += getPlayerDeckCardCount({
            ...card,
            count: entry.count,
        });
        selectedCards.push({card, count: entry.count});

        if (!canHeroIncludeTeamUpCard(card, hero)) {
            errors.push(
                `"${card.name}" no puede incluirse en el mazo porque su palabra clave Equipo no nombra a ${hero.name}.`
            );
        }

        const isBasicCard = hasClassification(
            card.classification,
            CLASSIFICATION_BASIC,
        );
        if (!isBasicCard && !selectedAspects.includes(card.aspect)) {
            if (selectedAspects.length &&
                isAllowedOffAspectCard(card, hero.deckBuildingRules)) {
                offAspectCardCount += entry.count;
            } else {
                const aspectLabel = selectedAspects.length ?
                    selectedAspects.join(', ') :
                    'ninguno';
                const aspectRequirement = requiredAspectCount === 1 ?
                    'al aspecto seleccionado' :
                    'a los aspectos seleccionados';
                errors.push(`"${card.name}" no pertenece ${aspectRequirement} (${aspectLabel}).`);
            }
        }

        if (card.unique && entry.count > 1) {
            errors.push(`No puedes incluir varias copias de la carta única "${card.name}".`);
        }
        deckCopiesByTitle.set(
            card.name,
            (deckCopiesByTitle.get(card.name) || 0) + entry.count,
        );
        if (!card.unique) {
            copiesByTitle.set(
                card.name,
                (copiesByTitle.get(card.name) || 0) + entry.count,
            );
        }
    }

    if (offAspectCardRule &&
        isValidOffAspectCardRule(offAspectCardRule)) {
        if (offAspectCardCount > offAspectCardRule.maxCount) {
            errors.push(
                `No puedes incluir más de ${offAspectCardRule.maxCount} cartas de otros aspectos que cumplan las reglas de construcción del héroe.`,
            );
        }
    }

    for (const [title, count] of copiesByTitle) {
        if (count > MAX_PLAYER_DECK_COPIES_PER_TITLE &&
            !Number.isFinite(getDeclaredDeckMaximum(cards, title))) {
            errors.push(
                `No puedes incluir más de ${MAX_PLAYER_DECK_COPIES_PER_TITLE} copias de "${title}".`
            );
        }
    }
    for (const [title, count] of deckCopiesByTitle) {
        const declaredDeckMaximum = getDeclaredDeckMaximum(cards, title);
        const hasMaxCopiesPerTitleRule =
            isValidMaxCopiesPerTitle(maxCopiesPerTitle) &&
            maxCopiesPerTitle < MAX_PLAYER_DECK_COPIES_PER_TITLE;
        if (Number.isFinite(declaredDeckMaximum) ||
            hasMaxCopiesPerTitleRule) {
            const copyLimit = Math.min(
                MAX_PLAYER_DECK_COPIES_PER_TITLE,
                Number.isFinite(declaredDeckMaximum) ?
                    declaredDeckMaximum :
                    Infinity,
                hasMaxCopiesPerTitleRule ?
                    maxCopiesPerTitle :
                    Infinity,
            );
            if (count > copyLimit) {
                const copyLabel = copyLimit === 1 ? 'copia' : 'copias';
                errors.push(
                    `No puedes incluir más de ${copyLimit} ${copyLabel} de "${title}" en el mazo.`
                );
            }
        }
    }

    if (hero.deckBuildingRules?.equalAspectCardCounts &&
        selectedAspects.length > 1 &&
        selectedAspects.length === new Set(selectedAspects).size &&
        selectedAspects.every(aspect => availableAspects.has(aspect))) {
        const cardsByAspect = new Map(selectedAspects.map(aspect => [aspect, 0]));
        for (const {card, count} of selectedCards) {
            if (!hasClassification(card.classification, CLASSIFICATION_BASIC) &&
                cardsByAspect.has(card.aspect)) {
                cardsByAspect.set(card.aspect, cardsByAspect.get(card.aspect) + count);
            }
        }

        const aspectCounts = [...cardsByAspect.values()];
        if (aspectCounts.some(count => count !== aspectCounts[0])) {
            const breakdown = [...cardsByAspect]
                .map(([aspect, count]) => `${translateAspect(aspect)}: ${count}`)
                .join(', ');
            errors.push(
                `Debes incluir la misma cantidad de cartas de cada aspecto (${breakdown}).`,
            );
        }
    }

    const fixedUniqueCards = [
        ...(hero.identities || []),
        ...(hero.fixedCards || []),
    ].filter(card => card.unique);
    const selectedUniqueCards = selectedCards
        .filter(({card}) => card.unique)
        .map(({card}) => card);

    for (let index = 0; index < selectedUniqueCards.length; index++) {
        const card = selectedUniqueCards[index];

        if (fixedUniqueCards.some(fixedCard =>
            uniqueCardsShareIdentity(card, fixedCard))) {
            errors.push(`"${card.name}" coincide con una carta única fija de ${hero.name}.`);
        }
        if (selectedUniqueCards.slice(0, index).some(earlierCard =>
            uniqueCardsShareIdentity(card, earlierCard))) {
            errors.push(`"${card.name}" coincide con otra carta única del mazo.`);
        }
    }

    const size = (hero.baseCardCount || 0) + playerDeckCardCount;
    if (size < 40) {
        errors.push(`El mazo debe tener al menos 40 cartas; ahora tiene ${size}.`);
    } else if (size > MAX_PLAYER_DECK_SIZE) {
        errors.push(
            `El mazo no puede superar ${MAX_PLAYER_DECK_SIZE} cartas; ahora tiene ${size}.`
        );
    }

    return {
        legal: errors.length === 0,
        size,
        errors,
    };
};
