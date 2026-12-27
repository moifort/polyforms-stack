---
id: fake-batch-writes
risk: review
stacks: [backend]
rule: rules/09-backend.md#tests
check: "grep -q 'applyTogether' server/test/fake-firestore.ts"
---

Copy `server/test/fake-firestore.ts` and `server/test/fake-firestore.int.test.ts` from
`node_modules/@moifort/stack/templates/backend/`. A project that extended its fake keeps its additions and
takes `applyTogether`, `enlistedSet`, their three uses, and the two `Timestamp` lines of `resolveWrite`
and `rejectUndefined`.

Then run the three test families. A test that turns red on `Cannot use "undefined" as a Firestore value`
found a batch or a transaction that production refuses whole: the write goes through
`withoutAbsentFields`, the test stays. One that compared a stored `Timestamp` now compares a `Date`,
which is what the converter gives.

Verify: `bun test --isolate fake-firestore` passes, and fails with the project's former fake.
