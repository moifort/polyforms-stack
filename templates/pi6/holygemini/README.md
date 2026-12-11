# holygemini: Gemini (Antigravity CLI) beside the Claude container

A container on the server host (arm64) that runs Google's Antigravity CLI (`agy`, Gemini 4 Neon)
for audit, performance and refactoring work. Its sessions never show in the Claude app, so a Claude
session in the Claude container drives it and reports there: it hands a prompt over SSH and reads
the answer back. Not a stack: `stack init` never copies this folder; it is copied by hand to the host.

## What it is

- `Dockerfile`: `debian:bookworm-slim`, git, gh (cli.github.com apt), tmux, D-Bus, gnome-keyring,
  OpenSSH, tini; `agy` pinned (Google's tarball, sha512 from Google's release manifest), root-owned
  in `/opt/agy` so its background self-update cannot replace it. Upgrade: bump the three `AGY_*`
  arguments from `https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests/linux_arm64.json`.
- User `gemini` (uid 1001), home and clone in their own volumes; nothing shared with the Claude
  container, no Docker socket, no USB.
- `entrypoint.sh`: one D-Bus session and an unlocked Secret Service keyring (empty password,
  files in the home volume), where `agy` keeps its OAuth token; then an unprivileged `sshd`.
- `agy-gate`: the forced command of the only SSH key (`run`, `usage`, `models`, `sync`; anything
  else refused). `gemini.sh` is its client, for the Claude container's task folder.
- `pre-push`: a system hook that refuses every push but `gemini/*` branches.
- `GEMINI.md`: global rules, copied to `~/.gemini/GEMINI.md`; they send `agy` to the
  repository's `CLAUDE.md`.
- `agy-settings.json`: `~/.gemini/antigravity-cli/settings.json`; `always-proceed` inside the
  container, no AI-credit overage, a few deny rules. Replace `REPO` with the clone's folder.

## Install

1. Copy this folder to `/srv/stack/holygemini`; create `/srv/appdata/holygemini/{home/.gemini/antigravity-cli,workspace,secrets}`,
   copy `GEMINI.md` and `agy-settings.json` into the home, `chown -R 1001:1001` and `chmod 700` it,
   and create an empty `secrets/github_token` (600, uid 1001).
2. In the Claude container, as its user: `ssh-keygen -t ed25519 -N '' -f ~/.claude/holygemini/id_ed25519`
   (the `.claude` volume persists); write `restrict <its public key>` to
   `/srv/appdata/holygemini/home/.ssh/authorized_keys` (600, uid 1001). Copy `gemini.sh` into the
   task folder mounted at `/opt/taches`.
3. `docker compose build && docker compose up -d`, then clone the project in the container:
   `git clone --filter=blob:none https://github.com/<owner>/<repo>.git /workspace/<repo>`.
   The SSH port is published on the docker0 gateway (`172.17.0.1:2222`), not on the LAN.

## Steps only the owner can take

- **Subscription**: paid Google AI Pro on a personal Google account (a Workspace account gets no
  Antigravity plan; a standard trial gets no Neon).
- **Sign-in**: `docker exec -it -u gemini holygemini tmux new -s agy agy`, pick Google OAuth, open
  the printed URL, sign in, paste the code shown back into `agy`. `agy usage` then shows the plan.
- **GitHub token**: fine-grained, the project's repository only, Contents and Pull requests read
  and write, 90 days; written to `secrets/github_token`
  (`sudo tee /srv/appdata/holygemini/secrets/github_token`).

## Use

From a Claude session in the Claude container:

    /opt/taches/gemini.sh sync
    /opt/taches/gemini.sh run --model gemini-4-neon-high --mode plan --json < prompt.md
    /opt/taches/gemini.sh usage

## Limits

- The token acts as its owner, an admin: no ruleset on `main` can stop it without stopping the
  owner too. The hook and the rules are the guard. A hard lock needs a GitHub App with Contents and
  Pull requests write, installed on the repository, plus a ruleset on `main` that only
  repository admins bypass.
- `auto` mode needs the terminal sandbox, absent in the container; `always-proceed` stands in.
