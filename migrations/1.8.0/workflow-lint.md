---
id: workflow-lint
risk: review
stacks: [any]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.8.0/workflow-lint.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.8.0/workflow-lint.ts` at the project root: it adds
`.github/workflows/workflow-lint.yml` and `.github/actionlint.yaml`, unless a workflow already runs
actionlint. The pull request then plays it.

What it finds is fixed in the workflow. A runner label it does not know goes under
`self-hosted-runner.labels` in `.github/actionlint.yaml`. Never an `ignore` to get to green.
