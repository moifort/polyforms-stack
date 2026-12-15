locals {
  # Every secret the function reads, by Secret Manager id. The id becomes the
  # NITRO_* variable name (function.tf). Generated material uses `random_bytes`,
  # never `random_id`: the latter makes the value its own id, which Terraform
  # prints into the build log of a public repository.
  secret_values = {
    sentry-dsn = var.sentry_dsn
  }

  # Secret Manager rejects empty payloads, so optional secrets are skipped when
  # blank. Iterating a map of sensitive values would propagate sensitivity into
  # for_each keys, which Terraform forbids, hence nonsensitive().
  secret_ids = toset(compact([
    nonsensitive(var.sentry_dsn) != "" ? "sentry-dsn" : "",
  ]))
}

resource "google_secret_manager_secret" "this" {
  for_each  = local.secret_ids
  project   = google_project.this.project_id
  secret_id = each.value

  replication {
    auto {}
  }

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "this" {
  for_each    = local.secret_ids
  secret      = google_secret_manager_secret.this[each.value].id
  secret_data = local.secret_values[each.value]
}
