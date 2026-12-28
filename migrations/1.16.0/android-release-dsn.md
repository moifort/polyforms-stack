---
id: android-release-dsn
risk: review
stacks: [android]
rule: rules/19-android.md#tooling
check: bun node_modules/@moifort/stack/migrations/1.16.0/android-release-dsn.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.16.0/android-release-dsn.ts` at the project root. In
`.github/workflows/release-android.yml`:

- the first step stops the release when the Sentry secret is unset, and names it;
- the build is given its DSN under the variable the Gradle file reads (`System.getenv("…SENTRY_DSN")`). Under
  another name the secret exists and the app still falls back on an empty DSN.

A workflow written another way is refused and changed by hand to the same two points. Debug builds and pull
requests stay as they are. Does not apply to an app without Sentry.

**What needs the person.** From this change on, no Android release leaves without the secret. `gh secret list`
says whether it exists, by name. When it does not, the pull request says so: creating the Sentry project and
the secret is theirs, before the next release.

Verify: run the step's script in a shell, with the variable empty (it fails and names the secret), then
with any value (it passes).
