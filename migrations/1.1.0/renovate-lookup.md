---
id: renovate-lookup
risk: review
stacks: [any]
rule: rules/12-ci.md#renovate-inventory
check: bun node_modules/@moifort/stack/migrations/1.1.0/renovate-lookup.ts --check
---

Confirm the project has an inventory consumer and independent security alert coverage.
Run `bun node_modules/@moifort/stack/migrations/1.1.0/renovate-lookup.ts` at the project root.
The script migrates known jobs only. For a custom workflow compare its jobs with the package
template, keep project-specific controls and request review. Keep existing secrets untouched.
Run the check, then dispatch the workflow on the integrated revision and inspect its artifact.
Local-only projects prepare the files without registering a repository or running GitHub Actions.
