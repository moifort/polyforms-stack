---
id: logger-reaches-sentry
risk: review
stacks: [backend]
rule: rules/09-backend.md#observability
check: "grep -q 'typed: _typed' server/system/logger.ts && grep -q 'registerErrorReporter(' server/system/sentry/runtime.ts && grep -q 'flushReports()' server/plugins/00-sentry.ts"
---

**What changes.** A `warn` or an `error` the code catches reaches Sentry, and what a person typed
does not. A project whose `createLogger` is a bare `consola.withTag(tag)` reports none of them: an
empty Sentry there proves nothing.

**How to fix.**

1. Copy `server/system/logger.ts` and `server/system/logger.unit.test.ts` from
   `node_modules/@moifort/stack/templates/backend/`. A logger the project extended keeps its
   additions: take only the `typed` key of `LogContext` and its removal in `reportToSentry`.
2. `server/system/sentry/runtime.ts` calls `registerErrorReporter` right after `Sentry.init`, and
   the handler of `server/plugins/00-sentry.ts` awaits `flushReports()` in a `finally`, as the
   templates do.
3. Read every call: `grep -rnE "\.(warn|error)\(" server --include=*.ts`.
   - `logger.error('…', error)` becomes `logger.error('…', { error })`, and the message is constant.
   - An expected failure (a third party down or too slow, an answer about to be retried, a forged
     call to a public route) becomes `info`. A 429 or a 4xx from a paid API stays reported.
   - A failure logged and then thrown to a caller that logs it is reported twice: keep one.
   - A name, a note, any text a person typed moves under `typed`.

Verify: the check passes, the three test families are green, and the built bundle, started with
`NITRO_SENTRY_DSN` pointing at a local HTTP server, sends one event for one `warn` and none for
an `info`.
