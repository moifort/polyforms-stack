---
id: android-lint
risk: review
stacks: [android]
rule: rules/19-android.md#lint
check: grep -q ':app:lintDebug' .github/workflows/build-android.yml && grep -q ':app:lintDebug' .github/workflows/release-android.yml && ! grep -rq 'baseline' android/app/build.gradle.kts
---

**What changes.** Android Lint runs before every commit that touches `android/` and in both
Android workflows, and an error fails them. Until now no step ran it, so errors piled up unseen.

**How to fix.**
1. In `android/`, run `./gradlew :app:lintDebug` and read `app/build/reports/lint-results-debug.txt`.
2. Fix each error at its cause. Where a check is wrong for the project, disable that check alone
   in `app/build.gradle.kts`: `lint { disable += "<Id>" }`, with a comment saying why. No baseline
   file, no `abortOnError = false`. List the errors that were real bugs in the commit message.
3. `.github/workflows/build-android.yml`: a `Lint` step running `./gradlew :app:lintDebug` in
   `android/`, after the Gradle setup and before the unit tests.
4. `.github/workflows/release-android.yml`: the same `Lint` step before `Test` (the template has it).
5. `CLAUDE.md` (the commands table and the verification step) and the project's Android guide:
   the Android verification is `./gradlew :app:lintDebug :app:testDebugUnitTest :app:assembleDebug`.

**Check.** `./gradlew :app:lintDebug` ends with `BUILD SUCCESSFUL` and no error in the report;
`grep -n lintDebug .github/workflows/*android*.yml` shows both workflows; the next run of Build
Android shows a green `Lint` step.
