---
id: row-schemas-kept
risk: review
stacks: [backend]
rule: rules/09-backend.md#types
---

Profile the longest list of the app (`bun --cpu-prof-md` on a script that runs its query over a hundred documents).
Nothing to do when no Zod `init` comes from a constructor of `primitives.ts`.

For each constructor the profile names, called once per row or per document, the schema moves to a constant of the
module just above it, and the constructor only parses. **The others do not move**: a project that kept them all
added 18 ms to each cold start.

Verify: the same list measured before and after, alternating the two, and the loading time of the primitives, both
written in the pull request. A list that gains nothing keeps its code. A unit test holds each one moved
(`domain` skill, « Types and primitives »).
