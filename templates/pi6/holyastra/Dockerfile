# holyastra: OpenAI Codex CLI (GPT-6.3 Astra) on the server host (arm64), beside holyclaude and
# holygemini, sharing nothing with either. Debian slim arm64 + git, gh, tmux, OpenSSH, bubblewrap.
FROM debian:bookworm-slim

# Pinned Codex CLI build, from OpenAI's own GitHub release
# (https://github.com/openai/codex/releases/tag/rust-v<version>, asset
# codex-aarch64-unknown-linux-musl.tar.gz; the sha256 is the asset's digest on that page).
# Bump both together.
ARG CODEX_VERSION=0.177.3
ARG CODEX_SHA256=88db59695c8cf9637ae9ac9978e037d969d11c1d862f7e26847af44803746080

# bubblewrap is what Codex's Linux sandbox runs commands in (read-only for --mode plan);
# ripgrep is its search command.
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl git tmux jq less procps tini ripgrep bubblewrap openssh-server \
 && mkdir -p -m 755 /etc/apt/keyrings \
 && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
 && echo "deb [arch=arm64 signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list \
 && apt-get update && apt-get install -y --no-install-recommends gh \
 && rm -rf /var/lib/apt/lists/*

# The binary lives root-owned in /opt/codex: `codex update` and the startup update check cannot
# replace it, so the version stays the pinned one until this file is changed.
RUN curl -fsSL -o /tmp/codex.tar.gz "https://github.com/openai/codex/releases/download/rust-v${CODEX_VERSION}/codex-aarch64-unknown-linux-musl.tar.gz" \
 && echo "$CODEX_SHA256  /tmp/codex.tar.gz" | sha256sum -c - \
 && mkdir -p /tmp/codex /opt/codex && tar -xzf /tmp/codex.tar.gz -C /tmp/codex \
 && install -m 755 /tmp/codex/codex-aarch64-unknown-linux-musl /opt/codex/codex \
 && ln -s /opt/codex/codex /usr/local/bin/codex && rm -rf /tmp/codex /tmp/codex.tar.gz

RUN useradd -m -u 1002 -s /bin/bash astra
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
COPY astra-env.sh /etc/profile.d/astra-env.sh
COPY pre-push /etc/holyastra/hooks/pre-push
COPY sshd_config /etc/holyastra/sshd_config
COPY astra-gate /usr/local/bin/astra-gate
COPY astra-usage /usr/local/bin/astra-usage
RUN chmod 755 /usr/local/bin/entrypoint.sh /etc/holyastra/hooks/pre-push /usr/local/bin/astra-gate /usr/local/bin/astra-usage && mkdir -p /run/sshd \
 && git config --system core.hooksPath /etc/holyastra/hooks \
 && git config --system credential.https://github.com.helper '' \
 && git config --system --add credential.https://github.com.helper '!/usr/bin/gh auth git-credential' \
 && git config --system user.name 'Astra (pi6)' \
 && git config --system user.email 'noreply@holyastra.local'

USER astra
WORKDIR /workspace
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/entrypoint.sh"]
