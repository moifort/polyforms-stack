---
id: partial-answers-expire
risk: review
stacks: [ai]
rule: rules/13-ai.md#keeping-a-paid-answer
---

List the caches that hold an answer of a paid API, then those that hold a copy of it inside a larger
result. For each that can keep an incomplete answer: it has an expiry, at least a day, equal in every
copy, and only the missing part is asked again. Raising the number of paid calls is the risk: keep one
retry a day per entry and the account's quota.

Tests per cache: incomplete and recent, no call; incomplete and expired, one call for the missing part
alone; that call failed, none the same day. Does not apply when no answer is kept.
