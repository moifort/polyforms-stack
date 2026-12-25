---
id: board-texts
risk: safe
stacks: [ios]
rule: rules/18-design.md#board-first-the-app-in-sync
check: test -f scripts/board-texts.ts
---

Copy `scripts/board-texts.ts` from `node_modules/@moifort/stack/templates/ios/scripts/`, with the
project's app name in place of `{{APP_NAME}}`. Run it on the board's files at the next pass over the
board, and mark the sample content it lists with `data-sample`. It never fails a run. Does not apply
without a design board.
