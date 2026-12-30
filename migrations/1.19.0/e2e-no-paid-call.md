---
id: e2e-no-paid-call
risk: review
stacks: [backend]
rule: rules/09-backend.md#end-to-end-tests-pay-nothing
---

Applies to a project whose test accounts (`TEST_USER_EMAILS`, or the variable that holds them) use a real
server that pays for a model or another service. First list, in the pull request, every place a paid call
leaves from, and every scheduled pass over the subscribers.

1. **The passes.** The entitlement of a test account takes `source: 'test'`: `planOf()` still answers
   `premium`, and the list of subscribers a pass reads leaves it out, the permanent account included. One
   stored under another source is reclassified at its next check, without a migration of the data.
2. **The refusal, at one point**: the client of the paid service or the counter every paid step crosses. It
   refuses a call made for a test account and serves the fixed content of the journeys that wait for one.
   Guards placed function by function then go.
3. **Nothing remembered.** What was refused is never stored as "not found" in a shared document.
4. **Tests**: the ones the rule lists. The one on the paid client fails when any operation reaches it with a
   test account; check it by taking the refusal out.

**A real reader is never refused**: a test proves it, and a reader whose address cannot be read is a real one.
A person who tests the app for real and is in `TEST_USER_EMAILS` leaves it first: ask the person.

Verify on the next whole night of tests: every journey is green, and the usage lines count no paid call from a
test account.
