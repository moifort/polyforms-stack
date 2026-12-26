---
id: terraform-since-last-deploy
risk: review
stacks: [backend]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.11.0/terraform-since-last-deploy.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.11.0/terraform-since-last-deploy.ts` at the project root:
Deploy decides whether Terraform applies by comparing with the last successful Deploy instead of the
push before. It stops, and changes nothing, when the project's step differs from the package's: port
the step from `node_modules/@moifort/stack/templates/backend/.github/workflows/deploy.yml` by hand and
keep the project's own paths in the `git diff --quiet` line.

**Merging it applies Terraform**, since `deploy.yml` changes: run `bun run infra:plan` first and read
it. An index or a variable a cancelled push left behind shows there.

Verify: the "Decide whether Terraform applies" step of the next Deploy names the commit of the last
successful one.
