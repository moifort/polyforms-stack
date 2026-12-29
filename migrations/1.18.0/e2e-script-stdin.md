---
id: e2e-script-stdin
risk: review
stacks: [android]
rule: routines/e2e-nightly.md#the-setup-this-routine-assumes
---

Applies to a project whose end-to-end scripts call `adb shell` (`grep -rln "adb" android/e2e --include=*.sh`). Each
script run by itself gets `exec </dev/null` at its top, after `set`, unless it reads its standard input on
purpose. Redirecting one block of it leaves the rest exposed, a partial replay for instance. The verdicts do
not change.

Verify by `bash -s`, as the runbook starts it, the script followed by `echo "exit $?"`: the line shows on a
green suite and on a red one, with the real code. `adb shell` swallowed it, and a red run answered 0.
