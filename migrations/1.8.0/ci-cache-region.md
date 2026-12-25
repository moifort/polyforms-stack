---
id: ci-cache-region
risk: review
stacks: [backend]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.8.0/ci-cache-region.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.8.0/ci-cache-region.ts` at the project root: the CI cache bucket
of `infra/ci-cache.tf` moves to `var.region`. In a multi-region, every archive is billed for its copy
between regions, for a cache that expires in 14 days.

**Terraform replaces the bucket** (`force_destroy`), its access rights with it: the next iOS build
starts without a cache, once. Read the plan before the merge: it must replace
`google_storage_bucket.ci_cache` and its IAM member, and nothing else. Any other bucket stays where it
is. When the project already has its bucket in a single region under another expression, does not
apply.

After seven days, the billing export has no more "Network Data Transfer GCP Replication within
Europe" from the cache.
