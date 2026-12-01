---
id: e2e-phone-lock
risk: review
stacks: [android]
rule: routines/e2e-nightly.md#the-setup-this-routine-assumes
check: "! test -f android/e2e/run.sh || grep -q 'phone.lock' android/e2e/run.sh"
---

**What changes.** The nightly E2E phone can be borrowed from the person's computer
(`android/e2e/remote-adb.sh`), and the night run and a borrow never hold it together: both take
`<data dir>/phone.lock`.

**How to fix.**

1. Copy `android/e2e/adb-relay.py` and `android/e2e/remote-adb.sh` from the reference project.
   In `remote-adb.sh` set `CONTAINER` (the container that holds the phone on USB) and the data
   directory in `holder()`; in `adb-relay.py` the default `E2E_DATA` and the adb wrapper path.
2. In `run.sh`, after `abort()` is defined and before the phone step, add the lock block
   (`LOCK`, `HOLDER`, the `adb()` function that runs `command adb "$@" 9>&-`, `exec 9>>"$LOCK"`,
   the 15 minute wait, the take-back of a borrow two hours old, the `abort` otherwise, then the
   holder line). Add `9>&-` to the Maestro call and to the `timeout 60 sh -c '... adb get-state'`
   wait: a process that inherits fd 9 keeps the lock after the run.
3. Document the borrow under "Running" in `android/e2e/README.md`.

**Check.** `grep -q phone.lock android/e2e/run.sh`; from the workstation, `remote-adb.sh up`,
`remote-adb.sh run adb devices` lists the phone, `remote-adb.sh up` from a second shell is refused,
then `remote-adb.sh down`.
