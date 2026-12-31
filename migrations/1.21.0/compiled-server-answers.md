---
id: compiled-server-answers
risk: review
stacks: [backend]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.21.0/compiled-server-answers.ts --check
---

For the projects whose Dockerfile compiles the server with `bun build --compile`; the others have nothing to do.

Run `bun node_modules/@moifort/stack/migrations/1.21.0/compiled-server-answers.ts` at the project root. It adds
what is missing and overwrites nothing: `scripts/check-server-answers.ts`, `scripts/server-compile.ts` and its
test, the `server:check` command, the `test-server` workflow on pull requests, and one step in Deploy after
`bundle:check`. A project without `bundle:check` applies `bundle-schema` (1.11.0) first.

Then, at the top of `scripts/check-server-answers.ts`:

- `SETTINGS`: a made-up value for each setting the server requires at start. Never a real one, never a
  secret of the repository, and Sentry stays on, towards `127.0.0.1`;
- `DOORS`: the routes answered without a sign-in, with the status expected (a webhook that refuses an empty
  body). None that calls a paid service or writes.

Verify: `bun run build && bun run server:check` answers each door. Then prove it can fail: a door given another
status makes it exit 1. The `Server` check is green on the pull request; it becomes a required check
only by the person's hand. The first Deploy after the merge applies Terraform, once: its workflow changed.
A request that reads Firestore is not covered.
