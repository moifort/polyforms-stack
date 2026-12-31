---
id: test-job-timeouts
risk: safe
stacks: [backend]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.21.0/test-job-timeouts.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.21.0/test-job-timeouts.ts` at the project root: each job of
`test-unit.yml`, `test-int.yml` and `test-feat.yml` without a limit gets `timeout-minutes: 10`. A limit the project
set stays. A file written another way is refused and changed by hand.

First read how long these jobs last (`gh run list --workflow deploy.yml`, then `gh run view <id>`): under a minute
in the projects measured. One that comes near ten minutes sets its own limit, at twice its usual time.
