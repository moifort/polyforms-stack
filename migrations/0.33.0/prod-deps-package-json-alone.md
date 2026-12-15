---
id: prod-deps-package-json-alone
risk: safe
stacks: [backend]
rule: templates/backend/.github/workflows/test-unit.yml
check: "! grep -q 'working-directory: .output/server' .github/workflows/test-unit.yml"
---

**What changes.** The "Prod deps (npm strict)" job resolves the bundle's `package.json` alone, in
an empty folder, as the Cloud Functions build does. Run inside `.output/server`, npm meets Nitro's
`node_modules/.nitro/<pkg>@<v>` symlinks, treats them as linked packages and resolves their
devDependencies too: a bundle that carries `agent-base` (pulled in by `google-auth-library`) fails
on its unpublished `tsconfig@0.0.0`, on every commit.

**How to fix.** In `.github/workflows/test-unit.yml`, in the `deploy-deps` job, replace the step
"Validate generated function deps under npm (strict peer deps)": drop its
`working-directory: .output/server` and make its `run`

```yaml
run: |
  mkdir -p "$RUNNER_TEMP/function-deps"
  cp .output/server/package.json "$RUNNER_TEMP/function-deps/"
  cd "$RUNNER_TEMP/function-deps"
  npm install --dry-run --ignore-scripts
```

with the template's comment above it.

**Check.** `grep -n 'function-deps' .github/workflows/test-unit.yml` answers three lines, and the
job is green on the next pull request.
