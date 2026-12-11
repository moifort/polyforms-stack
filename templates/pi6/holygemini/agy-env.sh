# Sourced by every login shell in holygemini (docker exec ... bash -l).
export DBUS_SESSION_BUS_ADDRESS="unix:path=/home/gemini/.run/bus"
# GitHub: a fine-grained token for the project's repository only, mounted read-only as a file (never in env files).
if [ -s /run/secrets/github_token ]; then
  GH_TOKEN="$(cat /run/secrets/github_token)"; export GH_TOKEN
fi
