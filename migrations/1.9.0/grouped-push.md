---
id: grouped-push
risk: review
stacks: [any]
rule: rules/04-push.md#one-push-for-everything-that-waits
check: test -x scripts/push.sh
---

A "push" takes everything that waits on `main`, whichever session it is said to, and no session asks for one.

1. Copy `node_modules/@moifort/stack/templates/base/scripts/push.sh` to `scripts/push.sh`, executable. It
   runs `scripts/pre-push.sh` when the project has it, `bun run preflight` otherwise. `build/` is
   ignored by git: the lock and the log live there.
2. A project with an app and without `scripts/pre-push.sh` copies it from
   `node_modules/@moifort/stack/templates/ios/scripts/`. It skips the component check and the app's tests
   when the project has no script for them. A project that already has the script takes its two
   `grep … <<<"$changed"` lines: the piped form could skip the app checks on a very large batch.
3. Read what the project says for itself:
   `grep -rniE "push|install-device" CLAUDE.md docs --include='*.md'`. Remove what gives the push to one
   session (a parent, an orchestrator), what asks before the install that follows a push, and what
   tells a session to leave the commits of the others behind. Name `scripts/push.sh` in the commands.

It is `review` because a project may have its own reason to hold a push.

Verify: `scripts/push.sh` on a `main` that has nothing to push answers « nothing waits » and changes nothing.
