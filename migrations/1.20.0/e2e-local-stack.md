---
id: e2e-local-stack
risk: review
stacks: [ios, android, e2e]
rule: rules/09-backend.md#end-to-end-tests-run-on-a-local-stack
---

Applies to a project whose journeys or monkey play against production. One that already plays them on
emulators does steps 5 to 7. Nothing here changes what readers have.

1. **The stack.** Copy `scripts/e2e.sh`, `scripts/e2e-keep-alive.cjs`, `scripts/e2e-check.ts`, `scripts/e2e-seed.ts` and its test
   from `node_modules/@moifort/stack/templates/e2e/`, with the app's slug, and add `"e2e": "scripts/e2e.sh"` to
   `package.json`. Blank the key of each paid service in `e2e.sh`, and give the scan its fixed answer.
   In `server/system/firebase.ts`, set `preferRest` only when `FIRESTORE_EMULATOR_HOST` is absent: over REST the
   client asks for real credentials, and every query fails on the emulator.
2. **The seed.** List every text a flow expects and does not make itself: the second reader, its library, the
   shared entries; and the pages a flow opens whose content a paid call generates. Write them under those
   names, in the collections the screens read, dates counted from today, and `# seed: <text>` in the flow's
   header.
3. **The e2e build** chooses its server at start from a mark in the app's data. Android: an `Application` of the
   `e2e` build type, `FirebaseInitProvider` removed from its manifest, clear text to `127.0.0.1` alone, a
   sign-in link inert outside the local target. iOS: the server's address and the Auth emulator read from
   the app's defaults, in the e2e build only.
4. **The runner** plays the journeys, the monkey and the deletion inside `scripts/e2e.sh`, then the short production
   journey under `timeout 180`. A signal ends the local part at once: try it. Keep the lines of the report that
   other scripts read.
   On a personal phone the monkey is off by default, with no random key and the shade closed when it plays.
5. **The short production journey**: creation, home, deletion. A secret or an account only the person can give is
   asked for in the pull request; without it the journey is skipped, and the report says production was not
   checked.
6. **The Mac's entry script** runs the night clone's runner. That script itself applies once the person's checkout
   on the Mac is updated: say so.
7. **The instructions.** The guides, the project's own procedure and the scheduled task's text, wherever it lives,
   still say "production", a shared permanent account, the old time limits. Update them with the same change,
   and raise a limit from a measured run, everywhere it is written.

Verify with a whole green run of each platform, before calling it done: the stack answering proves neither
the seed nor the journeys. Then compare a day of database reads with the one before.
