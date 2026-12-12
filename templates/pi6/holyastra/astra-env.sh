# Sourced by every login shell in holyastra (docker exec ... bash -l) and by astra-gate.
# GitHub: a fine-grained token for the project's repository only, mounted read-only as a file (never in env files).
if [ -s /run/secrets/github_token ]; then
  GH_TOKEN="$(cat /run/secrets/github_token)"; export GH_TOKEN
fi
# Never an API key: Codex here runs on the ChatGPT subscription sign-in only.
unset OPENAI_API_KEY CODEX_API_KEY
