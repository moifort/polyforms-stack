---
id: admin-oidc
risk: review
stacks: [backend]
rule: rules/09-backend.md#scheduled-routes
check: "test -f infra/admin-callers.tf && grep -q admitAdminCaller server/middleware/auth.ts && ! git grep -qE 'admin_token|ADMIN_TOKEN|adminToken|AdminToken' -- infra server .github/workflows nitro.config.ts .env.example scripts"
---

**What changes.** `/admin/*` no longer takes a static bearer. The token sat in plain text in every
Cloud Scheduler job's headers and in any Cloud Tasks queue's header overrides, readable by anyone
with a viewer role on the project, the read-only observer included: treat it as leaked. The routes
now admit only a Google-signed ID token minted for one of the accounts in `NITRO_ADMIN_CALLERS`
(a new invoker account the jobs sign as, and the deploy account), for the function's own URL
(`NITRO_SELF_URL`). `google-auth-library`'s `OAuth2Client.verifyIdToken` checks the signature,
issuer, audience and times; the middleware adds a verified email on the list. No Firestore read.

**How to fix.** In two commits, each deployed by the Deploy workflow, so that no job is refused
while it moves over. Compare with the template files named, `templates/backend/` in the package.

*Commit 1: accept ID tokens, keep the static token.*

1. `package.json`: add `"google-auth-library"` to `dependencies`, at the version `firebase-admin`
   already resolves (`bun pm ls --all | grep google-auth-library`; the template pins 10.9.1).
   `bun install`.
2. Copy `server/system/auth/google-id-token.ts`, its `google-id-token.unit.test.ts` and
   `server/test/google-id-token.ts` from the template.
3. `server/system/config/`: add the `AdminCallers` and `SelfUrl` constructors
   (`primitives.ts`), the `SelfUrl` brand (`types.ts`), and `adminCallers`, `selfUrl` in
   `config()` (`index.ts`). A project that already has `selfUrl` keeps its own.
   `nitro.config.ts`: `adminCallers: ''` and `selfUrl: ''` in `runtimeConfig`.
4. `server/middleware/auth.ts`: in the `/admin/` branch, keep the static comparison first
   (`if (adminToken && authorization === \`Bearer ${adminToken}\`) return`), then call
   `admitAdminCaller({ authorization, audience: selfUrl, callers: adminCallers })` as the template
   does: a string verdict logs `warn` for `certificates-unavailable`, `info` otherwise, and
   answers 401. Import `createError`, `defineEventHandler`, `getHeader` from `h3` so the
   middleware runs under `bun test`.
5. Copy `server/middleware/auth.int.test.ts` from the template and add one test that the static
   token still opens the route while it is accepted (removed in commit 2).
6. Copy `infra/admin-callers.tf`, keeping the project's function name in `self_url` (the
   `name` of `google_cloudfunctions2_function.server`). In `infra/function.tf`, add
   `NITRO_SELF_URL = local.self_url` (or replace the literal URL already there) and
   `NITRO_ADMIN_CALLERS = join(",", local.admin_callers)` to `environment_variables`.
7. `infra/scheduler.tf`: in every job's `http_target`, replace the `headers = { Authorization =
   ... }` block with
   `oidc_token { service_account_email = google_service_account.admin_invoker.email; audience =
   local.self_url }` (one attribute per line), and add
   `google_service_account_iam_member.admin_invoker_token_minters` to its `depends_on`.
8. A Cloud Tasks queue calling `/admin/*`: replace its `header_overrides` with the same
   `oidc_token` block, add the Cloud Tasks service agent
   (`service-${google_project.this.number}@gcp-sa-cloudtasks.iam.gserviceaccount.com`) to the
   `for_each` of `admin_invoker_token_minters`, and the same `depends_on`.
   `function_acts_as_admin_invoker` already lets the runtime create tasks that sign as the
   invoker; correct any comment saying the tasks carry no OIDC token.

Verify before pushing: `bunx nitro prepare && bunx tsc --noEmit`, `bun test .unit.test`,
`bun test .int.test`, `terraform fmt -check infra`. After the deploy: in Cloud Scheduler, force a
run of one job (`gcloud scheduler jobs run <job> --location=<region>`) and read its log: status
200, and `gcloud scheduler jobs describe <job>` shows `oidcToken`, no `Authorization` header.

*Commit 2: remove the static token everywhere.*

9. `server/middleware/auth.ts`: drop the static comparison. `config()`, `primitives.ts`,
   `types.ts`, `nitro.config.ts`, the config unit test: drop `adminToken` / `AdminToken`. Drop
   the "still takes the static token" test; keep the one that refuses it.
10. `infra/secrets.tf`: drop `random_password.admin_token`, `admin_token_value`, and
    `admin-token` from `secret_values` and `secret_ids` (Terraform destroys the secret).
    `infra/variables.tf`: drop `variable "admin_token"`. `infra/terraform.tfvars.example`: drop
    its line. `infra/outputs.tf`: replace `output "admin_token"` with `output "admin_audience"`
    (`value = local.self_url`).
11. `.github/workflows/deploy.yml`: drop `ADMIN_TOKEN` from the secrets check and from the
    generated `terraform.tfvars`, and replace the "Run Firestore migrations" step with the
    template's: it mints an ID token for the deploy account through
    `iamcredentials.googleapis.com ... :generateIdToken` (audience `admin_audience`, email
    included), retries every 30 s for five minutes while the grant propagates, masks it, then
    posts `/admin/migrate`.
12. `.env.example`: drop `NITRO_ADMIN_TOKEN`. Any script that read `terraform output admin_token`
    (a bootstrap) mints instead:
    `gcloud auth print-identity-token --impersonate-service-account=<deploy_sa_email>
    --audiences=<admin_audience> --include-email`.
13. The project's `CLAUDE.md` or guide: say that `/admin/*` admits only a Google ID token of
    `NITRO_ADMIN_CALLERS` for `NITRO_SELF_URL`, and that a dev server sets neither, so its admin
    routes refuse everybody.

After the deploy: the workflow's migration step answers `{"outcome":...}`, a forced scheduler run
answers 200, then delete the GitHub secret: `gh secret delete ADMIN_TOKEN`.

**Check.** The front-matter check passes: `infra/admin-callers.tf` exists, the middleware calls
`admitAdminCaller`, and no `admin_token`, `ADMIN_TOKEN`, `adminToken` or `AdminToken` is left in the
tracked files of `infra`, `server`, the workflows, `nitro.config.ts`, `.env.example` or `scripts`.
