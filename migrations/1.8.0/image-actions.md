---
id: image-actions
risk: review
stacks: [backend]
rule: rules/12-ci.md#continuous-integration
check: bun node_modules/@moifort/stack/migrations/1.8.0/image-actions.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.8.0/image-actions.ts` at the project root: it adds
`.github/workflows/image-actions.yml`, with the versions of the Docker actions `deploy.yml` runs. It
does nothing where Deploy does not use `docker/build-push-action`.

The workflow runs on a pull request that changes `deploy.yml` or itself, on a runner GitHub
hosts, without a secret. An upgrade of these actions now changes both files: Renovate groups them.
Merging this file does not touch `deploy.yml`, so no Terraform applies.
