---
id: ios-build-on-pull-request
risk: safe
stacks: [ios]
rule: rules/12-ci.md#rules
check: grep -q 'pull_request:' .github/workflows/build-ios.yml && grep -q 'build-ios-${{ github.event.pull_request.number' .github/workflows/build-ios.yml
---

**What changes.** `build-ios` also runs on every pull request that touches the app, so a pull
request runs every check (tests, schema, iOS, Android) before `main`, and only `deploy` waits for
the merge. Until now the app was built only at release or by hand, and a compile error could
reach `main` unseen.

**How to fix.** In `.github/workflows/build-ios.yml`, under `on:`, after `workflow_dispatch:`:

```yaml
  pull_request:
    paths: ['ios/**', 'shared/schema.graphql', '.github/workflows/build-ios.yml']
```

then, before `permissions:`, the concurrency group (a release or a manual run keeps its own):

```yaml
concurrency:
  group: build-ios-${{ github.event.pull_request.number || github.run_id }}
  cancel-in-progress: true
```

and update the header comment (the template's). Change nothing else in the file.

**Check.** The `check` command passes; the next pull request touching `ios/` shows the
`Build / 📱 iOS` check.
