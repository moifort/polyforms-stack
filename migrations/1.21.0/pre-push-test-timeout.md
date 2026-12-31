---
id: pre-push-test-timeout
risk: safe
stacks: [ios]
rule: rules/04-push.md#before
check: "! grep -E 'bun test ' scripts/pre-push.sh 2>/dev/null | grep -v -- '--timeout 30000' | grep -q ."
---

In `scripts/pre-push.sh`, the three `bun test` lines gain `--timeout 30000`. Nothing else changes: not
`package.json`, not a workflow, where Bun's five seconds stay.

A machine that several sessions load at once stops a sound test at five seconds, and the push with it. A test
that never ends still fails, twenty-five seconds later. A project without `scripts/pre-push.sh` is not
concerned. A longer limit the project already set there stays, noted.
