---
id: renovate-lookup-log
risk: safe
stacks: [any]
rule: rules/12-ci.md#renovate-inventory
check: bun node_modules/@moifort/stack/migrations/1.8.0/renovate-lookup-log.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.8.0/renovate-lookup-log.ts` at the project root: it moves the
commit `.github/workflows/renovate.yml` pins to the one whose lookup prints Renovate's warnings when
it finds no inventory. The schedule and the rest of the file stay. A workflow that does not call the
shared one is left alone: does not apply.
