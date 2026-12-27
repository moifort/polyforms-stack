---
id: sweep-ages
risk: safe
stacks: [ios]
rule: rules/02-commits.md#several-sessions-on-one-project
check: "! test -f scripts/orchestrator-sweep.sh || grep -q 'oldest_change' scripts/orchestrator-sweep.sh"
---

Applies when the project has `scripts/orchestrator-sweep.sh`. Copy it from
`node_modules/@moifort/stack/templates/ios/scripts/`. A project that changed its own takes `modified_at`,
`oldest_change`, their two uses and the `holder` of a slot. It still only reads.

Verify: `scripts/orchestrator-sweep.sh --local` gives an age beside a tracked file left modified, a holder
for a slot on a named branch, and `holder unknown` for a detached one.
