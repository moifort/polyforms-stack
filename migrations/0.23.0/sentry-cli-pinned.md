---
id: sentry-cli-pinned
risk: safe
stacks: [backend, ios]
rule: templates/backend/.github/workflows/deploy.yml
check: "! grep -rqE 'get-cli/ \\| (ba)?sh' .github/workflows/"
---

**What changes.** The Sentry CLI install pins version 3.8.2. Since 2026-12-04 the installer at
`sentry.io/get-cli` defaults to v4, which installs `sentry` and no longer `sentry-cli`: every
`sentry-cli` call after it fails with "command not found" (exit 127), which stops the backend
deploy before Terraform and the iOS upload before its export.

**How to fix.** In `.github/workflows/deploy.yml` (backend) and `.github/workflows/ios-upload.yml`
or the project's own iOS release workflow, replace
`curl -sL https://sentry.io/get-cli/ | bash` with
`curl -sL https://sentry.io/get-cli/ | SENTRY_CLI_VERSION=3.8.2 bash`. A version below 4 keeps
the legacy `sentry-cli` binary; nothing else moves.

**Check.** `grep -rnE "get-cli/ \| (ba)?sh" .github/workflows/` finds nothing, and the next deploy
runs its "Upload the source maps to Sentry" step green.
