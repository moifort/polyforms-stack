---
id: graphql-replay
risk: safe
stacks: [backend]
rule: rules/11-ops.md#api-evolution
check: "test -f scripts/replay-operations.ts && grep -q graphql:replay package.json && bun test --isolate scripts/replay-operations.unit.test.ts"
---

Copy `replay-operations.ts` and `replay-operations.unit.test.ts` from
`node_modules/@moifort/stack/templates/backend/scripts/` to `scripts/`, and add to `package.json`:
`"graphql:replay": "bun scripts/replay-operations.ts"`. No workflow runs it: the dependency routine does, on the
branch that moves `graphql` or `@apollo/server`.

When `server/system/graphql-server.ts` gives Apollo a `validationOptions` or a `maxRecursiveSelections`, copy it to
`SERVER_OPTIONS` at the top of the script. Operations kept elsewhere than under `ios/` and `android/`, or
release tags of another form than `v*`, `ios-v*` and `android-v*`: set the paths or `RELEASES`. A project
without an app that sends GraphQL is not concerned.

Verify: `git fetch --tags && bun run graphql:replay` says there is nothing to compare. With a commit from before
an upgrade of `graphql` as argument, it counts the operations.
