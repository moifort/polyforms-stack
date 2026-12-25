---
id: outbound-calls
risk: review
stacks: [backend]
rule: rules/09-backend.md#external-apis-and-shared-helpers
check: bun scripts/check-rules.ts outbound-deadline direct-fetch
---

**Bring the helpers.** From `node_modules/@moifort/stack/templates/backend/`: `isTimeout` and
`fetchPublic` of `server/utils/fetch.ts` with `server/utils/fetch.int.test.ts`, and the checks
`outbound-deadline` and `direct-fetch` of `scripts/check-rules.ts` with the functions they use. A project
that already has a `fetchPublic` keeps it, once it passes those tests.

**Then run the check and fix what it lists:**

1. A call without a deadline takes a `signal` or a `timeout` under the `timeout` of
   `infra/function.tf`, with what happens when it passes (a retry, a log line). Look too at what the
   check cannot see: a client library with its own option, a batch of lookups with no total.
2. A `fetch` in a domain moves to the client of its API under `server/system/`, or becomes
   `fetchPublic` when the address comes from a model, a page or a person.
3. A retry that tests `error.name` on a `$fetch` error never fires on a timeout: it uses
   `isTimeout`. Before turning it on, add up the deadlines with the retries, and decide whether a paid
   call may be sent twice.
4. A lookup that catches its own timeout and answers an empty list tells its caller, so that the source
   is given up for the rest of the request.

Verify: the check passes, and each client has a test against a local server that never answers.
