---
id: migration-numbers
risk: safe
stacks: [backend]
rule: rules/11-ops.md#migrations
check: "bun test --isolate server/system/migration/migrations/index.unit.test.ts"
---

Copy `server/system/migration/migrations/index.unit.test.ts` from
`node_modules/@moifort/stack/templates/backend/`. It refuses a number missing or taken twice in the list of
migrations. The runner and the stored version do not change. A project that keeps its list elsewhere
adapts the import.

A red on the first run: a number missing may be on another branch or in a commit not pushed, which has to
land first. A migration not deployed yet is renumbered; one already deployed never is, and a hole left by
one that was abandoned is taken by the next migration only if nothing above it is deployed. Otherwise stop
and report it.
