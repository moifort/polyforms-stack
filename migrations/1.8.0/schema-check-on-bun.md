---
id: schema-check-on-bun
risk: safe
stacks: [backend]
rule: rules/11-ops.md#api-evolution
check: "! grep -q 'schema:check.*graphql-inspector' package.json || grep -q 'schema:check.*bun --bun graphql-inspector' package.json"
---

GraphQL Inspector's command starts on the machine's Node, whose version decides the result: on Node 20
it stops on `Promise.withResolvers`. In `package.json`, `schema:check` starts with
`bun --bun graphql-inspector diff` instead of `graphql-inspector diff`, the rest unchanged.

Verify: `bun run schema:check` passes without a change of the schema, and fails when a field that is
not deprecated is removed from `shared/schema.graphql` (put it back after).
