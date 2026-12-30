---
id: registry-cache-removed
risk: review
stacks: [backend]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.19.0/registry-cache-removed.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.19.0/registry-cache-removed.ts` at the project root: the
image build of `.github/workflows/deploy.yml` loses `cache-from` and `cache-to` when they point at the
registry. An address written another way is refused and changed by hand. Do not put `type=gha` in their
place. A project that already left this cache has nothing to do.

Only the base layers were ever reused, since the bundle and its compilation are new each time, and the runner
downloaded them from Frankfurt: "Artifact Registry Network Internet Egress" on the bill, about 0.01 € a
deploy.

It is `review` because a change of `deploy.yml` applies Terraform once, at the merge: do it with the other
changes of that file. The `<app>-server-cache` package stays in the registry, since the cleanup policy keeps
two versions of each: name it in the pull request, the person deletes it.

Verify: the duration of "Build and push the server image" on three deploys before and three after, and the
SKU at zero in the billing export two days later. Slower by more than a minute: say it, with the figures.
