# The local server

`bun run local` starts the whole project on the machine: the server of the checkout, compiled, its own Auth and
Firestore emulators, several accounts and simulated models. Nothing reaches production and nothing is billed.
It needs `bun` and a JDK 25 or later, no `.env` and no key. The first start on a machine prepares the
emulators, for about a minute; the first of the day writes its data; the next ones take some ten seconds.

```sh
bun run local                      # until Ctrl-C, two hours at most (--hours 8 for longer)
bun run local '<command>'          # the command against it, then stops with the command's exit code
bun run local --rebuild            # this checkout's code in the running server, its data kept
bun run local:ask b '{ me { userId } }'                   # one GraphQL request as an account
bun run local 'bun scripts/e2e-check.ts e2e-b@{{APP_SLUG}}.test'   # every query of the apps
```

Each start takes a free space of its own, ports and data: several sessions, of several projects, work side by
side. Everything is thrown away at the end. A browser on the address it prints opens the schema explorer as the
first account, without signing in.

## What is the project's own

`scripts/local/project.ts` holds the accounts, the scripts that write their data and the server's settings.
`scripts/local/ai-answers.ts` holds, in `KNOWN`, the fields a simulated answer must give a sensible value. The rest of
`scripts/local/` comes from the stack.

An account per state the screens differ for: a new one, a small one, a full one, one without a subscription. A
full one is best made of a real person's data, **anonymised**, with their agreement, in a file kept outside the
repository (`REAL_COPY`), never committed.

## The simulated models

`scripts/local/ai.ts` answers for Gemini and Claude at their address, through the server's own requests, retries
and parsing. The client of each model asks `aiOriginOf('https://…')` of `server/system/ai-origin.ts` where to
call. It proves the code and the screens, never the quality of a real answer. How it behaves changes while the
server runs:

```sh
curl -X POST http://127.0.0.1:<ai port>/mode/slow     # normal, slow, down, garbled, refused
```

The simulator and the sign-in of a browser exist only in a development build: a production build has neither.

## What a change is tried on

1. **A change to the server**: the last command above, before the commit.
2. **A change to a screen**: `scripts/local-app.sh`, in a project with an iOS app, opens the app on the simulator,
   signed in on this server. That is what is checked and captured.

The emulators check nothing: these ports are never opened to the internet.
