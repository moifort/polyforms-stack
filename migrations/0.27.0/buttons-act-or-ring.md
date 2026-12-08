---
id: buttons-act-or-ring
risk: review
stacks: [ios]
rule: rules/10-ios.md#buttons-act-at-once-or-the-ring
check: "ls ios/*/Shared/Components/atoms/WorkingRing.swift >/dev/null 2>&1 && ! grep -qE 'ProgressView\\(|\\.disabled\\(' ios/*/Shared/Components/atoms/AsyncButton.swift ios/*/Shared/Components/atoms/AsyncToolbarButton.swift"
---

**What changes.** Two kinds of button. One that needs no answer (adding to a list, marking
read, a favourite, a follow) acts at once: its done state on the tap, the request behind, the
old state back with a shake if the server refuses; no ring. One whose next step waits on the
server (a save in a sheet, a sign-in, a connection, a payment, a scan) shows the one shared
working state: after 300 ms its label turns into `WorkingRing` for 0.5 s at least, never greyed,
never `.disabled`, never the system `ProgressView` inside the button. The template's
`AsyncButton` and `AsyncToolbarButton` used to swap the label for `ProgressView()` and disable
the control at once: both did what the rule now forbids.

**How to fix.**
1. Copy `templates/ios/ios/{{APP_NAME}}/Shared/Components/atoms/WorkingRing.swift` into the
   app's `Shared/Components/atoms/` (`WorkingRing`, `WorkingLabel`, `WorkingAccessory`,
   `.actionWorking`, `settleWorking`).
2. Replace the app's `AsyncButton.swift` and `AsyncToolbarButton.swift` with the template's
   (label in `WorkingLabel` + `.actionWorking`; the toolbar one gains `showsRing`). Keep any
   app-specific additions (an outcome, a haptic) on top.
3. Find the hand-made spinners and disabled buttons:
   `grep -rnE 'ProgressView\(\)' ios/ --include=*.swift` (keep those that load a page or a list,
   fix those inside a `Button` label) and
   `grep -rnE '\.disabled\((is)?(InProgress|Working|Saving|Deleting|Submitting)' ios/ --include=*.swift`.
   For each button, decide its kind: needs no answer → a plain `Button` updating local state at
   once and rolling back on refusal (`AsyncToolbarButton(showsRing: false)` in a bar); waits on
   the server → `WorkingLabel { … }` + `.actionWorking(isWorking)` (a row: `WorkingAccessory()`
   trailing), drop `.disabled(isWorking)` (a `.disabled` for invalid input stays).
4. Review: this is a judgement per button, which is why the risk is `review`.

**Check.** The `check` command passes (it covers the shared components only: the greps of step
3 also list whole pages disabled while they save, which this rule does not cover, so they are
reviewed by hand); on the simulator, a save in a sheet shows the ring only
past 300 ms and the button never greys; an add or a favourite changes on the tap with no ring.
