---
id: renovate-lookup-node24
risk: safe
stacks: [any]
rule: rules/12-ci.md#renovate-inventory
check: bun node_modules/@moifort/stack/migrations/1.16.0/renovate-lookup-node24.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.16.0/renovate-lookup-node24.ts` at the project root: it moves
the commit `.github/workflows/renovate.yml` pins to the one that uploads the inventory with
`actions/upload-artifact@v7`. The former one runs on Node 20, which GitHub has retired. The schedule and the
rest of the file stay. A workflow that does not call the shared one is left alone: does not apply.

Verify: run the inventory once on the pull request's branch, `gh workflow run renovate.yml --ref <branch>`. It
succeeds on the exact head without a warning about Node 20, and its artifact has that revision and
nothing unresolved.
