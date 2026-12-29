---
id: store-notification-outcome
risk: review
stacks: [backend]
rule: rules/09-backend.md#observability
---

Applies to a project that receives the server notifications of the App Store or of Play. The use case that
applies one writes one line at `info` for each: its type, its subtype and the outcome (applied, unknown account,
no subscription). Never the account, the token nor the transaction. The answer, the entitlement and the
processing do not change, and an invalid signature keeps the line it has.

Verify with an integration test: a notification applied, one for an unknown account and one without a
subscription give one line each, and nothing in them names the account.
