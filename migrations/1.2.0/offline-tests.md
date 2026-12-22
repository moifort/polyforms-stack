---
id: offline-tests
risk: review
stacks: [any]
rule: rules/09-backend.md#tests
check: bun node_modules/@moifort/stack/migrations/1.2.0/offline-tests.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.2.0/offline-tests.ts` at the project root: it
adds `scripts/offline-tests.ts` and preloads it from the `[test]` section of `bunfig.toml`,
keeping the section's other settings and any preload already there.

Then run the test families separately (`bun run test:unit`, `bun run test:int`,
`bun run test:feat`, or `bun test` where the project has one). A test that now fails with
`network call in a test: <METHOD> <url>` was reaching a third party: mock the module that makes
the call so it answers a fixed value, in that test file or in a helper its family shares. Never
allow the host in the guard to get to green, and never remove the preload. A suite that
exercises a real third party on purpose (a bench, a contract check) is a script outside
`bun test`, run by hand.

Verify: the check passes, every family is green, and no log line says `network call in a test`.
