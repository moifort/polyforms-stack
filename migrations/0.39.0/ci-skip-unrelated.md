---
id: ci-skip-unrelated
risk: safe
stacks: [backend]
rule: rules/12-ci.md#rules
check: "grep -q \"'ios/\\*\\*'\" .github/workflows/test-unit.yml && grep -q \"'ios/\\*\\*'\" .github/workflows/deploy.yml && grep -q 'shared/schema.graphql' .github/workflows/schema.yml && ! grep -q 'deploy-deps' .github/workflows/test-unit.yml"
---

**What changes.** A pull request or a push that touches only the apps no longer runs the server
tests, the schema check or a deploy, and the schema check runs only when the schema or its
checks change. The `deploy-deps` job of `test-unit.yml`, which reproduced the Cloud Functions
build's `npm install`, goes with Cloud Functions.

**Steps.**

1. `test-unit.yml`, `test-int.yml`, `test-feat.yml` and `deploy.yml`: add `'ios/**'` and
   `'android/**'` at the top of `paths-ignore`.
2. `schema.yml`: both `paths-ignore` lists become
   `paths: ['shared/schema.graphql', 'scripts/deprecations.ts', 'scripts/deprecations/**', '.github/workflows/schema.yml']`
   (one entry per line).
3. `test-unit.yml`: remove the `deploy-deps` job, once `cloud-run-bun` is done.

**Verify.** A pull request touching only `ios/` shows no Tests nor Schema run.
