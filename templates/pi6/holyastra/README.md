# holyastra: Astra (OpenAI Codex CLI) beside the Claude container

A container on the server host (arm64) that runs OpenAI's Codex CLI (`codex`, GPT-6.3 Astra) on
the owner's ChatGPT subscription, for audit and review work. Its sessions never show in the Claude
app, so a Claude session in the Claude container drives it and reports there: it hands a prompt
over SSH and reads the answer back. The twin of [`holygemini`](../holygemini/README.md) (Gemini 4
Neon), built the same way, sharing nothing with it but one lock. Not a stack: `stack init` never
copies this folder; it is copied by hand to the host.

## What it is

- `Dockerfile`: `debian:bookworm-slim`, git, gh (cli.github.com apt), tmux, ripgrep, bubblewrap,
  OpenSSH, tini; `codex` pinned (OpenAI's `codex-aarch64-unknown-linux-musl.tar.gz`, sha256 from
  the GitHub release page) with `codex-code-mode-host` beside it (its own asset: without it every
  tool call fails, « Code Mode is unavailable »), root-owned in `/opt/codex` so `codex update`
  cannot replace them. About 840 MB, a few MB of memory at rest, about 200 MB during a run.
  Upgrade: bump `CODEX_VERSION`, `CODEX_SHA256` and `CODEX_HOST_SHA256` from
  `https://github.com/openai/codex/releases` (stable `rust-v*` tags only), and the image tag in
  `compose.yaml`. No Bun: add it as `holygemini` does the day Astra must run the project's tests.
- User `astra` (uid 1002), home and clone in their own volumes; nothing shared with the Claude
  container or `holygemini`, no Docker socket, no USB.
- `compose.yaml`: `seccomp=unconfined` with **every capability dropped and `no-new-privileges`**.
  Codex's Linux sandbox (bubblewrap) creates a user namespace, which Docker's default seccomp
  profile refuses; without it `--mode plan` could not be enforced. Memory capped at 1.5 GB.
- `entrypoint.sh`: an unprivileged `sshd`, nothing else. The sign-in is a file
  (`~/.codex/auth.json`, `cli_auth_credentials_store = "file"`), so there is no keyring.
- `astra-gate`: the forced command of the only SSH key (`run`, `usage`, `models`, `sync`; anything
  else refused). `astra.sh` is its client, for the Claude container's task folder.
  - `run --mode plan` (the default): Codex's **read-only sandbox**. The commands it runs can write
    nowhere and reach no network; only Codex itself talks to OpenAI.
  - `run --mode accept-edits`: **no Codex sandbox** (`danger-full-access`), the container is the
    boundary. Codex's `workspace-write` sandbox keeps `.git` read-only, so it could neither commit
    nor push; there is no `auto` mode.
  - `--timeout` is enforced by coreutils `timeout` (`codex exec` has none); `--json` gives
    Codex's JSON Lines events, the last `agent_message` item being the answer.
