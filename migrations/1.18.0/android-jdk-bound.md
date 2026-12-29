---
id: android-jdk-bound
risk: review
stacks: [android]
rule: rules/19-android.md#tooling
check: bun node_modules/@moifort/stack/migrations/1.18.0/android-jdk-bound.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.18.0/android-jdk-bound.ts` at the project root:

- `renovate.json` gains one rule, `java-jdk` held to 21. The project's other rules and bounds stay. `<22`
  is not enough: it still let 22 through;
- each `java-version` of an Android workflow becomes 21.

A `java-jdk` rule with another bound, a `java-version` read from a variable, or a `renovate.json` written
another way is refused and changed by hand to the same end. The Gradle file is only read: `jvmToolchain` says
21 too, and one that says more waits for the person.

Verify: `gh workflow run renovate.yml --ref <branch>`, and its artifact no longer names `java-jdk`. Android
Lint, the unit tests and `assembleDebug` are green on 21; their first run has no cache.
