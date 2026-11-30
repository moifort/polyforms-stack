---
id: pr-compiles-release
risk: safe
stacks: [ios]
rule: rules/04-push.md#who-pushes-to-main
check: grep -q "name: Compile in Release" .github/workflows/build-ios.yml
---

**What changes.** The iOS pull request build compiled Debug only, like every other build before
the release archive: a symbol that only exists under `#if DEBUG` and is used outside it passed
them all and broke the nightly TestFlight. The pull request now compiles Release as well.

**How to fix.** In `.github/workflows/build-ios.yml`, add the step "Compile in Release" of
`node_modules/@moifort/stack/templates/ios/.github/workflows/build-ios.yml` just before the
"Unit tests" step, with the project's scheme. It runs on pull requests only, compiles for the
simulator (the binary packages keep their simulator slice only), unsigned, into its own derived
data, and annotates its errors with `scripts/xcode-errors.sh`.
