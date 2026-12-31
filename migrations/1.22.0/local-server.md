---
id: local-server
risk: review
stacks: [e2e]
rule: rules/09-backend.md#local-development
check: "test -f scripts/local.ts && grep -q '\"local\"' package.json && bun test --isolate scripts/local"
---

For the projects with a backend. One that already has a local server keeps its own: it only compares it with this
one, and takes what it lacks. Nothing here changes what readers have.

1. **The files.** From `node_modules/@moifort/stack/templates/`, with the app's slug, name and bundle id in place of the
   placeholders: `e2e/scripts/local.ts`, `e2e/scripts/local/`, `e2e/docs/local-server.md`; with an iOS app,
   `ios/scripts/local-app.sh`; with the `ai` stack, `ai/server/system/ai-origin.ts` and its test. In `package.json`:
   `"local": "bun --no-env-file scripts/local.ts"` and `"local:ask": "bun --no-env-file scripts/local/ask.ts"`: without
   the flag, Bun reads the `.env` and its real keys before the script does. A script copied from the package loses its
   executable bit: `chmod +x scripts/local-app.sh`. It needs the seed of `e2e-local-stack` (1.20.0): apply it first.
2. **The accounts**, in `scripts/local/project.ts`: those the seed creates, under their own ids and addresses, and one
   for each state the screens differ for (no subscription, a full account). The settings the server requires at
   start go in `settingsWith`, made up, with a made-up key for each paid service. `grep -n -A30 runtimeConfig
   nitro.config.ts` lists them.
3. **The paid services.** The client of each model takes its address from `aiOriginOf('https://…')`, then every stub of
   a paid call in `server/domain/` is deleted, with its setting in `nitro.config.ts`, `.env.example`, `scripts/e2e.sh` and
   the guides. The refusal of a test account ("End-to-end tests pay nothing") lets it through when `isAiSimulated()`:
   nothing is billed there, and the journeys need the answer. `scripts/e2e.sh` now starts the simulated models and
   gives the server their address: take those lines from the template, with a made-up key where it had a blank one. A
   `.env` that still names the stub **and holds a real key** would now pay for its calls:
   each one, on each machine, gets `NITRO_AI_SIMULATOR_URL` instead. Fields the next step refuses go in `KNOWN` of
   `scripts/local/ai-answers.ts`.
4. **The app.** `scripts/local-app.sh` expects the build in `build/derived`: a project that builds elsewhere changes
   `APP` and the build line. A `#if DEBUG` sign-in by `-uiTestAccount` is needed, as in `UITestEnvironment.swift`.
5. **The fixture screens** of the pages this server shows are deleted, with their captures' lists. Those of the store,
   of the site and of the states it cannot give stay.

Verify: `bun run local 'bun scripts/e2e-check.ts <the full account>'` says every query answers, and
`grep -rni stub server nitro.config.ts scripts .env.example` names no paid call any more. With an iOS app,
`scripts/local-app.sh` opens it signed in, on a Mac; elsewhere the pull request says it was not tried.
