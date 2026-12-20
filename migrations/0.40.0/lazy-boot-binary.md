---
id: lazy-boot-binary
risk: review
stacks: [backend]
rule: rules/11-ops.md#scale-to-zero
check: "grep -q -- '--compile' Dockerfile && grep -q 'ensureFirebase' server/system/firebase.ts && test -f server/system/sentry/runtime.ts && test -f server/system/graphql-server.ts && ! test -f server/plugins/02-graphql.ts && ! grep -q \"from '@sentry/bun'\" server/plugins/00-sentry.ts server/system/logger.ts"
---

**What changes.** The server binds its port before importing any external package, and the
image is one executable compiled with bytecode instead of `bun index.mjs` over `node_modules`.
Firebase, Sentry, the App Store library, the GraphQL schema and Apollo load on the first request
that needs them. On the reference project the `server ready` uptime on Cloud Run went from 2.6 to 4.9 s down
to 0.9 s, and locally from 260 ms to 11 ms.

It is `review` because a path that reaches `db()` without going through the auth middleware
now throws `Firestore not initialized`, and because the deployed artefact changes shape.

**Steps.**

1. `Dockerfile`: take the template's (a `compile` stage running `bun build index.mjs --compile
   --bytecode --minify --sourcemap=external --outfile /app/server`, then
   `gcr.io/distroless/cc-debian12:nonroot` with `CMD ["/app/server"]`). `deploy.yml` and
   `.dockerignore` stay as they are.
2. `server/system/firebase.ts`: take the template's `ensureFirebase()` and the `db()` that
   throws before it, keeping the project's own settings (`preferRest`, an emulator guard, the
   write meter). Every other `firebase-admin` value import outside a repository becomes a
   `import type` plus an `await import(…)` where it is used, after
   `await firebase.ensureFirebase?.()` (`identity.ts`, a module borrowing the app's credential
   with `getApp()`, a `FieldValue` used by a module the plugins reach). An architecture test
   restricting who imports `~/system/firebase` lists the modules that now do.
3. `server/middleware/auth.ts`: take the template's: `await firebase.ensureFirebase?.()` on the
   admin path, the dev bypass and every unauthenticated path that reaches Firestore (an Apple
   notifications route, for one); on the token path `warmApollo()` for `/graphql`, then
   `firebase.ensureFirebase?.()` and `import('firebase-admin/auth')` together.
4. Sentry: add `server/system/sentry/runtime.ts` from the template (a project with
   `#domain-instrumentation` adds `ensureDomainsInstrumented()`, awaited on
   the admin path and in `createApolloServer`). `server/plugins/00-sentry.ts` and
   `server/system/logger.ts`: the template's, which never import `@sentry/bun` statically; the
   logger reports through `registerErrorReporter`, wired by `ensureSentry()`.
5. GraphQL: `server/plugins/02-graphql.ts` becomes `server/system/graphql-server.ts` exporting
   `createApolloServer()` (the project's own Apollo plugins kept, the schema imported inside
   it, `Sentry` from `ensureSentry()`); `server/utils/apollo.ts` exports `getApollo()` and
   `warmApollo()`; `server/routes/graphql.ts` awaits `getApollo()`.
6. `server/system/boot-marks.ts`: the template's (`resetBootClock`, `recordBootStep`). Add
   `server/plugins/03-boot-time.ts` if the project lacks it.
7. Any other external value import a plugin or a middleware reaches (`@apple/app-store-server-library`
   for `Environment` in the config primitives, `google-auth-library` in the admin check): a type
   import, the values restated as literals or imported where used.

**Verify.** `bun run build`, then `grep -oE "^import [^;]*from '[^']+'" .output/server/index.mjs`
lists `node:` modules only. Compile as the Dockerfile does and run the executable with
`NODE_ENV=production PORT=8098`: `server ready` under 50 ms on a Mac, `/app-config` answers,
`/graphql` with a fake bearer token answers 401 and the `boot steps` line follows. After the
deploy, `[boot] server ready` in the Cloud Run logs, against the revisions before.
