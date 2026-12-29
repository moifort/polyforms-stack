---
id: android-graphql-module
risk: review
stacks: [android]
rule: rules/19-android.md#one-api-contract
---

Measure first, on a branch that changes one `.kt` file and with a warm build cache: `./gradlew --profile
:app:assembleDebug` gives the tasks that generate the Apollo code. What the generated code costs inside
`compileDebugKotlin` is not shown apart: when the generation and that task are under 60 s together, stop
there; above, try the module on the branch and compare.

- 60 s or less, or no Apollo in the app: does not apply. Write the figure in the upgrade.
- More: move the Apollo plugin and its configuration to a `:graphql` module (`kotlin-jvm`, the same
  `packageName`), which `:app` depends on. No file of `:app` changes.

Verify, and write it in the pull request: the duration of `build-android` before and after the module alone, on
the same `.kt` edit, three runs each. Kept only when it saves more than 60 s. A pull request without a
`.graphql` file shows the tasks of `:graphql` as `FROM-CACHE`, and a field removed from the schema still fails
the compilation. The first build of `main` pays a cold cache.
