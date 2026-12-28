---
id: android-refused-permission
risk: review
stacks: [android]
rule: rules/19-android.md#permissions
---

**How to find it.** `grep -rnE "RequestPermission|requestPermissions|shouldShowRequestPermissionRationale"
android/app/src/main`: each screen that asks for the camera, the notifications or the microphone.

**How to fix it.** One pure function for all of them, as the rule describes it, with its three unit tests:
never asked asks, refused once asks again, refused for good opens the settings. Each screen hands it the
answer and carries out what it says, then reads the permission again when it resumes. A button that does
nothing after two refusals is the fault this looks for.

Does not apply to a project whose Android app asks for no permission.

Verify: the unit tests in `build-android`. On a phone when one is there: refuse twice, press the button,
allow in the settings, come back, and the screen works.
