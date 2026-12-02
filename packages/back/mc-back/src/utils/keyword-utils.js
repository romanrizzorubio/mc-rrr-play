export async function calculateKeywordForCards(cards, keyword, params = {}) {
    const characters = [...new Set(cards)]
        .filter(card => card?.isCharacter &&
            typeof card.getKeywordValue === 'function');

    for (const character of characters) {
        const player = character.engaged?.isPlayer ?
            character.engaged :
            character.controller?.isPlayer ?
                character.controller :
                character.owner?.isPlayer ?
                    character.owner :
                    params.player;

        await character.getKeywordValue(keyword, {
            ...params,
            ...(player ? {player} : {}),
        });
    }
}
