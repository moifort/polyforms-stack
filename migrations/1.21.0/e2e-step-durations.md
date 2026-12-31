---
id: e2e-step-durations
risk: review
stacks: [e2e]
rule: routines/e2e-nightly.md#the-setup-this-routine-assumes
---

In the project's runner (`android/e2e/run.sh`, `ios/e2e/run.sh`), once the report is written: copy the
`commands.json` of each journey to `<data dir>/runs/<date>/steps/<journey>.json`, then delete the `steps` folders
older than fourteen nights and nothing else. On iOS, `results` of `ios/e2e/ssh-entry.sh` adds these files to its
archive. A fast runner that already writes its own `commands.json` is copied the same way.

These files hold what a flow typed and the addresses of the test accounts: the private folder of the machine
only, mode 700, never an artifact, a commit or a report. No threshold and no alert is added.

Verify after two nights: two dates hold one file per journey, and the duration of a step is read in both.
A project whose runner deletes nothing yet checks the deletion on a made-up folder of twenty dates.
