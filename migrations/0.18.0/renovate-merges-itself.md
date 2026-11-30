---
id: renovate-merges-itself
risk: safe
stacks: [any]
rule: rules/11-ops.md#dependencies
check: jq -e '.rebaseWhen == "conflicted" and .platformAutomerge == false and ([.packageRules[] | select((.matchUpdateTypes // []) | index("major")) | .automerge] | all)' renovate.json
---

**What changes.** Renovate rebased every open update branch on each nightly run, because
automerge was on; the checks restarted, the run ended before they were green, and the next night
did the same: updates with green checks waited for weeks. Renovate now rebases a branch only when
it conflicts, merges updates itself (GitHub's auto-merge stays off: without required checks it
would merge before any check ran), and majors automerge like the rest, the ci-autofix routine
being the backstop.

**How to fix.** In `renovate.json`:

1. Add `"rebaseWhen": "conflicted"` and `"platformAutomerge": false` at the top level.
2. In the `major` package rule, set `"automerge": true`, `"automergeType": "pr"`,
   `"automergeStrategy": "squash"`, and update its `description`.
3. Keep the `@moifort/stack` rule as it is (`automerge: false`), and every `allowedVersions`
   bound.

The open update pull requests merge at the next Renovate run where their checks are green.
