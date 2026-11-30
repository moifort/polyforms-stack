---
id: ios-release-check
risk: safe
stacks: [ios]
rule: rules/10-ios.md#build-and-capture
check: test -x scripts/check-ios-release.sh && test -x scripts/xcode-errors.sh && grep -q 'xcode-errors.sh' .github/workflows/ios-upload.yml && grep -q 'xcode-errors.sh' .github/workflows/build-ios.yml
---

**What changes.** Two guards against a compile error that only Release sees (a symbol defined
under `#if DEBUG` and used outside it). Locally, `bun run ios:release-check` compiles Release,
unsigned, before a commit that touches `ios/`. In CI, the archive, the export and the pull
request build turn their error lines into `::error` annotations at the top of a failed run,
where a truncated log view cannot hide them.

**How to fix.**

1. Copy `templates/ios/scripts/check-ios-release.sh` and `templates/ios/scripts/xcode-errors.sh`
   into the project's `scripts/`, executable (`chmod +x`). The first finds the project under
   `ios/*.xcodeproj` and the scheme of the same name.
2. Add `"ios:release-check": "scripts/check-ios-release.sh"` to `package.json`.
3. In `.github/workflows/ios-upload.yml`, steps "Archive" and "Export a signed .ipa", and in
   `.github/workflows/build-ios.yml`, step "Build the app and its tests", replace the bare
   `xcodebuild …` with:

   ```bash
   mkdir -p build/logs            # "$RUNNER_TEMP/logs" in build-ios.yml
   xcodebuild … 2>&1 | tee build/logs/archive.log || {
     scripts/xcode-errors.sh build/logs/archive.log --annotate
     exit 1
   }
   ```

   The step keeps `set -euo pipefail`, so xcodebuild's exit code survives `tee`.
4. Add the Release check to the project's pre-commit list in `CLAUDE.md`, for changes to `ios/`.

**Check.** `bun run ios:release-check` answers "✓ Release compiles". Download a failed job log
(`curl -sL -H "Authorization: Bearer $(gh auth token)"
https://api.github.com/repos/<owner>/<repo>/actions/jobs/<id>/logs > job.log`) and run
`scripts/xcode-errors.sh job.log --annotate`: it prints `::error file=…,line=…` lines.
