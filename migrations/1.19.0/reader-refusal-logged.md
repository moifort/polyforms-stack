---
id: reader-refusal-logged
risk: review
stacks: [backend]
rule: rules/09-backend.md#observability
check: "bun test --isolate server/middleware/auth.int.test.ts"
---

Take from `node_modules/@moifort/stack/templates/backend/server/`:

- `system/auth/firebase-id-token.ts`, new;
- in `middleware/auth.ts`, `refuseReader` and its two calls, for a missing token and for the `catch` around
  `verifyIdToken`. A middleware the project extended keeps its additions;
- in `middleware/auth.int.test.ts`, the block "the gate of the readers" and the mock of the logger.

**The answer does not change**: 401, with the same two messages. The line holds the reason alone; nothing of
the token, the account or the library's message is added to it. It stays at `info`, Google's keys that could
not be downloaded included.

Answering 503 for that last case is not part of this: it waits for the person, once the iOS and Android apps
are known to handle it.

Verify after the deploy: a request without a token to `/graphql` answers 401, and one line `reader refused`
with `missing-token` is in Cloud Logging.
