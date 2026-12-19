resource "google_service_account" "function" {
  project      = google_project.this.project_id
  account_id   = "{{APP_SLUG}}-runtime"
  display_name = "{{APP_NAME}} runtime"
}

resource "google_project_iam_member" "function_firestore" {
  project = google_project.this.project_id
  role    = "roles/datastore.user"
  member  = "serviceAccount:${google_service_account.function.email}"
}

# Deleting an account ends with deleting its Firebase Auth user, which needs
# Firebase Authentication admin rights: without them the wipe stops at its last
# step with "insufficient permission", every trace of data already gone.
resource "google_project_iam_member" "function_firebase_auth" {
  project = google_project.this.project_id
  role    = "roles/firebaseauth.admin"
  member  = "serviceAccount:${google_service_account.function.email}"
}

resource "google_secret_manager_secret_iam_member" "function" {
  for_each  = google_secret_manager_secret.this
  project   = google_project.this.project_id
  secret_id = each.value.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.function.email}"
}

# The API is a Cloud Run service running the container the Deploy workflow
# builds (Dockerfile): the Nitro bundle served by Bun. Routine deploys roll out
# a new image with `gcloud run services update`; Terraform owns everything else
# and receives the running image as `server_image` whenever it applies.
resource "google_cloud_run_v2_service" "server" {
  project             = google_project.this.project_id
  name                = "{{APP_SLUG}}-server"
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false

  template {
    service_account = google_service_account.function.email
    # One whole CPU and several requests per instance: the app asks a screen's
    # queries at once, and they mostly wait on Firestore and the models. The
    # globals are per-instance on purpose and the request cache lives on the
    # event, so nothing leaks between requests.
    #
    # Sixteen at once: eight let one screen opening spill onto a second cold
    # instance. Sixteen is bounded by memory, not by the CPU: an idle instance
    # holds about 170 MB (the built bundle), the heaviest request about 40 MB.
    # Raise it only with the memory.
    max_instance_request_concurrency = 16
    timeout                          = "60s"

    scaling {
      # Scale to zero on purpose: cold starts are accepted, never a warm instance.
      min_instance_count = 0
      max_instance_count = 100
    }

    containers {
      image = var.server_image

      ports {
        container_port = 8080
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "1Gi"
        }
        # The CPU is billed only while a request runs.
        cpu_idle          = true
        startup_cpu_boost = true
      }

      env {
        name  = "NITRO_FIREBASE_PROJECT_ID"
        value = google_project.this.project_id
      }
      # The audience of the admin ID tokens, and the accounts whose tokens open
      # /admin/* (admin-callers.tf). Public: an account's email opens nothing
      # without Google's signature.
      env {
        name  = "NITRO_SELF_URL"
        value = local.self_url
      }
      env {
        name  = "NITRO_ADMIN_CALLERS"
        value = join(",", local.admin_callers)
      }

      dynamic "env" {
        for_each = google_secret_manager_secret.this
        content {
          name = "NITRO_${replace(upper(env.key), "-", "_")}"
          value_source {
            secret_key_ref {
              secret  = env.value.secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  lifecycle {
    # What gcloud writes on a fast deploy (client, labels, annotations) is left
    # to it, so an image-only rollout and a Terraform apply never fight.
    ignore_changes = [
      client,
      client_version,
      labels,
      annotations,
      template[0].labels,
      template[0].annotations,
    ]
  }

  depends_on = [
    google_project_service.apis,
    google_project_iam_member.function_firestore,
    google_secret_manager_secret_iam_member.function,
  ]
}

# Auth is enforced inside the service (server/middleware/auth.ts verifies the
# Firebase ID token), so the Cloud Run service is publicly invokable.
resource "google_cloud_run_service_iam_member" "invoker" {
  project  = google_project.this.project_id
  location = var.region
  service  = google_cloud_run_v2_service.server.name
  role     = "roles/run.invoker"
  member   = "allUsers"

  depends_on = [google_org_policy_policy.allow_public_iam]
}

# Every deploy pushes a container image into this repository, which the Deploy
# workflow creates before its first push (Terraform then adopts it). Any image is
# rebuilt from its commit, so only the running one and the one before are kept.
import {
  to = google_artifact_registry_repository.functions
  id = "projects/${var.project_id}/locations/${var.region}/repositories/gcf-artifacts"
}

resource "google_artifact_registry_repository" "functions" {
  project       = google_project.this.project_id
  location      = var.region
  repository_id = "gcf-artifacts"
  format        = "DOCKER"
  description   = "Container images of the {{APP_NAME}} Cloud Run server."

  cleanup_policy_dry_run = false

  cleanup_policies {
    id     = "delete-every-version"
    action = "DELETE"
    condition {
      tag_state = "ANY"
    }
  }

  cleanup_policies {
    id     = "keep-the-two-latest"
    action = "KEEP"
    most_recent_versions {
      keep_count = 2
    }
  }

  lifecycle {
    ignore_changes = [labels]
  }
}
