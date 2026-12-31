---
id: panels-from-release
risk: review
stacks: [ios]
rule: rules/07-appstore.md#captures-and-panels
---

Applies to a project that keeps its App Store panels in the repository with a script that uploads them
(`ls scripts/upload-appstore-panels.ts`). Without one there is nothing to do.

1. `grep -rn "upload-appstore-panels" .github/workflows/`. A run without `--check` before the submission: already
   done. No answer, or only a `--check`: the release tag waits for an upload made by hand.
2. In the script, let the caller name the version (`APP_VERSION`): when the store has none to edit, open it with
   `POST /v1/appStoreVersions`. A tag always meets this case, since the previous version is on sale.
3. After the upload, wait until every panel's `assetDeliveryState` is `COMPLETE`, and stop on `FAILED`: a submission
   sent sooner is refused.
4. In the `submit` job of `.github/workflows/release-ios.yml`, run the script without `--check`, before the submission,
   with `APP_VERSION` set to the version of the tag. Give the step `if: env.SUBMIT == 'true'`, like the key it needs: a
   version in review refuses new panels. The job installs Ruby alone: add `oven-sh/setup-bun` and the
   dependencies the script imports, under the same condition.

Verify: `actionlint .github/workflows/release-ios.yml`, the typecheck, then the next release tag, which submits
without a command run on the machine.
