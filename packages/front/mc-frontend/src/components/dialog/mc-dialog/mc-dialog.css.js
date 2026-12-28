import { css } from 'lit-element';

export default css`
  :host {
    display: block;
  }

  .dialog {
    max-width: 1200px;
  }
  md-dialog.dialog.large {
    box-sizing: border-box;
    width: min(800px, calc(100vw - 48px));
    max-width: calc(100vw - 48px);
    max-height: min(780px, calc(100vh - 48px));
    min-height: 0;
  }
  div.dialog.large {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 100%;
    max-height: min(700px, calc(100vh - 96px));
    min-height: 0;
    overflow: hidden;
  }
  div.dialog.large > .title,
  div.dialog.large > .actions {
    flex: 0 0 auto;
  }
  div.dialog.large > .content {
    box-sizing: border-box;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
  }
  div.dialog.card-type-options {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    max-height: min(700px, calc(100vh - 96px));
    min-height: 0;
    overflow: hidden;
  }
  div.dialog.card-type-options > .title,
  div.dialog.card-type-options > .actions {
    flex: 0 0 auto;
  }
  div.dialog.card-type-options > .content {
    box-sizing: border-box;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }
  div.dialog.card-type-options > .content > mc-card,
  div.dialog.card-type-options > .content > .context-cards {
    flex: 0 0 auto;
  }
  div.dialog.pay-cost > .content {
    padding-right: 16px;
  }
  
  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 0 8px;
    font-family: var(--mc-font-title, sans-serif);
    font-size: 24px;
  }

  .title > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .dialog-responsible-player {
    margin: 0 0 12px;
    font-family: var(--mc-font-title, sans-serif);
  }

  .subtitle,
  .footer {
    font-family: var(--mc-font-title, sans-serif);
  }

  .subtitle {
    overflow-wrap: anywhere;
  }
  
  .content {
    text-align: center;
  }

  .content > mc-card[horizontal] {
    margin-inline: auto;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }
`;
