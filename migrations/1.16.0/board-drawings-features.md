---
id: board-drawings-features
risk: safe
stacks: [ios]
rule: rules/18-design.md#board-first-the-app-in-sync
check: "grep -q '/Features/' scripts/board-drawings.ts"
---

Copy `scripts/board-drawings.ts` from `node_modules/@moifort/stack/templates/ios/scripts/`, with the project's app
name in place of `{{APP_NAME}}`. It now compares the components of the features too, and still only reports.
Does not apply without a design board.

Mark `data-component` first on the components several artboards draw, the next time each is drawn. The
components of the features no artboard names are counted, not listed: that count is not an agreement.
