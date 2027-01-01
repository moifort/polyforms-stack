---
id: optional-steps-explained
risk: review
stacks: [ios, e2e]
rule: rules/09-backend.md#end-to-end-tests-run-on-a-local-stack
---

```bash
grep -rnE 'if .*(waitForExistence|\.exists)' ios --include='*.swift'
grep -rnE 'optional: true|when:' ios android e2e --include='*.yaml' --include='*.yml'
```

For each step found in a scenario, ask what the suite says when its element is missing. A system window, a fallback
or a screen that truly may not come: the step stays, with its reason in a comment above it. Anything else becomes a
wait that fails. No scenario is removed nor softened, and one that turns red was hiding a fault: it is fixed in the
app or in the journey, not made optional again.

Verify: the whole suite is green, and it fails once the field of a step made compulsory is renamed.
