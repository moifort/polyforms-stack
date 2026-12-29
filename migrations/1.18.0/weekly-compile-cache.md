---
id: weekly-compile-cache
risk: review
stacks: [ios]
rule: rules/12-ci.md#rules
check: bun node_modules/@moifort/stack/migrations/1.18.0/weekly-compile-cache.ts --check
---

Run `bun node_modules/@moifort/stack/migrations/1.18.0/weekly-compile-cache.ts` at the project root. In
`.github/workflows/build-ios.yml`, the compilation caches of the jobs `ios` and `ios-release` take a key dated
by the ISO week, and are written only by a run that found none. Rewritten each time they grew by 5 MB, they
grew by some 200 MB a run. A workflow written another way is refused and changed by hand to the same two
points. A project without this cache is not concerned.

An end-to-end workflow of the project with an Xcode compilation cache of its own gets the same change by hand:
the week at the end of its key, no fallback on the week before, and a save only when nothing was restored. The
cache of the archive (`ios-upload.yml`) stays as it is.

The first pull request of each week compiles cold, once per job, this one included.

Verify over a week, in the runs of `build-ios`: the size restored is the same on three warm runs and nothing
is sent; `SwiftCompile`, in Xcode's timing summary, stays under 800 s at the end of the week. Above that,
the key takes half a week.
