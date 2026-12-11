# holygemini: Google Antigravity CLI (agy) on the server host (arm64), beside holyclaude, never sharing its home.
# Debian slim arm64 + git, gh, tmux, and a Secret Service keyring for agy's OAuth token.
FROM debian:bookworm-slim

# Pinned Antigravity CLI build, taken from Google's own release manifest
# (https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests/linux_arm64.json,
# the URL the official installer https://antigravity.google/cli/install.sh reads). Bump all three together.
ARG AGY_VERSION=1.5.27
ARG AGY_URL=https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.27-6126849739325440/linux-arm/cli_linux_arm64.tar.gz
ARG AGY_SHA512=a3fd0c0844122e9c49471dca97064a34767291243466465be87ade0a258c2f3f36b206b3d0b3c4d281464a8541f56f8675c179952bb258b75d018b95e4d2bf23

RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl git tmux jq less procps tini unzip \
      dbus dbus-x11 gnome-keyring libsecret-tools openssh-server \
 && mkdir -p -m 755 /etc/apt/keyrings \
 && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
 && echo "deb [arch=arm64 signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list \
 && apt-get update && apt-get install -y --no-install-recommends gh \
 && rm -rf /var/lib/apt/lists/*

# The binary lives root-owned in /opt/agy: the CLI's background self-update cannot replace it,
# so the version stays the pinned one until this file is changed.
RUN curl -fsSL -o /tmp/agy.tar.gz "$AGY_URL" \
 && echo "$AGY_SHA512  /tmp/agy.tar.gz" | sha512sum -c - \
 && mkdir -p /opt/agy && tar -xzf /tmp/agy.tar.gz -C /opt/agy antigravity \
 && chmod 755 /opt/agy/antigravity && ln -s /opt/agy/antigravity /usr/local/bin/agy \
 && rm /tmp/agy.tar.gz

# Bun, pinned to the version the Claude container runs, so the agent can run the project's tests.
ARG BUN_VERSION=1.4.4
ARG BUN_SHA256=baa6bb36f51d6e58561e02bbea825038a9df454f673d6d776e8bbf86f8c7850e
RUN curl -fsSL -o /tmp/bun.zip "https://github.com/oven-sh/bun/releases/download/bun-v${BUN_VERSION}/bun-linux-aarch64.zip" \
 && echo "$BUN_SHA256  /tmp/bun.zip" | sha256sum -c - \
 && unzip -q /tmp/bun.zip -d /tmp && install -m 755 /tmp/bun-linux-aarch64/bun /usr/local/bin/bun \
 && ln -s /usr/local/bin/bun /usr/local/bin/bunx && rm -rf /tmp/bun.zip /tmp/bun-linux-aarch64

RUN useradd -m -u 1001 -s /bin/bash gemini
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
COPY agy-env.sh /etc/profile.d/agy-env.sh
COPY pre-push /etc/holygemini/hooks/pre-push
COPY sshd_config /etc/holygemini/sshd_config
COPY agy-gate /usr/local/bin/agy-gate
RUN chmod 755 /usr/local/bin/entrypoint.sh /etc/holygemini/hooks/pre-push /usr/local/bin/agy-gate && mkdir -p /run/sshd \
 && git config --system core.hooksPath /etc/holygemini/hooks \
 && git config --system credential.https://github.com.helper '' \
 && git config --system --add credential.https://github.com.helper '!/usr/bin/gh auth git-credential' \
 && git config --system user.name 'Gemini (pi6)' \
 && git config --system user.email 'noreply@holygemini.local'

USER gemini
WORKDIR /workspace
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/entrypoint.sh"]
