---
id: shared-rebuilds
risk: review
stacks: [backend]
rule: rules/09-backend.md#read-models
---

Applies to a project where several requests join one rebuild of a read model: a `Map` of promises in
front of a projection, often in a `query.ts` (`grep -rnE "new Map<string, .*Promise<" server --include=*.ts`).
Without one, nothing to do: the helper is there the day a screen needs it.

Copy `server/system/shared-rebuild.ts` and its unit test from
`node_modules/@moifort/stack/templates/backend/`, and replace the project's own sharing by `sharedRebuilds`, with
the `builtAt` taken before the first read and the `changedAt` of the stamp the request read. A
rebuild joined whatever the stamp says gives a reader the state from before their own change.

Verify, on each read model: a test holds a rebuild after its reads, changes a record, stamps, reads
again and finds the change; another sends simultaneous reads without a change and counts one rebuild.
