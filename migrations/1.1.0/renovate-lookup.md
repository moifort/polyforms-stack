---
id: renovate-lookup
risk: review
stacks: [any]
rule: rules/12-ci.md#renovate-inventory
check: bun node_modules/@moifort/stack/migrations/1.1.0/renovate-lookup.ts --check
---

Confirm the project has an inventory consumer and independent security alert coverage.
List the open Renovate pull requests first (`gh pr list --json number,headRefName,headRefOid,files,statusCheckRollup`):
nothing will update them any more. For each, name who brings it up to date or what replaces it, and
close no one without its replacement. One that still edits this workflow is closed or rebased.
Run `bun node_modules/@moifort/stack/migrations/1.1.0/renovate-lookup.ts` at the project root.
The script migrates known jobs only. For a custom workflow compare its jobs with the package
template, keep project-specific controls and request review. Keep existing secrets untouched.
Run the check, then dispatch the workflow on the integrated revision and inspect its artifact.
Local-only projects prepare the files without registering a repository or running GitHub Actions.
