---
id: ci-autofix
scope: machine
runtime: server
cadence: "every 30 minutes behind a gate script (a red run, or the daily round once a day)"
title: CI and pull requests (on every red run, and daily)
---

Keep every CI of the repositories checked out under `{{CODE_DIR}}` green, without the person:
repair any workflow left red on the default branch or a release tag, whatever started it (a push,
a schedule such as a nightly TestFlight, a manual run, a tag); once a day, go over every branch
and every open pull request too, merge the dependency pull requests whose checks pass, and repair
the red ones. Write a report in the person's language. This routine runs on a server (a Docker
host with Claude Code and Remote Control, no Xcode, no Android SDK). Work inline, never a
subagent.

A red run nobody repairs is a broken promise to readers: a Release-only compile error once kept a
nightly TestFlight red two nights running, and a tester stayed on an old build until a person
noticed; dependency pull requests waited three weeks with every check green.

## Two kinds of pass
The host runs the [gate script](#appendix-the-gate-script) every 30 minutes, before any session.
It writes `<data dir>/pending.json` (`{"daily": <bool>, "runs": [...]}`) and sends this prompt only
when there is work:

- **A red run**: it lists each repository's runs (`gh run list --limit 200`), keeps the default
  branch and the release tags (`^[a-z-]*v[0-9]`), takes the latest completed run of each
  workflow, and hands over the ones that are `failure`, `timed_out` or `startup_failure`, finished
  more than 20 minutes ago (the session that pushed gets its chance first), less than 7 days old,
  never handed before (key: repository, run, attempt), at most 3 times for one workflow on one
  commit. A newer run of the same workflow hides an older red. Workflows GitHub manages itself
  (event `dynamic`, Dependabot) are ignored.
- **The daily round** (`daily: true`), once a day from a set hour, after the nightly workflows
  have finished: every repository, every red run, branch and pull request (step 5).

A lock younger than 3 hours stops the gate, so passes never overlap. The host runs the gate as the
scheduler's start condition (a systemd `ExecCondition`: exit 1 skips the pass, at no cost).

## Standing authorisation
The person authorised this routine, without asking them, to:

- **push a fix directly to the default branch** when every line it changes is verified on this
  host (server code, scripts, tests, workflow files, configuration): typecheck, the test families,
  linter and schema check as the project prescribes, all green here before the push;
- push a branch `claude/ci-<run id>` and open a pull request from it for **any change this host
  cannot build** (an iOS app, an Android app, any compiled app): CI builds it;
- push fixes onto a dependency pull request's branch, and onto a red branch of a routine whose
  session is gone (step 5);
- **merge any dependency pull request, minor or major, once every one of its checks is green**,
  and merge its own `claude/ci-*` pull requests on the same condition;
- rerun a failed run (`gh run rerun`), start a workflow by hand on the default branch or on a
  branch of its own (`gh workflow run`), open or comment on issues labelled `decision`.

Nothing else: never tag, never release, never deploy by hand, never terraform, migrate or touch a
secret, never force-push a branch it did not create. Every rule of each project's `CLAUDE.md` and
of the stack rules applies: language, commit style, changelog never touched, verification before
commit, deprecate rather than remove an API field.

## Never make CI green by weakening it
A fix repairs the cause. It never deletes, skips, disables or loosens a test, a lint rule, a type
check, a schema check, a build step or a workflow condition; never adds `continue-on-error`,
`|| true`, `@ts-ignore` or a lint suppression to pass; never lowers a threshold; never holds a
dependency back to dodge a failure without a bound that says why (`allowedVersions` with its
`description`). A flaky test is made deterministic, not retried in a loop. When the only way to
green is to weaken a check, stop: it is a `decision` issue.

## State
`<data dir>/state.md` lists every run handled with its outcome (`fixed <commit or pr>`,
`rerun green`, `superseded`, `decision <issue>`, `gave up`), the open `claude/ci-*` pull requests,
the dependency pull requests merged or blocked, and the issues opened. Read it first; rewrite it
last. Remove each run from `pending.json` once handled; delete the file when done.

## 0. Lock (first)
Write `<data dir>/lock`; remove it at the end, also when stopping early. Remove the worktrees
earlier passes left behind (`git worktree prune`). The checkouts are shared with other sessions:
work only in worktrees, never commit, stash, reset or switch branch in a checkout. Run a command
that edits files only once `cd` into the worktree has succeeded (`cd <worktree> && ...`), never
after a chain that may have failed.

## 1. Still red?
For each run of `pending.json`: `gh run list --repo <repo> --workflow "<workflow>" --limit 5`.
A newer run of that workflow exists: in progress, watch it (`gh run watch <id> --exit-status`);
green, the run is `superseded`, nothing to do; red, handle the newer one instead. An open pull
request, or a commit on the default branch after the red one, that already fixes the cause:
watch it rather than fix it twice.

## 2. Diagnose
Read the failure: `gh run view <id> --attempt <n> --log-failed` (stale logs survive in
`~/.cache/gh`: remove the run's cached file if what you read does not match the run), the job and
step that failed, and the annotations at the top of the run (an Xcode error is there, raw). Sort it:

- **Code**: a compile error (Release-only included), a failing test, a lint or format error, a
  schema break, a script or workflow file that is wrong, a dependency upgrade that broke the
  build. Step 3.
- **Transient**: a runner lost or cancelled, a network timeout, a registry or store answering 5xx,
  a simulator that did not boot, the same job green on a neighbouring run. Rerun once
  (`gh run rerun <id> --failed`) and watch it. Green: `rerun green`. Red again on the same error:
  sort it again, never a second blind rerun.
- **Infrastructure or account**: an expired secret, certificate or provisioning profile, an
  agreement to accept, a quota or prepaid credit used up, a permission refused, a billing limit,
  a service deprecated. No code fixes it. Open (or comment on the open one) a GitHub issue
  labelled `decision` in that repository: what failed, the log lines, what the person must do,
  how to rerun after. Report it at the top.
- **Unclear**: say what you found, open a `decision` issue, do not guess.

## 3. Fix
1. Worktree on a new branch from the default branch:
   `git -C <checkout> worktree add build/wt-ci-<run id> -b claude/ci-<run id> origin/<default branch>`
   (for a red pull request or branch, a worktree on that branch instead). Install dependencies as
   the project requires.
2. Reproduce what can run here (typecheck, tests, linter, schema check), then fix the root cause.
   Look for the same cause elsewhere (the same mistake in other files, the same symbol under the
   same condition) and fix it in the same change.
3. Verify what runs here, as the project prescribes. Never push a fix that fails a check run here.
4. Commit: conventional commit, English, body with the cause and the run's URL, then the
   `Co-Authored-By` trailer.
5. **Where it goes**:
   - every changed line verified here: rebase on the default branch and push it there directly
     (`git push origin HEAD:<default branch>`; refused because the branch moved, rebase and push
     again, never force); then step 4.3;
   - anything this host cannot build (app code): push the branch, open a pull request
     (`gh pr create --label ci`, create the label if missing; body: the failed run, the cause, the
     fix, where else it was looked for, how it was verified); then step 4.

## 4. Verify, merge, run again
1. **Merge only what a run of the branch really exercised**: the job that failed must have run
   green on the branch. The pull request's checks count when they run that job in the same
   configuration (a Debug pull request build does not prove a Release-only fix). Otherwise start
   the failed workflow itself on the branch with its no side effect input
   (`gh workflow run <file> --ref claude/ci-<run id> -f <input>`, for instance an upload skipped)
   and watch it. When nothing on a branch can exercise the job, the pull request stays open for
   the person, labelled `ci`, and the report says so.
2. `gh pr checks <n> --watch`. Red: read the log, fix, commit, push, watch again. At most
   **4 rounds**; still red, leave the pull request open with the last error in a comment, open a
   `decision` issue, move on. All green: the default branch moved meanwhile, rebase on it, push
   (`--force-with-lease`, this branch only), watch again; a conflicting rebase is aborted and
   reported. Then `gh pr merge <n> --squash --delete-branch`.
3. **Run the failed workflow again until green**:
   - started by a push: the new commit's own runs are the new run; watch every one of them, by
     `headSha` (`gh run list --branch <default branch> --json databaseId,headSha,name,status,conclusion`;
     `--commit` returns nothing), deploy included;
   - started by a schedule or by hand: `gh workflow run <file> --ref <default branch>` (with the
     inputs the failed run had), then watch it;
   - started by a release tag: never move or create a tag. A transient failure is rerun
     (`gh run rerun`); a code fix on the default branch does not reach the tag, so the report says
     a new release tag is needed and a `decision` issue asks for it.
   Red again on a new cause: back to step 2, the same caps apply. A red the fix caused is fixed
   forward, or reverted (directly, or by a pull request for app code) if not green within 2 rounds.
4. Remove the worktree.

## 5. The daily round
Only when `daily` is true. For every repository:

1. **The default branch and the tags**: every workflow whose latest run is red, handed or not,
   gets steps 1 to 4 (the gate may have reached its cap: say so).
2. **Dependency pull requests** (labelled `dependencies`; the `stack` label apart, which the
   upgrade routine owns):
   - every check green and mergeable: merge it (`gh pr merge <n> --squash --delete-branch`), minor
     or major alike, then watch the default branch's runs of the merge commit as in step 4.3;
   - checks pending: watch them, within the pass;
   - a check red: diagnose it (step 2). A transient failure is rerun. A code failure is fixed on
     the pull request's branch (the code the new version requires, a workflow input a new major
     renamed), verified, pushed, watched, merged once green. A version that cannot work here (a
     peer it breaks, a runtime it drops) gets an `allowedVersions` bound in the Renovate
     configuration with its reason, pushed as in step 3.5, and the pull request is closed with
     that reason;
   - conflicting: tick the rebase box in the pull request body (`- [ ] <!-- rebase-check -->`
     becomes `- [x] <!-- rebase-check -->`) and leave it to the next Renovate run.
   For a **major** merged, find why it was offered and what it brings: the pull request body
   (Renovate pastes the release notes), else the package's releases (`gh release view` on its
   repository) or its `CHANGELOG`.
