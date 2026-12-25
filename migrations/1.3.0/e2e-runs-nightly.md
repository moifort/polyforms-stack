---
id: e2e-runs-nightly
risk: review
stacks: [ios, android, e2e]
rule: rules/01-workflow.md#no-end-to-end-run-in-a-session
---

**What changes.** Sessions no longer play the end-to-end suites, before a push included. A project
where nothing else plays them is left with the release gate alone.

**How to find it.** Does the project have a suite? `ls ios/e2e android/e2e .maestro 2>/dev/null`. No
suite: does not apply. Then what plays it every night: a scheduled task made from
`stack/routines/e2e-nightly.md`, or a workflow with a schedule
(`grep -ln "cron" .github/workflows/*.yml`, then read whether it plays the suite). A routine file in
the repository proves no task: look at the task and at its last run.

**How to fix.** Nothing plays it: tell the person, with the date of the last run found. Never create
a schedule, start a suite or add a paid runner on your own.

The task made from `e2e-nightly.md` also changes its limit: the Android run goes from 20 to 40
minutes. Whatever wraps it (a service timeout, a supervisor) must allow more than that, the wait for
the phone included.
