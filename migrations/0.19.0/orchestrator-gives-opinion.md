---
id: orchestrator-gives-opinion
risk: safe
stacks: [any]
rule: rules/18-design.md#comments-on-the-board
check: "! test -f docs/reserve-brief.md || grep -q 'honest opinion' docs/reserve-brief.md"
---

**What changes.** The orchestrating session gives its honest opinion on every ticket and on
every child report or question: objections, alternatives, one recommendation. A child's question
is never relayed bare. Children put their own recommendation and objections in their questions.

**How to fix.** Only a project that keeps a board with reserve sessions is concerned.

1. In the project's workflow rule on the orchestrator (`CLAUDE.md`), add that the parent gives
   its honest opinion on every session: it objects, proposes and recommends, never agrees by
   default nor relays a child's question without its view.
2. In `docs/board.md`, next to "prepares every ticket", the same paragraph.
3. In `docs/reserve-brief.md`, add that every question to the person carries the child's
   recommendation and any objection to the brief.

**Check.** `grep -c "honest opinion" CLAUDE.md docs/board.md docs/reserve-brief.md` answers 1 or
more per file.
