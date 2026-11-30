---
id: ci-autofix
scope: machine
runtime: server
cadence: "every 30 minutes, behind the gate script: a pass starts only when a workflow is red"
title: CI autofix (on every red run)
---

Repair every workflow left red on the default branch of the repositories checked out under
`{{CODE_DIR}}`, whatever started it: a push, a schedule (the nightly TestFlight), a manual run, a
release tag. Each repair goes through a pull request that CI validates, is merged once every check
is green, and ends with the workflow that failed run again until it is green. Write a report in the
person's language. This routine runs on a server (a Docker host with Claude Code and Remote
Control, no Xcode, no Android SDK): **CI is the only build of an app**, so every fix takes the same
road, a pull request. Work inline, never a subagent.

A red run nobody repairs is a broken promise to readers: a Release-only compile error once
kept the nightly TestFlight red two nights running, and a tester stayed on an old build until a
person noticed. Nothing else watched a red that no push had started.

## The gate (no Claude when everything is green)
The host runs a shell script every 30 minutes, before any session: it lists the runs of each
repository (`gh run list --limit 200`), keeps the default branch and the release tags
(`^[a-z-]*v[0-9]`), takes the latest completed run of each workflow, and hands over the ones that
are `failure`, `timed_out` or `startup_failure`, finished more than 20 minutes ago (the session
that pushed gets its chance first), less than 7 days old, never handed before (key: repository,
run, attempt), at most 3 times for one workflow on one commit. It writes them to
`<data dir>/pending.json` and only then sends this prompt. A newer run of the same workflow,
in progress or done, hides an older red: there is nothing to hand. Workflows GitHub manages itself
(event `dynamic`, Dependabot) are ignored. A lock younger than 3 hours stops the gate, so passes
never overlap. The script is in the [appendix](#appendix-the-gate-script); the host runs it as the
scheduler's start condition (a systemd `ExecCondition`: exit 1 skips the pass).

## Standing authorisation
The person authorised this routine to push branches named `claude/ci-<run id>`, to open pull
requests from them, to **merge such a pull request once every one of its checks is green**, to
rerun a failed run (`gh run rerun`), to start a workflow by hand on `main` or on its own branch
(`gh workflow run`), and to open or comment on issues labelled `decision`. Nothing else: never push
to the default branch directly, never merge a red, pending or partial pull request, never tag,
never release, never deploy by hand, never terraform, migrate or touch a secret. Every rule of each
project's `CLAUDE.md` and of the stack rules applies: language, commit style, changelog never
touched, verification before commit, deprecate rather than remove an API field.

## Never make CI green by weakening it
A fix repairs the cause. It never deletes, skips, disables or loosens a test, a lint rule, a type
check, a schema check, a build step or a workflow condition; never adds `continue-on-error`,
`|| true`, `@ts-ignore` or a lint suppression to pass; never lowers a threshold. A flaky test is
made deterministic, not retried in a loop. When the only way to green is to weaken a check, stop:
it is a `decision` issue.

## State
`<data dir>/state.md` lists every run handled with its outcome (`fixed <pr>`, `rerun green`,
`superseded`, `decision <issue>`, `gave up`), the open `claude/ci-*` pull requests, and the
issues opened. Read it first; rewrite it last. `<data dir>/pending.json` is the gate's hand-over:
remove each run from it once handled; delete it when empty.

## 0. Lock (first)
Write `<data dir>/lock`; remove it at the end, also when stopping early. Remove the worktrees
earlier passes left behind (`git worktree prune`).

## 1. Still red?
For each run of `pending.json`: `gh run list --repo <repo> --workflow "<workflow>" --limit 5`.
A newer run of that workflow exists: in progress, watch it (`gh run watch <id> --exit-status`);
green, the run is `superseded`, nothing to do; red, handle the newer one instead. An open pull
request, of a person or a session, that already fixes the cause: leave it, report it.

## 2. Diagnose
Read the failure: `gh run view <id> --attempt <n> --log-failed` (stale logs survive in
`~/.cache/gh`: remove the run's cached file if what you read does not match the run), the job and
step that failed, and the annotations at the top of the run (an Xcode error is there, raw). Sort it:

- **Code**: a compile error (Release-only included), a failing test, a lint or format error, a
  schema break, a script or workflow file that is wrong. Step 3.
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
   `git -C <checkout> worktree add build/wt-ci-<run id> -b claude/ci-<run id> origin/<default branch>`.
   Install dependencies as the project requires.
2. Reproduce what can run here (typecheck, tests, linter, schema check), then fix the root cause.
   App code cannot be built here: read it twice, keep the change minimal, let CI build it. Look for
   the same cause elsewhere (the same mistake in other files, the same symbol under the same
   condition) and fix it in the same pull request.
3. Verify what runs here, as the project prescribes. Never push a fix that fails a check run here.
4. Commit: conventional commit, English, body with the cause and the run's URL, then the
   `Co-Authored-By` trailer. Push the branch, open the pull request (`gh pr create --label ci`,
   create the label if missing; body: the failed run, the cause, the fix, where else it was
   looked for, how it was verified).

## 4. Verify, merge, run again
1. **Merge only what a run of the branch really exercised**: the job that failed must have run
   green on the branch. The pull request's checks count when they run that job in the same
   configuration (a Debug pull request build does not prove a Release-only fix). Otherwise start
   the failed workflow itself on the branch with its no side effect input
   (`gh workflow run <file> --ref claude/ci-<run id> -f <input>`, for instance an upload skipped)
   and watch it. A workflow that cannot run on a branch without side effects (a deploy) is proven
   by the checks that gate it. When nothing on a branch can exercise the job, the pull request
   stays open for the person, labelled `ci`, and the report says so.
2. `gh pr checks <n> --watch`. Red: read the log, fix, commit, push, watch again. At most
   **4 rounds**; still red, leave the pull request open with the last error in a comment, open a
   `decision` issue, move on.
3. All green: the default branch moved meanwhile, rebase on it, push (`--force-with-lease`, this
   branch only), watch again; a conflicting rebase is aborted and reported. Then
   `gh pr merge <n> --squash --delete-branch`.
4. **Run the failed workflow again until green**:
   - started by a push: the merge commit's own runs are the new run; watch every one of them, by
     `headSha` (`gh run list --branch main --json databaseId,headSha,name,status,conclusion`;
     `--commit` returns nothing), deploy included;
   - started by a schedule or by hand: `gh workflow run <file> --ref main` (with the inputs the
     failed run had), then watch it;
   - started by a release tag: never move or create a tag. A transient failure is rerun
     (`gh run rerun`); a code fix merged on `main` does not reach the tag, so the report says a
     new release tag is needed and a `decision` issue asks for it.
   Red again on a new cause: back to step 2, the same caps apply. A red the fix caused is fixed
   forward through a `claude/ci-<run id>-fix` pull request, or reverted by a pull request if not
   green within 2 rounds.
5. Remove the worktree.

## Limits
- At most 3 new pull requests per pass across all repositories, the deploy and release workflows
  first; at most 3 open `claude/ci-*` pull requests per repository.
- Never touch a branch or pull request this routine did not create. Never comment on a design
  board. Never touch infrastructure, secrets or migrations to make a run green.

## Report (short, scannable)
One block per run handed: repository, workflow, how it started, the cause in one sentence, what
was done (pull request, rerun, issue), the result of the run again, merged or not. `decision`
issues and pull requests waiting for the person at the top. A pass where every run was superseded
says so in one line.

## Appendix: the gate script
`detect.sh`, run on the host as the routine's user, every 30 minutes. Exit 0 with
`<data dir>/pending.json` written when a run is handed over; exit 1 otherwise.

```sh
#!/bin/sh
# Gate of the ci-autofix routine: no Claude, costs nothing when everything is green.
# Exit 0, with pending.json written, when a workflow is red on the default branch (or a release
# tag) of a repository under CI_AUTOFIX_CODE and was never handed over; exit 1 otherwise.
# For a trial: CI_AUTOFIX_DATA, CI_AUTOFIX_REPOS ("owner/name ..."), CI_AUTOFIX_BRANCH,
# CI_AUTOFIX_GRACE (minutes).
set -eu
DATA=${CI_AUTOFIX_DATA:?the routine's data directory}
CODE=${CI_AUTOFIX_CODE:-{{CODE_DIR}}}
BRANCH=${CI_AUTOFIX_BRANCH:-main}
GRACE=${CI_AUTOFIX_GRACE:-20}   # minutes after the run ended: the session that pushed fixes first
DAYS=7                          # an older red is left alone
MAX=3                           # passes at most for one workflow on one commit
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

if [ -s "$pending" ]; then
  # Runs handed to a pass that never handled them (session gone) stay in the list.
  [ -f "$DATA/pending.json" ] && jq -c '.[]' "$DATA/pending.json" >>"$pending"
  jq -s . "$pending" >"$DATA/pending.json.new" && mv "$DATA/pending.json.new" "$DATA/pending.json"
  rm -f "$pending"
  exit 0
fi
rm -f "$pending"
exit 1
```
