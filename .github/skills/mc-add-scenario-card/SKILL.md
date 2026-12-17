---
name: mc-add-scenario-card
description: Add a supplied encounter card to an existing scenario and verify its catalog and runtime behavior.
---

# Add a card to a scenario

Use this skill when the user invokes `/mc-add-scenario-card` or asks to add a scenario-owned encounter card to an existing scenario.

## Intake

1. Collect the scenario name or technical ID first. If missing, use `ask_user` to request it and resolve the scenario to one catalog record; ask if the name is ambiguous. Then collect the card data if it was not supplied.
2. Preserve the supplied card type, text, count, printed values, traits, symbols, image, and set name. Audit the complete card data for printed icon markers and map them using the [Printed icon audit](../mc-rrr-content-authoring/SKILL.md#printed-icon-audit). For a card marked unique (`[u]`), set `params.unique: true` and use a copy count of 1 without asking; clarify only if an explicitly supplied count conflicts. For encounter cards, configure an omitted printed Boost value as `0`; do not infer other facts from artwork. Ask when required card data or the intended setup/deck location is unclear.
3. If the card is meant to be a separately selectable modular set rather than a scenario-owned card, use `/mc-create-modular` or an existing modular-set entry instead; clarify if ownership is ambiguous.

## Authoring workflow

1. Read `.github/skills/repo-working-guidelines/SKILL.md`, `.github/skills/mc-rrr-content-authoring/SKILL.md`, and any matching specialized skills. Consult relevant rules through `docs/README.md` and applicable `.junie/guidelines/`; treat official rules as read-only.
2. Inspect the selected scenario module, nearby scenario cards, the shared encounter-card definitions under `packages/back/mc-data/seed/catalog/shared/`, `with-card-set.js`, normalization, and relevant scenario/runtime tests.
3. Define each card once as a named module-level `const`: in the scenario module when it is scenario-specific, or under `packages/back/mc-data/seed/catalog/shared/` when the same encounter card is used by multiple catalog configurations.
4. For a card intended for the encounter deck, add it to every intended config's `cards` as exactly `{count, card: cardConst}` and keep each array sorted by ascending numeric image code. For shared cards, import the single definition and use `withCardSet(sharedCard, SET_ID)` in each config; omit `params.set` from the shared definition and do not mutate it. Each config entry adds its own copies, even if a scenario also requires a set containing that card, so account for all included sources rather than assuming references are deduplicated. Use `config.setAsideCards` only when the card starts outside the encounter deck, following the supplied setup instructions.
5. Assign scenario-owned cards' printed set using the existing scenario convention and supplied data. Do not add the scenario's own ID to `config.sets` or `config.defaultSets`; those fields reference separately registered encounter-set configurations.
6. Implement abilities with exported `mc-shared` constants and generic effects. For a referential lookup by exact printed name, use `TARGET_BY_TITLE` with `title` and explicit `locations`; `title` also supplies the referential name, so do not duplicate it in `condition.name`. Use `condition` only for additional filters. Do not prefilter it with a type selector such as `TARGET_MINION`. `TARGET_CARD` is context-only, while `TARGET_CONDITION_CARD` is reserved for generic condition searches whose types or locations cannot be expressed more narrowly. For other selections, use the narrowest selector that includes all permitted candidates and avoid manual card-type checks. Keep setup-specific behavior in the proper scenario card and timing window; implement a reusable runtime effect only if the existing engine cannot express the text. In Spanish encounter-card text, «mostrar/muestra» means the game action reveal: use `EFFECT_REVEAL_ENCOUNTER`, not display-only `EFFECT_SHOW_CARDS` or `showSelectedCard`. If the text also asks to show all cards discarded by `EFFECT_DISCARD_UNTIL`, set `showDiscardedCards: true` and then reveal the matched card normally; put a printed “Then” effect in the reveal's `thenEffect`. For deck searches, follow the shared [Searching and looking at decks](../mc-rrr-content-authoring/SKILL.md#searching-and-looking-at-decks) rule: do not add a separate shuffle when the search effect already shuffles after resolution, even if the printed text says “shuffle the deck”; add an explicit shuffle only when the search mechanism does not shuffle automatically.
   Represent “Enters play with N counters” using an `ABILITY_CONSTANT` on `TRIGGER_CARD_ENTER_PLAY` and `EFFECT_PLACE_COUNTERS`, not a Forced Response. For removal effects, use only the printed card-characteristic filter and let counter removal resolve to zero when a matching card has no counters; do not add a `counters: '>0'` condition.
7. Test normalized card data, exact copy counts and set name per config, image ordering, the expected total copies in scenario creation from all included sources, and any new runtime behavior through the actual context. Keep all tests in each test file inside one `describe` block.
8. Run relevant tests and the backend suite with `npm test`; run `npm run lint` when code or tests change. Fix regressions before finishing and report the scenario card added.

For the Villain, main schemes, and setup-only scenario core, use `/mc-create-scenario`. For a fully selectable encounter set, use `/mc-create-modular`.
