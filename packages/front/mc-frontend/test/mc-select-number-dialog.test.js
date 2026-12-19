import assert from 'node:assert/strict';
import {describe, test} from 'node:test';

globalThis.HTMLElement ??= class {};
globalThis.window ??= {
    customElements: {
        define() {},
    },
};

const {McSelectNumberDialog} = await import(
    '../src/components/dialog/mc-select-number-dialog/mc-select-number-dialog.js'
);

describe('McSelectNumberDialog layout', () => {
    test('limits the dialog width and centers the number field', () => {
        const styles = McSelectNumberDialog.styles
            .map(style => style.cssText)
            .join('\n');

        assert.match(
            styles,
            /:host\s*\{[^}]*box-sizing:\s*border-box;[^}]*width:\s*min\(400px,\s*calc\(100vw\s*-\s*48px\)\)/su
        );
        assert.match(
            styles,
            /\.number-field\s*\{[^}]*width:\s*min\(100%,\s*20rem\);[^}]*margin-inline:\s*auto/su
        );
        assert.match(
            styles,
            /input\s*\{[^}]*box-sizing:\s*border-box;[^}]*width:\s*100%/su
        );
    });
});
