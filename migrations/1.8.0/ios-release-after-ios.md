---
id: ios-release-after-ios
risk: review
stacks: [ios]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.8.0/ios-release-after-ios.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.8.0/ios-release-after-ios.ts` at the project root. In
`.github/workflows/build-ios.yml`:

- the `ios-release` job waits for `ios` and is skipped when it fails;
- a manual run takes `release_only`, which compiles Release alone;
- the unit tests step ends with `scripts/check-tests-ran.sh`, which fails when no test ran.

A workflow written another way is refused and changed by hand to the same three points. One that only
builds the app gets the test step of
`node_modules/@moifort/stack/templates/ios/.github/workflows/build-ios.yml`: tests that never ran in CI
may be red, and are fixed before the check becomes required. A project with `xcode-27` runners to
spare may keep the two jobs side by side: note it as not applicable, and take the two other points.

Verify on the pull request: `📱 iOS` then `📱 iOS Release` pass, and the first says "Tests run:" with
a number above zero. The branch rules require both.
