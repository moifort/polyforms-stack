---
id: orchestrator-prepares-tickets
risk: review
stacks: [any]
rule: rules/18-design.md#comments-on-the-board
---

**What changes.** Rule 8 of the board comments: the orchestrating session no longer relays a
request as it came. It reads the request, its capture and the code or artboard concerned
(read-only), asks the person any question whose answer changes the work, and hands the child a
prepared brief.

**How to fix.** Only a project that keeps a board with reserve sessions is concerned.

1. In the project's workflow rule on the orchestrator (`CLAUDE.md`), add that the parent
   prepares every ticket before handing it out.
2. In `docs/board.md`, list the brief's sections: Request (the person's words), Need, Seen /
   expected, Where (files, functions, artboard), Lead (a hypothesis to verify), Rules (what
   applies, what must not change), Done.
3. In `docs/reserve-brief.md`, add that the brief is a head start to verify, not a truth, and
   that a brief missing what the child needs goes back to the parent.

**Check.** `grep -c "prepares every ticket" CLAUDE.md docs/board.md` answers 1 or more per file,
and `grep -c "prepared" docs/reserve-brief.md` answers 1 or more.
