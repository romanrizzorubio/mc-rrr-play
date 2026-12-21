import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

import {
    BACK_CARD_ENCOUNTER,
    BACK_CARD_PLAYER,
} from 'mc-shared';

globalThis.HTMLElement = class {};
globalThis.window = {
    customElements: {define() {}},
    mcStaticRemote: {getAssetUrl: path => path},
};

const {McEncountersRevealDialog} = await import(
    '../src/components/dialog/mc-encounters-reveal-dialog/mc-encounters-reveal-dialog.js'
);

describe('encounters reveal dialog', () => {
    const renderTemplate = value => {
        if (Array.isArray(value)) {
            return value.map(renderTemplate).join('');
        }
        if (value && Array.isArray(value.strings) && Array.isArray(value.values)) {
            return value.strings.map((part, index) =>
                `${part}${renderTemplate(value.values[index])}`).join('');
        }

        return value === null || value === undefined || typeof value === 'boolean' ?
            '' : String(value);
    };

    test('centers revealed main schemes in the dialog content', () => {
        const dialog = Object.assign(
            Object.create(McEncountersRevealDialog.prototype),
            {
                data: {
                    card: {
                        image: 'scenarios/kang/main-scheme.webp',
                        isMainScheme: true,
                        name: 'Kang',
                    },
                    horizontal: true,
                },
                readOnly: false,
            }
        );
        const markup = renderTemplate(dialog.renderContent());
        const styles = McEncountersRevealDialog.styles
            .map(style => style.cssText)
            .join('');

        assert.match(markup, /<div class="card-preview">\s*<mc-card/u);
        assert.match(
            styles,
            /\.card-preview\s*\{[^}]*display:\s*flex;[^}]*justify-content:\s*center;/su
        );
    });

    test('shows all cards in a synchronized defeat dialog', () => {
        const dialog = Object.assign(
            Object.create(McEncountersRevealDialog.prototype),
            {
                data: {
                    cards: [
                        {
                            image: 'scenarios/tower-defense/corvus.webp',
                            name: 'Corvus Glaive',
                        },
                        {
                            image: 'scenarios/tower-defense/proxima.webp',
                            name: 'Medianoche Próxima',
                        },
                    ],
                },
                readOnly: false,
            }
        );
        const markup = renderTemplate(dialog.renderContent());
        const styles = McEncountersRevealDialog.styles
            .map(style => style.cssText)
            .join('');

        assert.equal((markup.match(/<mc-card\b/gu) || []).length, 2);
        assert.ok(markup.includes('name="Corvus Glaive"'));
        assert.ok(markup.includes('name="Medianoche Próxima"'));
        assert.match(
            styles,
            /\.card-previews\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;/su
        );
    });

    test('shows facedown minions with a player card back', () => {
        const dialog = Object.assign(
            Object.create(McEncountersRevealDialog.prototype),
            {
                data: {
                    card: {
                        image: 'scenarios/ultron/drone.webp',
                        isFacedownCard: true,
                        isMinion: true,
                        name: 'Dron boca abajo',
                    },
                },
                readOnly: false,
            }
        );
        const markup = renderTemplate(dialog.renderContent());

        assert.ok(markup.includes(`.facedownImage="${BACK_CARD_PLAYER}"`));
        assert.ok(!markup.includes(`.facedownImage="${BACK_CARD_ENCOUNTER}"`));
    });

    test('keeps the encounter card back for other facedown encounter cards', () => {
        const dialog = Object.assign(
            Object.create(McEncountersRevealDialog.prototype),
            {
                data: {
                    card: {
                        image: 'encounters/hidden-card.webp',
                        isFacedownCard: true,
                        isMinion: false,
                        name: 'Carta boca abajo',
                    },
                },
                readOnly: false,
            }
        );
        const markup = renderTemplate(dialog.renderContent());

        assert.ok(markup.includes(`.facedownImage="${BACK_CARD_ENCOUNTER}"`));
    });

    test('vertically centers the view-table button with the title', () => {
        const styles = McEncountersRevealDialog.styles
            .map(style => style.cssText)
            .join('');

        assert.match(
            styles,
            /\.title\s*\{[^}]*display:\s*flex;[^}]*align-items:\s*center;/su
        );
    });
});
