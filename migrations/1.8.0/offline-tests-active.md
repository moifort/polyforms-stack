---
id: offline-tests-active
risk: review
stacks: [any]
rule: rules/09-backend.md#tests
check: bun node_modules/@moifort/stack/migrations/1.2.0/offline-tests.ts --check
---

The check of `offline-tests` passed with a `preload` line commented out, or set outside `[test]`: the
tests then reach the network and CI stays green. It now reads `bunfig.toml` as Bun does.

Run the check. When it fails, run `bun node_modules/@moifort/stack/migrations/1.2.0/offline-tests.ts`,
then the test families separately, and mock what they now refuse, as the `offline-tests` migration
says. The section's other settings and preloads stay.
