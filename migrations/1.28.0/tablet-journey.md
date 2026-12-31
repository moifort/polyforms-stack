---
id: tablet-journey
risk: review
stacks: [ios]
rule: rules/07-appstore.md#captures-and-panels
---

Applies to an app that runs on the iPad: `grep -rhE 'TARGETED_DEVICE_FAMILY = "?1,2' ios --include=project.pbxproj`
answers. No answer: the app is for the iPhone alone, there is nothing to do.

1. **The panels.** Without a 13" iPad set (2064x2752) for every language, the next submission is refused. Capture the
   screens on the 13" iPad simulator from the fixtures, lay them out as the phone's, commit them beside the phone's.
   In the upload script, add the display type `APP_IPAD_PRO_3GEN_129`, and read every panel, its size included, before
   the first call that changes the store.
2. **The nightly journey**, in a project that plays the iOS side of `e2e-nightly`. Add one flow, or one test, on the
   fixtures: the main page upright then wide, the sidebar and one of its lists, the action the tablet puts elsewhere.
   The runner plays it last, with the build it already has: it turns the phone's simulator off, boots the smallest
   iPad simulator the Mac has, and turns it off after. A missing iPad makes the run red, with the reason in the report.

Verify: the upload script's check counts both sets in every language once a version can be edited, and the runner's
tablet part alone is green twice in a row, then red when an assertion of the flow is broken on purpose.
