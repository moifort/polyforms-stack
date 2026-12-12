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

## Handing Neon a task (a session the person follows)

Neon's sessions never show in the Claude app, so a task for Neon is always a **Claude session in
the Claude container that drives it**: Claude briefs Neon, verifies what it says in the code,
reviews its diffs and reports to the person; Neon inventories and codes. Used on 2026-12-11 for a
server performance pass and a dead-code cleanup.

**The session asked for a Neon task never drives it itself: it starts a child session**
(`start_session`, fresh context, the task as its brief) and only reads that child's reports (the
person's word, 2026-12-12). The child is the one that takes the steps below: it shows as its own
row nested under the asking session, the person can open and steer it, and its reports come back
on their own instead of the asking session polling the host over SSH.

1. **Agree the method with the person first**: the target and its measure (reads per request,
   lines removed…), what is untouchable (schema fields outside the deprecation runbook,
   migrations, data still on production records, visible UI, CI, infra, secrets), and the merge
   rule: Claude merges once every check is green (a measurable, behaviour-neutral change), or
   **every pull request waits for the person's word** (deletions, refactors: a green CI only
   proves what the tests cover).
2. **Quota**: `gemini.sh usage` before anything. Size the task to it (one `--mode plan` run per
   area rather than one for the whole code base) and say so if it would exhaust the week; the
   nightly `gemini-audit` needs 15 % of the week left.
3. **Brief file** in the task data folder (`~/.claude/taches-donnees/<task>/brief.md`), written in
   the person's language, self-contained: the person's words, who does what (Neon only through
   `gemini.sh run`, a fresh conversation every run, so each prompt carries the whole context;
   Claude's clone read-only), the steps, the deliverable files (`inventory.md`, `state.md`) a
   Mac session can read, the untouchable list, the checks Neon runs in its clone before a push,
   at most 3 rounds with Neon per pull request, and the stop points where Claude waits for the
   person.
4. **Inventory before code** for anything that deletes or reshapes: Neon lists in `--mode plan`
   (file, why, evidence, risk), Claude checks every item in the code and drops what does not hold,
   the person picks the first area. Then one small pull request per area, `gemini/<task>-<area>`.
5. **Start it** with the host's launcher, which trusts the folder and opens the session with Remote
   Control (it shows in the Claude app under the host's environment):

       docker exec -u claude holyclaude /opt/taches/lancer-session-code.sh <id> "<title>" \
         /workspace/<repo> claude-opus-5-5 /home/claude/.claude/taches-donnees/<task>/brief.md

   Copy the brief in with `docker cp` and `chown claude:claude` it. Never restart `holyclaude` or
   touch its timers.
6. **Follow it**: the session waits at its stop points; the person answers it in the Claude app
   (Remote Control), or the child session reads its files over SSH
   (`docker exec -u claude holyclaude cat …`) and sends the answer with
   `docker exec -u claude holyclaude tmux send-keys -t code-<id> '<message>' Enter`.

## Limits

- The token acts as its owner, an admin: no ruleset on `main` can stop it without stopping the
  owner too. The hook and the rules are the guard. A hard lock needs a GitHub App with Contents and
  Pull requests write, installed on the repository, plus a ruleset on `main` that only
  repository admins bypass.
- `auto` mode needs the terminal sandbox, absent in the container; `always-proceed` stands in.
