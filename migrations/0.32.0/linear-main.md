---
id: linear-main
risk: safe
stacks: [any]
rule: rules/04-push.md#a-linear-main
check: "test \"$(gh api repos/{owner}/{repo} -q .allow_merge_commit)\" = false"
---

**What changes.** `main` takes no merge commit: work lands by rebase or fast-forward, a pull
request by squash. GitHub enforces it, so a stray merge is refused at the push instead of found
in the log. Merge commits already in the history stay: it is never rewritten.

**How to fix.** With `gh`, on the project's repository (`<owner>/<repo>`):

1. `gh api -X PATCH repos/<owner>/<repo> -F allow_merge_commit=false` (squash and rebase stay
   allowed).
2. Add the ruleset:

   ```bash
   gh api -X POST repos/<owner>/<repo>/rulesets --input - <<'EOF'
   {"name":"main: linear history","target":"branch","enforcement":"active",
    "conditions":{"ref_name":{"include":["~DEFAULT_BRANCH"],"exclude":[]}},
    "rules":[{"type":"required_linear_history"}]}
   EOF
   ```

3. In `renovate.json`, every `automergeStrategy` is `squash`; in routine prompts and runbooks,
   every `gh pr merge` carries `--squash`.
4. In the project's `CLAUDE.md`, the push rule says `main` has no merge commit and a refused push
   is rebased, never forced.

**Check.** `gh api repos/<owner>/<repo> -q .allow_merge_commit` answers `false`;
`gh api repos/<owner>/<repo>/rulesets -q '.[].name'` lists « main: linear history »;
`git grep -n "pr merge" | grep -v -- --squash` answers nothing.
