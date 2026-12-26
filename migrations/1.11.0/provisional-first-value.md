---
id: provisional-first-value
risk: review
stacks: [backend]
rule: rules/09-backend.md#scheduled-routes
---

1. **Filters on a gap.** In each series fed by a model or a third-party page (prices, ratings, counts),
   find the filter that refuses a reading too far from the last one:
   `grep -rnE "ratio|factor|outlier|tooFar|threshold" server --include=*.ts`. The first reading of a series
   stays provisional until a second agrees with it. Test: an absurd first value, then two right ones,
   and the series ends on the right one.
2. **Unreadable answers.** In each pass that stops when a provider is down, an answer that came and
   could not be read is not an outage: the call is counted, the item goes behind the others, the pass
   goes on. Test: a whole wave of unreadable answers, what follows is treated, the calls are counted.

A series already stuck on a wrong first value needs a migration of its own, or two new readings once
the filter accepts them. Does not apply to a project with no such series and no such pass.