- `astra-usage`: the plan and what is left of its quota (`--free`: exit 0 while quota is left,
  1 once spent or unreadable; see [Never on credits](#never-on-credits)). Codex shows them only in its interactive
  screen (`/status`, `/usage`), so this asks Codex's own app server over stdio
  (`account/read`, `account/rateLimits/read`: experimental protocol, recheck at each upgrade).
- `pre-push`: a system hook that refuses every push but `astra/*` branches.
- `AGENTS.md`: global rules, copied to `~/.codex/AGENTS.md`; they send Codex to the repository's
  `CLAUDE.md`, which `config.toml` also loads as the project's instructions
  (`project_doc_fallback_filenames`) when the repository has no `AGENTS.md`.
- `config.toml`: `~/.codex/config.toml`; `gpt-6.3-astra` at `high` reasoning, `approval_policy =
  "never"`, read-only by default, ChatGPT sign-in forced (`forced_login_method`), no update check,
  no analytics, no web search. Replace `REPO` with the clone's folder.

## Install

1. Copy this folder to `/srv/stack/holyastra`; create
   `/srv/appdata/holyastra/{home/.codex,home/.ssh,workspace,secrets}`, copy `AGENTS.md` and
   `config.toml` (with `REPO` replaced) into `home/.codex`, create an empty `secrets/github_token`
   (600), then `chown -R 1002:1002` the three folders and `chmod 700` `home` and `secrets`.
2. In the Claude container, as its user: `ssh-keygen -t ed25519 -N '' -f ~/.claude/holyastra/id_ed25519`
   (the `.claude` volume persists); write `restrict <its public key>` to
   `/srv/appdata/holyastra/home/.ssh/authorized_keys` (600, uid 1002). Copy `astra.sh` into the
   task folder mounted at `/opt/taches`, **and the current `gemini.sh` of `holygemini` with it**:
   both take the runners' lock (below).
3. `docker compose build && docker compose up -d`, then `docker builder prune -f` (the build
   cache is 2 GB). Once the GitHub token is in place, clone the project in the container:
   `docker exec holyastra bash -lc 'gh repo clone <owner>/<repo> /workspace/<repo> -- --filter=blob:none'`.
   The SSH port is published on the docker0 gateway (`172.17.0.1:2223`), not on the LAN.

## Steps only the owner can take

- **Subscription**: ChatGPT Plus or above (Free and Go get no Astra and no CLI). Never an API key:
  `config.toml` forces the ChatGPT sign-in and the gate unsets `OPENAI_API_KEY` / `CODEX_API_KEY`,
  so a run can never fall back to pay-per-token billing.
- **Sign-in**: `docker exec -it -u astra holyastra codex login --device-auth` prints
  `https://auth.openai.com/codex/device` and a one-time code valid 15 minutes; open the link, sign
  in, type the code. `astra.sh usage` then shows the plan.
- **GitHub token**: fine-grained, the project's repository only, Contents and Pull requests read
  and write, 90 days; written to `secrets/github_token`
  (`sudo tee /srv/appdata/holyastra/secrets/github_token`).

## Use

From a Claude session in the Claude container:

    /opt/taches/astra.sh sync
    /opt/taches/astra.sh run --mode plan --timeout 30m --json < prompt.md
    /opt/taches/astra.sh usage
    /opt/taches/astra.sh free
    /opt/taches/astra.sh models

`--model` and `--effort` (`low` to `max`) override `config.toml` for one run.

**Pictures** (screens to review, a mock-up): store each one in a named set, then attach the
whole set to a run. A set lives in `/workspace/.inbox/<set>`, outside every clone, and a file put
again under the same name replaces the old one.

    /opt/taches/astra.sh put --images ux-home --name home.png < home.png
    /opt/taches/astra.sh run --images ux-home --timeout 40m --json < prompt.md

Pictures cost quota: say in the prompt what each one shows, and send only the screens the task
is about.

## Never on credits

Past the plan's quota, Codex keeps working by billing the account's credits. Astra never does:
it runs only on the plan's quota. Before every `run` (each round of a task, a delegation, a
recovery), the caller runs `/opt/taches/astra.sh free`. It exits 1 once any window of any limit
reaches 95 % (so a run cannot spill over before it ends), once a limit is reached, or when the
quota cannot be read; Claude Opus then does that work itself, visual work included, in place of
Astra, and gives it back to Astra once the window resets. A scheduler that picks a task's model
(T3 on the host) applies the same switch before each occurrence, on the thread only. A run
already started is not stopped.

## One runner at a time

The host has 8 GB of memory and the Claude container keeps 6: Astra and Neon never work at the
same time. `astra.sh` and `gemini.sh` take the same lock for `run` and `sync`
(`flock /home/claude/.claude/runners.lock`, in the Claude container, where both clients run); the
second waits up to 3 h, then fails. `usage` and `models` never wait. The containers still share
no volume: the lock lives with the caller. A task that drives both sizes its `--timeout`
knowing a run may first wait for the other runner's.

## Handing Astra a task (a session the person follows)

The method is Neon's, in [`holygemini`'s README](../holygemini/README.md#handing-neon-a-task-a-session-the-person-follows),
with `astra.sh` for `gemini.sh` and `astra/<task>-<area>` for the branches: a child session of
the one asked, the method agreed first, the quota read, a self-contained brief file, an inventory
before any code, Claude checking every item in the code. What differs:

- **Astra starts with dry runs.** Until the person gives it a role, it runs in `--mode plan`
  only: it writes nothing and opens no pull request. Its first job is to redo an inventory Neon
  already made, from the same brief, so the person can compare the two.
- **Quota**: `astra.sh usage` before anything, and `astra.sh free` before every run: spent, Claude
  does the step instead ([Never on credits](#never-on-credits)). A Plus plan gives a five-hour window and a weekly
  one; at `high` reasoning, one inventory run of an area costs a visible share of the five-hour
  window. One `--mode plan` run per area, never one for the whole code base.
- **Astra reads the whole clone, refs included.** On 2026-12-12, detached at an older commit to
  redo Neon's inventory, it saw the local `main` 24 commits ahead and reviewed that instead (it
  said so). To pin a review to a commit, `sync` first, then detach the clone there and delete the
  local `main` (`git branch -D main`); the next `sync` recreates it.
- **Each run is a fresh conversation** (`codex exec`): every prompt carries the whole context.
  The repository's `CLAUDE.md` is loaded by Codex itself on every run.
- **Reading a run**: with `--json`, the answer is the last
  `{"type":"item.completed","item":{"type":"agent_message",…}}` line; `turn.completed` carries
  the tokens used.

      jq -rs '[.[] | select(.type == "item.completed" and .item.type == "agent_message")] | last.item.text' run.jsonl

## Limits

- The token acts as its owner, an admin: no ruleset on `main` can stop it without stopping the
  owner too. The hook and the rules are the guard. A hard lock needs a GitHub App with Contents and
  Pull requests write, installed on the repository, plus a ruleset on `main` that only
  repository admins bypass.
- `seccomp=unconfined` widens the kernel surface a process in the container can reach to what any
  unprivileged user of the host has. The container holds no capability and no setuid path in
  exchange, runs as uid 1002, and mounts nothing of the host but its own three folders.
- In `accept-edits` nothing but the container, the hook and the token's scope bounds what Codex
  does: use it only for a task whose brief names its branch and its checks.
