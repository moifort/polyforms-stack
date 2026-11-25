---
id: one-release-tag
risk: review
stacks: [ios, android]
rule: rules/05-release.md
check: "grep -q \"tags: \\['v\\*', 'ios-v\\*'\\]\" .github/workflows/release-ios.yml"
---

**What changes.** A release is one tag `v<version>` that starts `release-ios.yml` and, with the
android stack, `release-android.yml`, with the same version and the same changelog notes.
`ios-v<version>` and `android-v<version>` still work, to rerun one platform alone. Tags already
pushed keep their `ios-v` name: the nightly and the deprecation report look for both.

**How to fix.**
1. `.github/workflows/release-ios.yml`: trigger on `tags: ['v*', 'ios-v*']`; take the version
   with `MARKETING="${GITHUB_REF_NAME#ios-v}"; MARKETING="${MARKETING#v}"` (in the version job
   and in the submit job's "Compute version numbers"); the submit job's condition reads
   `github.ref_type == 'tag'` instead of `startsWith(github.ref, 'refs/tags/ios-v')`; the GitHub
   release title is `"$MARKETING"`, not `"iOS $MARKETING"`.
2. `.github/workflows/testflight-ios.yml`: a version has shipped when `refs/tags/v$LATEST` or
   `refs/tags/ios-v$LATEST` exists.
3. `scripts/deprecations.ts`, `liveBuild`: date the version on sale from `v<version>`, falling
   back to `ios-v<version>` (see the template).
4. Android projects: take `templates/android/.github/workflows/release-android.yml`, or make the
   project's own release workflow trigger on `v*` and `android-v*` and strip either prefix.
5. Rewrite the release instructions in `CLAUDE.md` and the project docs: tag `v<version>`.

**Check.** `grep -rn "ios-v" .github/workflows scripts` shows only the fallbacks above. A
`workflow_dispatch` of Release still works; the next release is tagged `v<version>` and starts
both workflows.
