---
id: board-checks
risk: safe
stacks: [ios]
rule: rules/18-design.md#board-first-the-app-in-sync
check: "test -f scripts/board-index.ts && test -f scripts/board-drawings.ts"
---

Copy `scripts/board-index.ts` and `scripts/board-drawings.ts` from
`node_modules/@moifort/stack/templates/ios/scripts/`, with the project's app name in place of `{{APP_NAME}}`. Both
only report and stay out of CI. Does not apply without a design board.

- `board-index.ts` runs after each write of the board. Its first run lists what is already missing: look at
  each file before giving it a place, it may be another session's draft.
- `board-drawings.ts` runs at each pass over the board, from the commit of the pass before. It finds an
  artboard by the `data-component` of the element that draws the component, so a board that marks none
  answers `artboards not found`: mark an element the next time it is drawn, not all at once.
