---
id: android-jdk-25
risk: review
stacks: [android]
rule: rules/19-android.md#tooling
check: bun node_modules/@moifort/stack/migrations/1.30.0/android-jdk-25.ts --check
---

First install Java 25 on each machine that builds the app or plays its end-to-end suites: `brew install
openjdk@25` on a Mac, a runtime in the routines' tools volume (`/opt/outils/jre25`). 21 stays until the last
project has moved.

Run `bun node_modules/@moifort/stack/migrations/1.30.0/android-jdk-25.ts` at the project root:

- each `java-version` of a workflow that runs Gradle, `jvmToolchain`, `JavaVersion` and `JvmTarget` go from 21
  to 25;
- `renovate.json` holds `java-jdk` to 25 for these workflows. A project without the rule receives it;
- `openjdk@21` and `jre21` become 25 in the end-to-end scripts and the local server, whose oldest accepted Java
  is 25.

A bound other than 21 or 25, or a `java-version` that is not a plain number, is refused and changed by hand to
the same end. The project's own documentation is not read: `git grep -nE 'JDK 21|openjdk@21|jre21'`.

Verify: Android Lint, the unit tests, a debug and a **release** build (R8) green on 25; the local server answers;
one whole end-to-end suite on the phone, and one on the simulator.
