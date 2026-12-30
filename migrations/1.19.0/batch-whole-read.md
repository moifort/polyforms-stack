---
id: batch-whole-read
risk: review
stacks: [backend]
rule: rules/09-backend.md#storage
check: "bun test --isolate server/utils/user-documents.int.test.ts"
---

Take from `node_modules/@moifort/stack/templates/backend/server/utils/` the `findAllByUser` of
`oneDocumentPerUserAndKey` in `user-documents.ts`, and the two tests on batches in
`user-documents.int.test.ts`. A project with a version of its own compares the two: does its whole read stay
memoised when a batch of the same request already holds a write?

A whole collection read while a batch was being filled was kept for the request with its old values, and
`findOne` answered from it once the batch had committed. No journey known to hit it.

It costs one whole read more each time a request reads the collection again after it enlisted a write in a
batch, and nothing without a batch. Run the three families of tests: a read budget that moves names such a
request. Look at it before raising the budget, a read asked once and passed on is better.
