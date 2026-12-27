---
id: request-caches
risk: review
stacks: [backend]
rule: rules/09-backend.md#storage
check: "! test -f server/utils/user-documents.ts || grep -q 'enlisted' server/utils/user-documents.ts"
---

1. **Lookups grouped.** Copy `server/utils/user-documents.ts` and `server/utils/user-documents.int.test.ts`
   from `node_modules/@moifort/stack/templates/backend/`. A project that extended the helper takes `findOne`,
   `readTogether`, `gather`, `forget` and `forgetAll`. Nothing changes without a `cacheTag`. With one,
   `findOne` remembers its answer for the request, so a write of the same collection that does not go
   through the helper (a transaction, a batch filled by hand) now calls its `forget`, with the batch when
   there is one: `grep -rnE "tx\.(set|update|delete)|batch\.(set|update|delete)" server --include=*.ts`.
2. **One forget function.** In each repository that remembers a read of its own
   (`grep -rlE "memoizedPerRequest|evictFromRequestCache" server --include=*.ts`), `save`, `revise` and `remove`
   call the same function. One that already does stays as it is.
3. **Lists on a fresh projection.** For a list whose rows ask a lookup each, assert `docReads` on a request
   served by a fresh projection, not only on the one that rebuilds it.

Verify: for each repository with a `save` and a `revise`, a test reads, revises, then reads again in one
request and finds the new value, for the document and for each list it is in.
