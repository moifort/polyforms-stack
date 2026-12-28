---
id: nightly-failure-stepped-over
risk: safe
stacks: [backend]
rule: rules/09-backend.md#external-apis-and-shared-helpers
check: "bun test --isolate server/utils/nightly-pass.unit.test.ts"
---

Take from `node_modules/@moifort/stack/templates/backend/server/utils/` the `try` around `onFailure` in
`nightly-pass.ts`, with its logger, and copy `nightly-pass.unit.test.ts`, keeping the tests the project added. Its budget test
moves the clock itself: on a busy runner, the real one spent the 15 ms before the first reader started.
A project without these files has nothing to do.

A failure whose own recording threw (the database refusing the write, say) ended the run for every reader not
yet reached. It is now logged as an error, and the pass goes on.
