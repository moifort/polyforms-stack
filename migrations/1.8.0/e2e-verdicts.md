---
id: e2e-verdicts
risk: review
stacks: [ios, android, e2e]
rule: rules/16-routines.md#rules
---

Applies to a project with end-to-end suites (`ios/e2e`, `android/e2e`). In their scripts and flows:

1. **The cleanup's own code** is logged, and the script fails when the journeys or the cleanup did.
   Check the four cases.
2. **Each flow closes what the one before left open.** Make the scan flow fail: the flows after it give
   their own verdict.
3. **The test photo** is found by what it is; not found, the suite stops before the scan. Add a photo
   dated in the future to the library, never empty it.
4. **No touch by position**: `grep -rnE "point:" ios/e2e android/e2e`. Each becomes a label or an id.
5. **The proof that the APK was tested today** reads the stamp of the supervisor's run, tied to the
   project and its local date. Absent, out of date or already used, it is refused.
6. **The launcher** stops on an empty worktree path before any lock, and its direct SSH link to the
   Mac takes `-F /dev/null` with a checked host key.

Verify with a whole run, by the nightly task, never in the session.
