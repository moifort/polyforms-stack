---
id: ci-build-caches
risk: review
stacks: [backend, ios]
rule: rules/12-ci.md#rules
check: "test -f infra/ci-cache.tf && test -x scripts/ci-cache.sh && git ls-files --error-unmatch ios/*.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved >/dev/null && grep -q 'COMPILATION_CACHE_ENABLE_CACHING' .github/workflows/build-ios.yml && grep -q 'ios-release:' .github/workflows/build-ios.yml && grep -q 'COMPILATION_CACHE_ENABLE_CACHING' .github/workflows/ios-upload.yml && grep -q 'id-token: write' .github/workflows/release-ios.yml && grep -q 'id-token: write' .github/workflows/testflight-ios.yml && ! grep -rqE 'if: .*secrets\\.' .github/workflows"
---

**What changes.** The iOS builds of a pull request and of a release stop resolving and compiling
from scratch. The Swift packages and Xcode's compilation cache go to a private bucket of the
project instead of GitHub's 10 GiB cache, which Gradle filled and which evicted the iOS caches
first. `Package.resolved` is versioned, so a matching cache skips the package resolution
entirely; the Release compile of a pull request runs as its own job, arm64 only and without
dSYMs. On a pull request the iOS build went from 46 to 60 minutes to a few minutes once the caches
are warm.

It is `review` because it adds infrastructure (a bucket and a service account, applied by the
next deploy) and rewrites `build-ios.yml`, which a project may have adapted.

**Steps.**

1. `infra/ci-cache.tf` from `templates/backend/infra/`, its `{{APP_SLUG}}` and `{{APP_NAME}}`
   filled (an account id is at most 30 characters). `infra/outputs.tf`: add `ci_cache_bucket`.
   Deploy, so the bucket exists.
2. `scripts/ci-cache.sh` from `templates/ios/scripts/`, executable.
3. `.gitignore`: after `*.xcworkspace`, the template's seven lines that keep
   `ios/*.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved`. Build once in
   Xcode, then commit the file.
4. `.github/workflows/build-ios.yml` from the template, keeping the project's own steps (an extra
   check, a test pre-action log, a second test target's secrets). Without xcodegen, remove the
   "Generate the Xcode project" steps.
5. `.github/workflows/ios-upload.yml`: `id-token: write`, the job's `HAS_GCP_WIF` env, the full
   clone, the template's "Compute cache keys", "Authenticate to the CI cache", "Restore the
   Swift packages & generate the Apollo code" and "Restore the archive's compilation cache" in
   place of "Generate Apollo GraphQL code", the archive's new arguments (without prefix mapping),
   "Save the archive's compilation cache", and the cached `sentry-cli`.
   `release-ios.yml` and `testflight-ios.yml`: `id-token: write` in `permissions`.
6. Any step whose `if` reads `secrets.` reads a job `env` instead (GitHub refuses the file).

**Verify.** `actionlint .github/workflows/*.yml` reports no `secrets` context error. A manual run
of `build-ios` (`gh workflow run build-ios.yml`) is green twice; the second run's "Restore Swift
packages from GCS" says it restored, the resolve step says "skipping", and its "Build the app and
its tests" is a fraction of the first.
