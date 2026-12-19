---
id: cloud-run-bun
risk: review
stacks: [backend]
rule: rules/14-infra.md
check: "grep -q \"preset: 'bun'\" nitro.config.ts && test -f Dockerfile && test -f .dockerignore && grep -q 'google_cloud_run_v2_service\" \"server\"' infra/function.tf && ! grep -q 'google_cloudfunctions2_function' infra/*.tf && grep -q '\"@sentry/bun\"' package.json && ! grep -q 'firebase-functions' package.json && ! grep -rq \"@sentry/node'\" server"
---

**What changes.** The server leaves Cloud Functions gen 2 for the Cloud Run service it already
ran on, with the same name, URL, limits, scale to zero and pricing. Nitro builds the `bun`
preset; the Deploy workflow wraps `.output/server` in an `oven/bun` image (the version of
`.bun-version`) and pushes it to the same `gcf-artifacts` repository. Cloud Build and the source
zip are gone, and a deploy that leaves `infra/`, the Firestore rules and `deploy.yml` alone
skips Terraform: it rolls the image out with `gcloud run services update`. Sentry moves to
`@sentry/bun`.

It is `review` because the first deploy detaches the function, which cannot be undone (the
service stays, the function is gone), and because the server then runs on Bun: watch the first
cold starts (`[boot] server ready` in the logs) against the ones before.

**Steps.**

1. `nitro.config.ts`: `preset: 'bun'`, the `firebase: { … }` block removed, `firebase-functions|`
   removed from `BUNDLED_AS_FILES`. `package.json`: remove `firebase-functions`, replace
   `@sentry/node` with `@sentry/bun` at the same version, then `bun install`. Every
   `'@sentry/node'` import under `server/` (tests included) becomes `'@sentry/bun'`.
2. `server/plugins/00-sentry.ts`: take the template's `SERVER_INTEGRATIONS` set and its
   `Sentry.init` options (`defaultIntegrations: false`, `integrations:
   Sentry.getDefaultIntegrationsWithoutPerformance().filter(…)`): without them Bun.serve's
   integration opens a second `http.server` span and Sentry warns that no diagnostics channel
   was injected. Comments that say Cloud Functions throttles the CPU now say Cloud Run.
3. Copy `Dockerfile` and `.dockerignore` from `templates/backend/` to the root.
4. `infra/function.tf`: replace the `google_storage_bucket.source`, `archive_file.source`,
   `google_storage_bucket_object.source`, `compute_default_builder` (and its data source) and
   `google_cloudfunctions2_function.server` with the template's `google_cloud_run_v2_service`
   `server`, keeping the project's own environment variables (as `env` blocks), memory,
   concurrency and timeout (`timeout = "<n>s"`), and add these two blocks:

   ```hcl
   removed {
     from = google_cloudfunctions2_function.server
     lifecycle {
       destroy = false
     }
   }

   import {
     to = google_cloud_run_v2_service.server
     id = "projects/${var.project_id}/locations/${var.region}/services/<app>-server"
   }
   ```

   Every `google_cloudfunctions2_function.server.service_config[0].uri` (outputs, scheduler,
   tasks) becomes `google_cloud_run_v2_service.server.uri`, the invoker's `service` becomes
   `google_cloud_run_v2_service.server.name`. `variables.tf`: add `server_image` from the
   template. `versions.tf`: remove the `archive` provider.
5. `.github/workflows/deploy.yml`: take the template's steps from "Cache sentry-cli" to the end,
   with `ios/**` and `android/**` in `paths-ignore`, the full clone, and the project's own
   tfvars. Then, before "Decide whether Terraform applies", add the one-time detach:

   ```yaml
   - name: Detach the Cloud Functions wrapper (once)
     run: |
       if gcloud functions describe <app>-server --gen2 --region=europe-west3 --project="$PROJECT_ID" >/dev/null 2>&1; then
         gcloud functions detach <app>-server --region=europe-west3 --project="$PROJECT_ID" --quiet
       fi
   ```

   and make "Decide whether Terraform applies" answer `true` for this push (it does: the
   workflow changed).
6. Locally: `bun run build`, `bun .output/server/index.mjs` with `PORT=8098`, and a request to
   a public route answers. Push; the Deploy run detaches the function, Terraform forgets it and
   adopts the service, and the new revision serves.
7. Once that deploy is green, a second commit removes the `removed` and `import` blocks and the
   detach step.

**Verify.** `gcloud functions describe <app>-server --gen2 --region=europe-west3` answers
not found; `gcloud run services describe <app>-server --region=europe-west3 --format='value(spec.template.spec.containers[0].image)'`
names `gcf-artifacts/<app>-server@sha256:…`; the app works; the next deploy that touches only
`server/` takes the "Roll the new image out" step and skips Terraform.
