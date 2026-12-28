---
id: fake-update-undefined
risk: review
stacks: [backend]
rule: rules/09-backend.md#tests
check: "test $(grep -c 'rejectUndefined(data' server/test/fake-firestore.ts) -ge 4"
---

Copy `server/test/fake-firestore.ts` and `server/test/fake-firestore.int.test.ts` from
`node_modules/@moifort/stack/templates/backend/`. A project that extended its fake keeps its additions and
takes the `rejectUndefined` line of the two `update`, alone and in a batch. A `update` it added to the
transaction takes the same line.

Does not apply to a project that sets `ignoreUndefinedProperties` on its Firestore: production accepts there
what the fake would refuse.

Then run the three test families. A test that turns red on `Cannot use "undefined" as a Firestore value`
found an update production refuses: the write is fixed (the field left out, or removed with
`FieldValue.delete()`), never the test.
