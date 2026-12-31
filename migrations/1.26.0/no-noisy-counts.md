---
id: no-noisy-counts
risk: review
stacks: [ios]
rule: rules/18-design.md#counts
---

1. List what draws a count: `grep -rnE '"×|\.count\)"' ios --include='*.swift'`. No answer: nothing to do.
2. Remove a total set beside a section title.
3. Guard a quantity with `count > 1`: one item carries no "×1".

Verify: `bun run ios:build`, and a capture of each screen changed.
