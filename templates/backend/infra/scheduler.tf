# One Cloud Scheduler job per scheduled route of the backend. A route called
# here is idempotent (a retry neither pays twice nor notifies twice), answers
# quickly and does its work in bounded batches. A job calls /admin/* with an ID
# token minted for the invoker account (admin-callers.tf): no secret in any job's
# configuration. A Cloud Tasks queue that calls /admin/* signs the same way, with
# an `oidc_token` block in its `http_target`.
#
# resource "google_cloud_scheduler_job" "example" {
#   project   = google_project.this.project_id
#   region    = var.region
#   name      = "example"
#   schedule  = "0 6 * * *"
#   time_zone = "Europe/Paris"
#
#   attempt_deadline = "60s"
#
#   retry_config {
#     retry_count = 1
#   }
#
#   http_target {
#     http_method = "POST"
#     uri         = "${google_cloudfunctions2_function.server.service_config[0].uri}/admin/example"
#     oidc_token {
#       service_account_email = google_service_account.admin_invoker.email
#       audience              = local.self_url
#     }
#   }
#
#   depends_on = [
#     google_project_service.apis,
#     google_service_account_iam_member.admin_invoker_token_minters,
#   ]
# }
