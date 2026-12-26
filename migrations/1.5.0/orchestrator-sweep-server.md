---
id: orchestrator-sweep-server
risk: safe
stacks: [ios]
rule: rules/18-design.md#comments-on-the-board
check: "! grep -qs pi6 scripts/orchestrator-sweep.sh"
---

Applies when the project has `scripts/orchestrator-sweep.sh`. Delete its last block, from the comment
`# pi6: a task running now` to the end, and drop `pi6` from the header comments. The block asked a
deleted container for its running tasks. The project's own docs drop the mention too
(`grep -rniE "holy(gemini|astra|claude)" docs`).

Verify: the check passes and `bash -n scripts/orchestrator-sweep.sh` succeeds.
