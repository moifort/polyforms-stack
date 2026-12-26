---
id: ci-autofix-daily
risk: review
stacks: [any]
rule: routines/ci-autofix.md#one-pass-a-day
---

**What changes.** The `ci-autofix` routine runs once a day at 11:00 (Paris), not every 30
minutes: the session that pushed already follows its CI to the end and fixes forward, so the
routine only repairs what is left red, and the red runs nobody pushed.

**How to fix.** On the server host that runs the routine (a systemd timer `tache@ci-autofix`):

1. `sudo systemctl edit --full tache@ci-autofix.timer` (or the timer file itself): replace the
   `OnCalendar=*:00/30` line with `OnCalendar=*-*-* 11:00:00 Europe/Paris`; keep `Persistent=true`.
2. `sudo systemctl daemon-reload && sudo systemctl restart tache@ci-autofix.timer`.
3. The gate script (`detect.sh`) does not change; refresh the prompt from
   `stack/routines/ci-autofix.md` after `stack sync`.
4. In the project's `CLAUDE.md` and runbooks, replace « every 30 minutes » or « every half hour »
   for ci-autofix with « once a day at 11:00 ».

**Check.** `systemctl list-timers 'tache@ci-autofix*'` shows the next run at 11:00, and
`grep -rni "30 minutes\|half hour" CLAUDE.md docs | grep -i ci-autofix` answers nothing.
