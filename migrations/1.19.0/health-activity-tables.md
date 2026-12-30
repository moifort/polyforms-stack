---
id: health-activity-tables
risk: review
stacks: [backend]
rule: routines/daily-health.md#5-report-short
---

Applies to a project with a health guide of its own (`docs/daily-health.md`), which the routine follows rather
than the shared text. Its report section asks for the two activity tables of
`stack/routines/daily-health.md`, step 5: the accounts, then the use per day over 8 days.

- The source of the active accounts is the project's: the `userId` of the `operation served` lines where it
  logs them, the sign-ins of Firebase Auth elsewhere. Name it in the guide.
- A figure without a source says "not measured". Nothing new is logged for the tables here.
- Totals only, and the test accounts left out or said to be in.

A project without a guide of its own has nothing to change. Verify at the next report: both tables, 8 rows in
the second, no identifier.
