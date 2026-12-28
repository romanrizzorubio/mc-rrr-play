import {css} from 'lit-element';

export default css`
    :host {
        box-sizing: border-box;
        width: min(400px, calc(100vw - 48px));
    }

    .number-field {
        display: grid;
        gap: 0.5rem;
        width: min(100%, 20rem);
        margin-inline: auto;
    }

    input {
        box-sizing: border-box;
        font: inherit;
        padding: 0.5rem;
        width: 100%;
    }
`;
