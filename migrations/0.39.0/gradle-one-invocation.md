---
id: gradle-one-invocation
risk: safe
stacks: [android]
rule: rules/12-ci.md#rules
check: "grep -q 'cache-read-only' .github/workflows/release-android.yml && grep -q ':app:lintDebug :app:testDebugUnitTest :app:bundleRelease' .github/workflows/release-android.yml"
---

**What changes.** The Android release lints, tests and builds in one Gradle invocation, so Kotlin
compiles once and the three run in parallel, and it reads the Gradle cache without writing it:
the repository stays under GitHub's 10 GiB cache cap. The same goes for any other Android
workflow of the project.

**Steps.**

1. `release-android.yml`: `setup-gradle` takes `with: cache-read-only: true`; the Lint, Test and
   bundle steps become one, running `./gradlew :app:lintDebug :app:testDebugUnitTest
   :app:bundleRelease` with the bundle step's env and `-P` arguments.
2. A project's own build workflow on pull requests: one `./gradlew` with every task, and
   `cache-read-only: ${{ github.ref != 'refs/heads/main' }}`.
3. Optional, `android/app/build.gradle.kts` `lint { }`: `ignoreTestSources = true` and
   `checkReleaseBuilds = false` (the release runs `lintDebug` itself); `android/gradle.properties`:
   `org.gradle.configuration-cache.parallel=true`.

**Verify.** `./gradlew :app:lintDebug :app:testDebugUnitTest :app:assembleDebug` passes locally;
the next release run shows one Gradle step.
