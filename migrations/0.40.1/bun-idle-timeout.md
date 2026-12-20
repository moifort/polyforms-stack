---
id: bun-idle-timeout
risk: safe
stacks: [backend]
rule: rules/11-ops.md#scale-to-zero
check: grep -q NITRO_BUN_IDLE_TIMEOUT= Dockerfile
---

**What changes.** `Bun.serve()` closes a request that sends nothing for 10 s, and Nitro's `bun`
entry reads its `idleTimeout` from `NITRO_BUN_IDLE_TIMEOUT`, which the image did not set. Since
the server runs on Bun, a scheduled route silent for longer (an external lookup, a model call)
is cut with a 503 while Cloud Run would still wait. On the reference project a daily watch
failed twice this way.

**How to fix.** In `Dockerfile`, add `NITRO_BUN_IDLE_TIMEOUT=<seconds>` to the final stage's
`ENV`, where `<seconds>` is the `timeout` of the Cloud Run service in `infra/function.tf`
(the template's 60), at most 255. Change nothing else.

**Check.** The `check` command passes. After the next deploy the Cloud Run logs no longer show
`Bun.serve() timed out a request after 10 seconds`, and a scheduled route that runs past 10 s
answers 200.