3. **Other open pull requests and branches with a red latest run**: a `claude/*` branch whose
   routine session is still running (`tmux ls`, the routine's state file) or that moved in the
   last 24 hours is left to its owner; one whose owner is gone gets the fix pushed onto its
   branch, then its own routine's rules for merging. A person's branch or pull request is never
   touched: it is listed in the report.
4. **Scheduled workflows that did not run** (no run for twice their period) are listed.

## Limits
- At most 3 new pull requests per pass across all repositories, the deploy and release workflows
  first; at most 3 open `claude/ci-*` pull requests per repository; at most 3 direct pushes to a
  default branch per pass.
- Never touch infrastructure, secrets or migrations to make a run green. Never comment on a design
  board.

## Report (short, scannable)
Starts with what needs the person (`decision` issues, pull requests waiting for them, a release
tag needed). Then one block per run handled: repository, workflow, how it started, the cause in
one sentence, what was done (commit, pull request, rerun, issue), the result of the run again.
On a daily round, the dependency updates merged (minor ones on one line each: package, from, to)
and, for **each major merged**: the package, `from → to`, why it was taken (a security fix, the
end of support of the old major, a feature or fix the project needs, or simply the current
major), and in two or three lines what the new version brings, from its changelog or release
notes. Then the branches and pull requests left to their owners. A pass where every run was
superseded says so in one line.

## Appendix: the gate script
`detect.sh`, run on the host as the routine's user every 30 minutes, the systemd start condition
of the routine's service. Exit 0 with `<data dir>/pending.json` written when there is work; exit
1 otherwise.

```sh
#!/bin/sh
# Gate of the ci-autofix routine: no Claude, costs nothing when there is nothing to do.
# Exit 0, with pending.json ({"daily": ..., "runs": [...]}) written, when a workflow is red on the
# default branch (or a release tag) of a repository under CI_AUTOFIX_CODE and was never handed
# over, or when the daily round is due (once a day from DAILY_HOUR, Paris time); exit 1 otherwise.
# For a trial: CI_AUTOFIX_DATA, CI_AUTOFIX_REPOS ("owner/name ..."), CI_AUTOFIX_BRANCH,
# CI_AUTOFIX_GRACE (minutes), CI_AUTOFIX_DAILY_HOUR.
set -eu
DATA=${CI_AUTOFIX_DATA:?the routine's data directory}
CODE=${CI_AUTOFIX_CODE:-{{CODE_DIR}}}
BRANCH=${CI_AUTOFIX_BRANCH:-main}
GRACE=${CI_AUTOFIX_GRACE:-20}   # minutes after the run ended: the session that pushed fixes first
DAYS=7                          # an older red is left alone
MAX=3                           # passes at most for one workflow on one commit
DAILY_HOUR=${CI_AUTOFIX_DAILY_HOUR:-11}   # the daily round, once the nightly workflows are done
mkdir -p "$DATA"
touch "$DATA/handed.tsv"

# A pass still running (lock younger than 3 hours): no new prompt.
if [ -f "$DATA/lock" ] && [ $(( $(date +%s) - $(date -r "$DATA/lock" +%s) )) -lt 10800 ]; then
  exit 1
fi

REPOS=${CI_AUTOFIX_REPOS:-$(for d in "$CODE"/*/; do
  git -C "$d" remote get-url origin 2>/dev/null |
    sed -En 's#^(https://github\.com/|git@github\.com:)([^/]+/[^/]+)$#\2#p' | sed 's/\.git$//'
done)}

found=$(mktemp)
for repo in $REPOS; do
  # A gh failure (network, rate limit) is not a red: the next tick tries again.
  gh run list --repo "$repo" --limit 200 \
    --json databaseId,attempt,workflowName,status,conclusion,headBranch,headSha,event,createdAt,updatedAt,url \
    2>/dev/null |
  jq -c --arg repo "$repo" --arg branch "$BRANCH" --argjson grace "$GRACE" --argjson days "$DAYS" '
    map(select(.event != "dynamic"))   # Dependabot and other workflows GitHub manages
    | map(select(.headBranch == $branch or (.event == "push" and (.headBranch | test("^[a-z-]*v[0-9]")))))
    | group_by([.workflowName, .headBranch == $branch])
    | map(max_by(.createdAt))
    | map(select(.status == "completed"
        and (.conclusion | IN("failure", "timed_out", "startup_failure"))
        and (.createdAt | fromdateiso8601) > (now - $days * 86400)
        and (.updatedAt | fromdateiso8601) < (now - $grace * 60)))
    | .[] | {repo: $repo, run: .databaseId, attempt, workflow: .workflowName, branch: .headBranch,
             sha: .headSha, event, url, failedAt: .updatedAt}' >>"$found" || true
done

pending=$(mktemp)
while IFS= read -r line; do
  [ -n "$line" ] || continue
  key=$(printf '%s' "$line" | jq -r '[.repo, .run, .attempt] | @tsv')
  streak=$(printf '%s' "$line" | jq -r '[.repo, .workflow, .sha] | @tsv')
  grep -qxF "$key" "$DATA/handed.keys" 2>/dev/null && continue
  # Past MAX passes on one commit the session has reported it: stop insisting.
  [ "$(grep -cxF "$streak" "$DATA/handed.tsv")" -ge "$MAX" ] && continue
  printf '%s\n' "$key" >>"$DATA/handed.keys"
  printf '%s\n' "$streak" >>"$DATA/handed.tsv"
  printf '%s\n' "$line" >>"$pending"
done <"$found"
rm -f "$found"

# The daily round: once a day, from DAILY_HOUR.
daily=false
today=$(TZ=Europe/Paris date +%Y-%m-%d)
if [ "$(TZ=Europe/Paris date +%H)" -ge "$DAILY_HOUR" ] &&
   [ "$(cat "$DATA/last-daily" 2>/dev/null)" != "$today" ]; then
  daily=true
  printf '%s\n' "$today" >"$DATA/last-daily"
fi

if [ -s "$pending" ] || [ "$daily" = true ]; then
  # Runs handed to a pass that never handled them (session gone) stay in the list.
  [ -f "$DATA/pending.json" ] && jq -c '.runs[]?' "$DATA/pending.json" >>"$pending"
  earlier=$(jq -r '.daily // false' "$DATA/pending.json" 2>/dev/null || echo false)
  [ "$earlier" = true ] && daily=true
  jq -s --argjson daily "$daily" '{daily: $daily, runs: .}' "$pending" >"$DATA/pending.json.new" &&
    mv "$DATA/pending.json.new" "$DATA/pending.json"
  rm -f "$pending"
  exit 0
fi
rm -f "$pending"
exit 1
```
