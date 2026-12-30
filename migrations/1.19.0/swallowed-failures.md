---
id: swallowed-failures
risk: review
stacks: [backend]
rule: rules/09-backend.md#observability
check: "bun scripts/check-rules.ts swallowed-failure"
---

Take the check `swallowed-failure` and its `saysIgnored` from
`node_modules/@moifort/stack/templates/backend/scripts/check-rules.ts`; a script the project extended keeps
its additions. Then `bun scripts/check-rules.ts swallowed-failure` lists every `.catch` with an empty body
under `server/`, tests apart.

For each, read what fails there:

- a write, or a call whose failure costs something (a cache left empty is a paid call made again): log it at
  `warn` with a constant message and the `error`. Never the content that was being written;
- a failure without a consequence (a cache warmed ahead): `// ignored: <why>` inside the catch, with the real
  reason. Not a way to get to green.

The answer to the reader does not change. A `warn` that then appears in Sentry is a failure that was there
already: say it in the pull request, and fix its cause apart. `.catch(() => undefined)` gives a value and is
not concerned.
