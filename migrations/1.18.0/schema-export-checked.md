---
id: schema-export-checked
risk: review
stacks: [backend]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.18.0/schema-export-checked.ts --check
---

First, on `main` as it is: `bun run generate:graphql`, then `git diff --exit-code shared/schema.graphql`. A
difference is a schema the apps do not know about: read it, run `bun run schema:check`, and commit the export
before the step. A field it removes without a deprecation is put back in the code, never dropped here.

Then run `bun node_modules/@moifort/stack/migrations/1.18.0/schema-export-checked.ts` at the project root: the
`unit` job of `.github/workflows/test-unit.yml` exports the schema again after `nitro prepare`, and fails on a
difference. A project without `generate:graphql` or `shared/schema.graphql` is not concerned.

Verify it can fail: remove a field from the code without exporting, run the two commands of the step, and the
second exits 1. Put the field back.
