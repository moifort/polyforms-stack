---
id: stamps-and-budgets
risk: review
stacks: [backend]
rule: rules/09-backend.md#read-models
---

Applies to a project with a read model, a shared space or a periodic pass over shared documents. Each
point is a search, then a test:

1. **Mutations left out of the stamp**: a unit test reads the fields of `Mutation` in
   `shared/schema.graphql` and fails on one that is neither in the exclusion list nor in the list of
   those that stamp. A made-up mutation makes it fail.
2. **Shared spaces**: removing a member stamps the member's own scope; deleting an account stamps the
   space while someone remains, and leaves no stamp after the last one.
3. **Periodic passes**: `grep -rnE "where\([^)]*(checkedAt|refreshedAt)[^)]*'<" server --include=*.ts`. On a
   collection whose old documents stay, the pass keeps the last check of each followed key in its own
   state document.
4. **End-to-end requests** still stamp, and queue no task that only prepares a screen ahead, nor
   send analytics.
5. **Read budgets** of the detail, the list and the home screens run on the app's own fragments, over
   thirty documents or more.
6. **Passes that pay** log what they obtained beside what they asked.
