---
id: data-audit-accounts
risk: review
stacks: [backend]
rule: routines/daily-health.md#2c-data-quality
---

Applies to a project with a `scripts/data-audit.ts`.

1. **Test accounts.** Leave the records of the `TEST_USER_EMAILS` accounts out of every check and write
   how many were left out. The report holds ids, never an address. Write in the project's
   `docs/daily-health.md` how the observer account finds those ids. Exclude nothing else: a wider list
   would hide a reader.
2. **Age.** `last48h` reads the document's own `createTime`, not `addedAt` or another field an import
   fills.
3. **Test**, on made-up documents: a test account and a reader each hold a record without a genre, and
   only the reader's is counted; a record created today with an `addedAt` years old is in `last48h`.

The first run after the change is not compared with the day before: the stock drops by the test
accounts' records. It is `review` because the script is the project's own.
