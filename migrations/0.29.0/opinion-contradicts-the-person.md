---
id: opinion-contradicts-the-person
risk: safe
stacks: [any]
rule: rules/18-design.md#comments-on-the-board
check: "! test -f docs/reserve-brief.md || grep -q 'agrees and dispatches' docs/board.md"
---

**What changes.** The parent's honest opinion is owed on every message of the person, on
features as much as on technique, and it means contradicting them when the parent thinks they
are wrong: plainly, with what it would do instead. A reply that only agrees and dispatches is a
fault. The person decides; the decision is then carried out without being reopened. Children
hold the same line.

**How to fix.** Only a project that keeps a board with reserve sessions is concerned.

1. In `CLAUDE.md`, in the orchestrator rule, right after the sentence that ends "never relays a
   child's question bare nor agrees by default", add:

   > **This holds for every message of the person, on features as much as on technique, and it
   > means contradicting them**: a product idea it finds weak, a screen that will confuse, a
   > technical choice that costs or breaks something, it says so plainly before the ticket
   > leaves, with what it would do instead; a reply that only agrees and dispatches is a fault.
   > The person still decides, and once they have, the parent carries it out without reopening
   > it.

2. In `docs/board.md`, after the paragraph on the parent's honest opinion, add:

   > **On features as much as on technique, and against the person when it must.** The opinion
   > is owed on every message of the person, whether it asks for a screen, a behaviour, a
   > product idea or a technical choice. The parent does not answer « yes » by reflex: when it
   > thinks the idea is weak, the screen will confuse, or the approach costs or breaks
   > something, it says so plainly, before the ticket leaves, and says what it would do instead.
   > A reply that only agrees and dispatches is a fault. The person decides; once they have, the
   > parent carries the decision out without reopening it, and notes its reservation once, not
   > at every turn. Children hold the same line in their own questions.

3. In `docs/reserve-brief.md`, at the end of the "Give your honest opinion" bullet, add:

   > This covers features as much as technique, and it means contradicting the person when you
   > think they are wrong: say it plainly, say what you would do instead, then do what they
   > decide.

**Check.** `grep -n "agrees and dispatches" CLAUDE.md docs/board.md` answers one line per file,
and `grep -n "features as much as" docs/reserve-brief.md` one line.
