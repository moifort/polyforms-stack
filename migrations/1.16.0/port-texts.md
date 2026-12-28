---
id: port-texts
risk: safe
stacks: [android]
rule: rules/19-android.md#copy
check: "test -f scripts/port-texts.ts"
---

Copy `scripts/port-texts.ts` from `node_modules/@moifort/stack/templates/android/scripts/`, with the project's
app name in place of `{{APP_NAME}}`. It only reports: no pull request and no check depends on it. It reads the
Kotlin of `android/app/src/main`: a project with other modules adds their folders. Does not apply when
Android does not look its texts up by the iOS source key.

The first run lists every difference at once, most of them wanted. Sort them in this pull request or leave
them to the next Android catch-up: a wanted one goes to `android/texts-not-ported.json` with its reason, a
forgotten one is ported by the catch-up, never here.
