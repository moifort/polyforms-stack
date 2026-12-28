---
id: simulator-after-build
risk: safe
stacks: [ios]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.16.0/simulator-after-build.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.16.0/simulator-after-build.ts` at the project root. In
`.github/workflows/build-ios.yml` the simulator is still chosen first, and no longer booted there: its
first start beside the build took the runner's cores and more than doubled the job. The
`simctl bootstatus … -b` of the unit tests step boots it, then waits for it.

A workflow that speaks to the simulator before the build is refused and changed by hand: the language of the
tests (`simctl spawn … defaults write`) goes between `bootstatus` and `test-without-building`. The count
of the tests stays last. A project that builds and tests in one `xcodebuild test` is not concerned.

Verify on the pull request: `📱 iOS` runs as many tests as before. Compare its duration over three runs
with three earlier ones of the same Xcode.
