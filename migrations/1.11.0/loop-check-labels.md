---
id: loop-check-labels
risk: safe
stacks: [ios]
rule: rules/12-ci.md#stack-checks
check: "! test -f scripts/check-ios-components.ts || ! grep -q 'deafLoops' scripts/check-ios-components.ts || grep -qF '(?<![(,]' scripts/check-ios-components.ts"
---

In `scripts/check-ios-components.ts`, take the `const loops = …` line and its comment from
`node_modules/@moifort/stack/templates/ios/scripts/check-ios-components.ts`. The check read the argument label
of `func open(for item: Item, …)` as a loop. Remove a `// never cancelled:` comment written only to
silence it on such a function.

Verify: `bun scripts/check-ios-components.ts` passes, and still names a `while true` around a
`try? await Task.sleep` written for the test, then removed.
