---
id: sentry-stackless-errors
risk: review
stacks: [backend]
rule: rules/09-backend.md#observability
check: "grep -q error.name server/system/logger.ts && bun test --isolate server/system/logger.unit.test.ts"
---

Follows `sentry-message-grouping` (1.18.0), which only covers the lines without an error. Take from
`node_modules/@moifort/stack/templates/backend/server/system/` the `hasStack` function of `logger.ts`, the
fingerprint `reportToSentry` sets with it, and the test on a real `AbortSignal.timeout` in
`logger.unit.test.ts`. A fingerprint the error carries still comes first, and an error with a stack gets none.

Under Bun, the timeout of a `fetch` is thrown with an empty stack: Sentry had « The operation timed out. » alone
to group it by, and the slow answers of every service were one issue. Ignoring it for one hid the others.

**What the person sees.** Each lookup still slow opens an issue of its own, once. Say it in the pull request,
and resolve nothing in Sentry here.
