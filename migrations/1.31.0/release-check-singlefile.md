---
id: release-check-singlefile
risk: review
stacks: [ios]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.31.0/release-check-singlefile.ts --check
---

After `weekly-compile-cache` (1.18.0), run `bun node_modules/@moifort/stack/migrations/1.31.0/release-check-singlefile.ts`
at the project root. In the job `ios-release` of `.github/workflows/build-ios.yml`, the Release compile of a pull
request goes file by file and without optimising, under a new cache key. A job written another way, or a cache key
without its week, is refused and changed by hand. A project without that job is not concerned.

The archive (`ios-upload.yml`) and `scripts/check-ios-release.sh` are not touched: they keep the optimised build of a
whole module, the only place where an error of the optimiser shows.

Verify: a Release compile under `#if DEBUG` broken on purpose still fails the job, on a branch thrown away. On the
second run of the week, the step takes less than half of what it took, and the cache restored is the size of the one
saved.
