---
id: sentry-message-grouping
risk: review
stacks: [backend]
rule: rules/09-backend.md#observability
check: "bun test --isolate server/system/logger.unit.test.ts"
---

Take from `node_modules/@moifort/stack/templates/backend/server/system/` the fingerprint `reportToSentry` sets in
`logger.ts` when the line carries no `Error`, and the two tests that go with it in `logger.unit.test.ts` (the
grouping, the fingerprint an error names). A logger the project extended keeps its additions. A project whose
logger never calls `captureMessage` has nothing to do.

Sentry joins the logger's own stack to a message, the same for all of them: two unrelated warnings shared one
issue, and one warning could be cut between two.

Then read the calls: `grep -rnE "\.(warn|error)\(" server --include=*.ts`. A message that holds a value (an id, a
status, a name) now opens one issue per value: the message becomes constant, and the value goes to the context.

**What the person sees.** A problem still active opens a new issue, once. Say it in the pull request, and
resolve nothing in Sentry here.
