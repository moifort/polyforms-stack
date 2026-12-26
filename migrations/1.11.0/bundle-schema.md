---
id: bundle-schema
risk: review
stacks: [backend]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.11.0/bundle-schema.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.11.0/bundle-schema.ts` at the project root: it adds
`scripts/check-bundle-schema.ts`, the `bundle:check` script and its step in Deploy, right after the
build.

Then play it here, `bun run generate:graphql && bun run build && bun run bundle:check`, before the merge:

- a setting the project's server requires as it starts goes into `PLACEHOLDERS`, with a made-up value,
  never a production one;
- the script asks the server built by `createApolloServer` (`server/system/graphql-server.ts`). A
  project that names it otherwise, or closes introspection, adapts `load`.

Verify it can fail: rename the chunk of the schema under `.output/server/chunks/`, run it again, and it
exits 1. Do it in the same commit as `terraform-since-last-deploy`: each change of `deploy.yml`
applies Terraform once.
