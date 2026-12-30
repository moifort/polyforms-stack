---
id: android-crash-names
risk: review
stacks: [android]
rule: rules/19-android.md#tooling
check: "grep -q 'io.sentry.proguard-uuid' android/app/src/main/AndroidManifest.xml && grep -q 'upload-proguard' .github/workflows/release-android.yml"
---

R8 renames the classes of a release build. Until Sentry holds the mapping, every crash reads as `a.b.c`.

1. **The Sentry project** `<app>-android` exists and its DSN is the repository secret `ANDROID_SENTRY_DSN`. Creating
   a project needs a member's session: when it is missing, ask the person.
2. **The manifest**, beside the other `io.sentry` entries of `<application>`:
   `<meta-data android:name="io.sentry.proguard-uuid" android:value="${sentryMappingUuid}" />`.
3. **`android/app/build.gradle.kts`**: `manifestPlaceholders["sentryMappingUuid"] = ""` in `defaultConfig`, and
   `manifestPlaceholders["sentryMappingUuid"] = System.getenv("SENTRY_MAPPING_UUID") ?: ""` in the `release` build type
   alone, so the id never invalidates the cached debug tasks. A build type made with `initWith(release)` sets it back
   to `""`. A project that prefixes its variables keeps its prefix, the same in the workflow.
4. **`release-android.yml`**: copy the steps « Name the mapping of this build », « Cache sentry-cli », « Install
   sentry-cli » and « Send the R8 mapping to Sentry » from the template, the first before the Gradle build, the three
   others before the upload to Play.
5. **The nightly Sentry brief**, where the project keeps one that lists its Sentry projects: add `<app>-android`.

Verify on a local `:app:bundleRelease` with the variable set: the id is in the merged manifest, and
`sentry-cli upload-proguard --uuid <id> --no-upload` accepts `mapping.txt`. A build made before this stays unreadable:
its mapping is on Google Play, not in Sentry.
