---
id: concurrent-writes
risk: review
stacks: [backend]
rule: rules/09-backend.md#storage
check: grep -q "revise:" server/utils/user-documents.ts
---

Copy `revise` of `oneDocumentPerUser` from
`node_modules/@moifort/stack/templates/backend/server/utils/user-documents.ts`, with
`server/utils/user-documents.int.test.ts`. A project without this helper does not need the copy, but
the three points below apply.

1. **Read, then saved.** `grep -rnE "\.save\(|save[A-Z][A-Za-z]*\(" server --include=*.ts`: each document
   read earlier in the same function, a nightly pass included, goes through `revise` or
   `transactionally`. The read budget of its test grows by one.
2. **Written after a model answered.** The answer is merged into the document as it is then, field by
   field, the person's corrections kept.
3. **Subscriptions.** The command that records a store transaction or notification compares it with what
   is stored, in one transaction, by the rule's order. A document without a purchase date is
   replaced only by a transaction at least as recent as its period.

Each write added here, `revise` included, calls the one function by which its repository forgets what the
request remembers of the document, as `save` and `remove` do: read, revise, read again in one request
gives the new value.

Verify: for each, a test changes the document between the read and the write, and the change stays.
