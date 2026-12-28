---
id: firestore-values-kept
risk: review
stacks: [backend]
rule: rules/09-backend.md#storage
check: "bun test --isolate server/utils/firestore.int.test.ts"
---

Take from `node_modules/@moifort/stack/templates/backend/server/utils/` the `pruneUndefined` of
`firestore.ts` with its `isPlainObject` import, and the `withoutAbsentFields` tests of
`firestore.int.test.ts`. A project that extended either file keeps its additions.

`withoutAbsentFields` turned every class instance but a `Date` into a map: `FieldValue.serverTimestamp()`
was stored as `{}`, `FieldValue.increment(1)` as `{ operand: 1 }`, a `Timestamp`, a `GeoPoint`, a reference
or bytes as their inner fields. They now reach Firestore as they are.

Then read the writes that go through `withoutAbsentFields`, `setInBatches` or the factories of
`user-documents.ts`:

- one that passes such a value: what it stored so far is a map, in production. Report the collection and the
  field, never rewrite the data in this upgrade;
- one that passes an instance of a class of the project: it was stored as a map, and Firestore now refuses it.
  Pass a plain object.
