---
id: android-jdk-files
risk: review
stacks: [android]
rule: rules/19-android.md#tooling
check: bun node_modules/@moifort/stack/migrations/1.21.0/android-jdk-files.ts --check
---

The rule 1.18.0 added to `renovate.json` held `java-jdk` to 21 in every workflow. One that uses a newer JDK for
something else (the Firebase emulators of an end-to-end suite) then received no fix any more, without a word.

Run `bun node_modules/@moifort/stack/migrations/1.21.0/android-jdk-files.ts` at the project root. The rule gains
`matchFileNames`: the names the package ships, and each workflow that runs Gradle under another name. A project
that already held its own files with another rule keeps that one, and the wide one goes. A rule with another
bound, or files named by a regular expression, is refused and settled by hand to the same end.

Verify: `gh workflow run renovate.yml --ref <branch>`. Its artifact may offer a fix of the JDK of the other
workflows, and offers nothing above 21 for an Android one.
