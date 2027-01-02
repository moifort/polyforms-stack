# Changelog

One section per version, newest first, in English. Each section says, for a project that
upgrades to it:

- **New**: what the stack now offers (a rule, a skill, a template, a routine, a command);
- **Changed**: what works differently, and what a project must change because of it;
- **Fixed**: what was wrong and now works;
- **Upgrade**: the migrations, each with its risk, or "nothing to do".

The upgrade routine reads the **Upgrade** part first, and the release tag carries the whole
section as its message.

## 1.34.0 (2027.01.02)

A release now checks every language before its tag: the texts are translated, and the screens hold with them.

### New
- `rules/05-release.md`, « Every language before the tag », `rules/08-copy.md` and the `appstore` skill: before the
  notes, every text is checked in each served language, the server's, Android's and the stores' included, then the
  screens changed since the previous release are opened in each one. A missing text or a broken screen holds the
  tag. CI already refused a string without its translation; nothing looked at whether it fitted.

### Upgrade
- Run `bunx stack sync`, then compare three lists, which must name the same languages: `SERVED_LANGUAGES` in
  `stack.config.json`, `SUPPORTED_LANGUAGES` in `server/domain/shared/language.ts` and `LANGUAGES` in
  `scripts/check-strings.ts` (the source language is not in this last one). Correct the one that lags, then sync again.
- A project with a script that opens the app in a given language names its command in its iOS guide. Verify:
  `bun run ios:strings` reports every string translated.

## 1.33.0 (2027.01.01)

The interface design skill now lists reference catalogues to study animations, transitions and real app
craft before drawing.

### New
- `skills/interface-design/SKILL.md` (Reference catalogues): curated sites ordered by priority: first real
  mobile apps and native motion (`60fps.design`, `mobbin.com`, Apple Design Awards, `refero.design`), then
  web craft (`rauno.me/craft`, `minimal.gallery`, `siteinspire.com`), and finally motion/component
  playgrounds (`motionsites.ai`, `horizonx.so`, `libraries.dev`, `bencho.dev`, `boardui.com`, `beui.dev`,
  `transitions.dev`, `uiarc.dev`, `kobra.systems`, `evilcharts.com`) for isolated transitions and effects.
  Framed as browse-only visual and animation inspiration: never download packages, templates, skills or
  MCP servers from them.
- `rules/20-interface.md`: points the reference step to the catalogues in `interface-design`.

### Upgrade
- Run `bunx stack sync`. Nothing else to do in a project.

## 1.32.0 (2027.01.01)

One platform can be released alone by choice, and a paid request sent twice at the same moment is paid once.

### New
- `templates/backend/server/system/shared-call.ts`, `rules/13-ai.md` and `rules/09-backend.md`: `sharedCalls` makes
  identical paid requests wait for the same answer. A photo sent twice within 0.2 s was read and counted twice.

### Changed
- `rules/05-release.md`, `rules/19-android.md` and the `appstore` skill: three tags. `v<version>` ships iOS and Android,
  `ios-v<version>` and `android-v<version>` one platform, whenever it is wanted and not only after a failed run. A
  release asked for without more is `v<version>`, still refused on Android until the app is on sale there.
- `routines/data-catch-up.md`: a source that gives a range fills nothing in a field that holds one value.

### Upgrade
- Run `bunx stack sync`, then update the scheduled task of `data-catch-up` from the rendered file.
- Upgrade check templates/ios/.github/workflows/release-ios.yml — none: only a comment of the template changed
- Upgrade check templates/android/.github/workflows/release-android.yml — none: only a comment of the template changed
- `paid-calls-shared` (**review**, AI): one file and its test, then the paid calls behind a cache. No answer changes.

## 1.31.0 (2027.01.01)

A late answer no longer leaves one account's screens to the next, a phone is alerted for one account only, and the
Release check of a pull request takes less than half the time.

### New
- `rules/09-backend.md`, « Scheduled routes », `rules/10-ios.md` and `rules/19-android.md`: a phone gets the alerts of
  the last account that signed in on it. A sign-out off the network left it to the one before.
- `rules/09-backend.md`, « External APIs »: a value found by a name or a title is kept only when a second sign says
  it is the same object.
- `rules/09-backend.md` and `rules/10-ios.md`: a step of an end-to-end test whose element is missing fails; an
  optional one says why.

### Changed
- `templates/ios/.github/workflows/build-ios.yml` and `rules/12-ci.md`: the Release compile of a pull request goes file
  by file and optimises nothing. On one project, from some five minutes to two. The archive and `bun run
  ios:release-check` keep the real build.
- `rules/09-backend.md`, « Types », and the `domain` skill: a constructor called for each row of a list keeps its Zod
  schema. The others do not, so that a cold start stays short.

### Fixed
- `templates/ios/…/Shared/SnapshotCache.swift`: an answer that came after the sign-out wrote the screen of the account
  that had left back on disk. A write now names the session its value was asked in (`write(_:askedIn:)`).

### Upgrade
- Run `bunx stack sync`.
- Upgrade check templates/ios/.github/workflows/build-ios.yml — release-check-singlefile
- `release-check-singlefile` (**review**, iOS): three settings and one cache key of the job `ios-release`. Its first
  run compiles cold.
- `snapshots-of-the-session` (**review**, iOS, Android): the projects that keep screens on disk. The compiler names
  every call to change. Nothing already on disk is touched.
- `phone-of-one-account` (**review**, backend, iOS, Android): the projects whose server sends notifications. One
  indexed query per registration where the tokens are a list.
- `optional-steps-explained` (**review**, iOS, e2e): a search, then each step that skips itself.
- `row-schemas-kept` (**review**, backend): a profile of the longest list, then the constructors it names.
- The second sign asks for no migration: no value already written is read again, and the next match by text follows it.

## 1.30.0 (2027.01.01)

Android builds on JDK 25, and Java 21 can leave every machine. 1.18.0 had held it to 21 because Renovate moved the
workflows alone; every place now moves together.

### Changed
- `rules/19-android.md` (Tooling), `templates/base/renovate.json` and `templates/android/…/release-android.yml`: JDK 25
  in the workflows, in Gradle and in the Renovate bound.
- `routines/e2e-nightly.md`, `rules/15-tooling.md` and `templates/e2e/`: Maestro, the emulators and the local server run
  on Java 25, the oldest the local server accepts.

### Upgrade
- Run `bunx stack sync`.
- `android-jdk-25` (**review**, Android): install Java 25 on the machines first. The next release is built on 25: a
  release build is part of the proof, and so is a whole end-to-end suite.
- Upgrade check templates/base/renovate.json — android-jdk-25
- Upgrade check templates/android/.github/workflows/release-android.yml — android-jdk-25
- Upgrade check templates/e2e/scripts/e2e.sh — android-jdk-25
- Upgrade check templates/e2e/scripts/local/emulators.ts — android-jdk-25

## 1.29.1 (2027.01.01)

Every routine report opens with the current date and explains its gains in plain, non-technical words.

### Changed
- `rules/16-routines.md`: require every routine report to start with the current date and include a
  plain-language explanation of what changed with concrete before/after figures in everyday units
  (seconds, percentage, euros) alongside any technical table.

### Upgrade
- Run `bunx stack sync`.

## 1.29.0 (2027.01.01)

Every interface, app, site or mockup, is drawn by the same design rules, and none looks generated.

### New
- `rules/20-interface.md` (iOS, Android, site): hierarchy and space, type, colour, motion, controls and states, and
  the signs of a generated page to avoid. The validated board and the platform's rules win over it.
- `interface-design` skill: its long form, with the values, the CSS, the SwiftUI and a review in eight questions.

### Upgrade
- Run `bunx stack sync`.
- `interface-review` (**review**, iOS and site): one pass over the existing screens and pages. What changes no look is
  fixed at once, the rest is listed for the person.

## 1.28.0 (2026.12.31)

An app that runs on the iPad is tested there every night, and owes the App Store its iPad panels.

### New
- `routines/e2e-nightly.md`, « The iOS side »: the tablet's own journey, last part of the nightly run: rotation, sidebar,
  the action a tablet puts elsewhere. On the fixtures, on an iPad simulator the Mac already has, once the phone's is off.
- `rules/07-appstore.md`, « Captures and panels »: the 13" iPad panels, without which the submission is refused.

### Upgrade
- Run `bunx stack sync`.
- `tablet-journey` (**review**, iOS): the iPad's journey and panels, for an app that runs on the iPad. Nothing to do in
  a project whose app is for the iPhone alone.

## 1.27.0 (2026.12.31)

Every agent and every routine is proactive: it acts on what it sees instead of waiting to be told, within the rights it
already has.

### New
- `rules/00-collaboration.md`, « Proactive »: aim at the result, look one step ahead, get past an obstacle, never pass a
  defect in silence, bring a recommendation. It names what stays the person's, and what an agent working for another
  one hands back instead of fixing.
- `rules/16-routines.md`, « A routine is proactive »: a routine treats a drift before the alert, starts with what its
  previous runs left, follows a fix to its effect, and hands over what belongs to another routine.

### Changed
- `rules/03-code-review.md`: « nothing more » now says where a defect met on the way goes: its own commit, or a line in
  the report.

### Upgrade
- Run `bunx stack sync`. Nothing else to do in a project: the routines read these rules through its `CLAUDE.md`.

## 1.26.0 (2026.12.31)

Screens drop the counts that add noise, and mockups draw tags as the app does. The
"Continue with Apple" button shows the working ring from the tap, while Apple's sheet rises.

### New
- `rules/18-design.md` (Counts): no total beside a section title, and a quantity shows from two.
- `rules/18-design.md` (Mockups): a tag, a badge or a label is drawn from its source component,
  never approximated.

### Fixed
- `templates/ios/…/Features/Auth/LoginScreen.swift`: nothing showed between the tap on the Apple
  button and Apple's sheet, which can take several seconds, and the button greyed out
  (`.disabled`) while Firebase answered. The button now sits in `WorkingLabel` on a black
  capsule with `.actionWorking(isSigningIn)`; `isSigningIn` turns on in the request closure (the
  tap) and the completion only clears it (`defer`), so a cancel or an error ends it. A closed
  sheet (`ASAuthorizationError.canceled`) no longer shows an error.
- `rules/10-ios.md` (buttons act at once, or the ring): a system button that takes no label goes
  inside `WorkingLabel`, and its working state starts on the tap.

### Upgrade
- Run `bunx stack sync`.
- `no-noisy-counts` (**review**, iOS): the totals beside a section title and the quantities of one, to remove.
- `apple-button-ring` (**safe**, iOS): the login screen's Apple button, wrapped in the shared working state.

## 1.25.0 (2026.12.31)

What one project teaches reaches the others, even when the proposal looked proper to that project.

### Changed
- `rules/00-collaboration.md`, « Where feedback goes »: an idea met in one project that can serve another makes a
  second proposal, generic, that names another place where the same mistake can be made. Four such ideas had been
  kept in one project or refused; one of them, a late answer writing an account's snapshot back after its sign-out,
  is in the iOS template itself.

### Upgrade
- Run `bunx stack sync`. Nothing else to do in a project.

## 1.24.0 (2026.12.31)

A pull request whose session has ended is no longer forgotten: the daily CI routine takes it over.

### Changed
- `rules/04-push.md`, « A pull request has one owner until main is green »: an owner that is gone is replaced after a
  day, and a pull request left for the person says so on the first line of its body, `Waits for the owner: …`. Three
  had stayed open for days: one green with nobody to merge it, one whose iOS checks GitHub had cancelled for lack of a
  machine, one left for a decision nobody had been told about. All three were behind `main` by then.
- `routines/ci-autofix.md`: a session's pull request counts as a routine's, a conflict is repaired, and what is the
  person's to decide is brought to green, then reported instead of merged. In a supervised project, one such pull
  request starts the pass even when `main` is green.

### Upgrade
- Run `bunx stack sync`. Nothing else to do in a project: the private supervisor already runs the new procedure.
- Routine routines/ci-autofix.md: 24 hours to 20 hours without a change before a pull request is taken over

## 1.23.0 (2026.12.31)

An app already on sale can be released every two weeks by a routine, notes included.

### New
- `rules/16-routines.md`: the store release routine, run by the private supervisor. Nothing to install in a project.

### Changed
- `rules/05-release.md` and `rules/06-changelog.md`: the approval of the notes holds for a release made with the
  person. The release routine they authorised writes and publishes its notes alone, once `main` is green.
- `rules/19-android.md`: that routine ships both platforms without the test on the person's phone: a complete port and
  green journeys replace it.
- `rules/07-appstore.md`: the release workflow uploads the panels itself and opens the version in the store.

### Upgrade
- Run `bunx stack sync`.
- Upgrade check templates/ios/.github/workflows/release-ios.yml — none: only a comment of the template changed
- `panels-from-release` (**review**, iOS): one step of `release-ios.yml` and the version the upload script opens. A
  project without an upload script has nothing to do.

## 1.22.0 (2026.12.31)

A session starts on the latest `main`, and a change is tried on the project's local server rather than on fixtures.

### New
- `rules/01-workflow.md`, « A session starts on the latest main »: `git fetch`, then the checkout brought up to date
  before the code is read, questions included. An answer was given from a checkout eighteen commits behind, about
  a tool that had shipped meanwhile.
- `templates/e2e/`: `bun run local` starts the checkout's server, compiled, its emulators, seeded accounts and simulated
  models, in some twenty seconds the first time of the day and a few after. No `.env`, no key, nothing billed.
  Several sessions and projects run side by side. `scripts/local/project.ts` holds what is the project's own,
  `docs/local-server.md` how it is used.
- `templates/ios/scripts/local-app.sh`: the app on the simulator, signed in on that server, in one command.
- `templates/ai/server/system/ai-origin.ts`: where a model is called, its own address or the simulator's.
- `rules/09-backend.md`, « Local development »: what a local server holds, and what it is for.

### Changed
- `rules/09-backend.md`: a paid service is simulated at its address, never stubbed in the domain. The request, the
  retries and the parsing are then the real ones.
- `rules/01-workflow.md`, `rules/10-ios.md` and `skills/ios-feature`: a screen is captured in the real app on the
  local server, where the project has one. Fixture screens are kept for the store, the site and the states that
  server cannot give.

### Upgrade
- Run `bunx stack sync`.
- `local-server` (**review**, e2e): the scripts, the project's accounts, the simulator in place of each stub, then the
  fixture screens it makes useless. A `.env` that names a stub beside a real key would pay for its calls once the
  stub is gone: it is changed first, on each machine.

## 1.21.0 (2026.12.31)

The compiled server answers before a pull request is merged, an upgrade of the stack no longer waits whole for
its `review` migrations, and a new version of GraphQL is asked about the operations of the builds on sale.

### New
- `templates/backend/.github/workflows/test-server.yml` and `scripts/check-server-answers.ts`: `bun run
  server:check` compiles the server with the Dockerfile's command, starts it and asks it for an answer, on the
  pull request and in Deploy before the image leaves. A new h3 once passed every test and answered 500 to
  everything in production.
- `bunx stack pending`: the migrations an upgrade merged without, in `stack.pending.json`. `stack check` names them
  at each run, `stack migrations` gives them first, and one with a check leaves the list only when it passes.
- `templates/backend/scripts/replay-operations.ts`: `bun run graphql:replay` gives the operations of `main` and of
  every release to two versions of `graphql` and Apollo Server, and fails on one the new version alone refuses.
- `rules/10-ios.md` and `rules/19-android.md`: a failed read that is kept or chooses a screen is unknown, never an
  absence.

### Changed
- `skills/stack-upgrade` and `routines/stack-upgrade.md`: two pull requests when some migrations are `review`. The
  first holds the sync and the `safe` ones and is merged once green. A migration that touches data, Terraform
  or a payment is always in the second.
- `templates/ios/scripts/check-strings.ts`: every served language is asked for (`LANGUAGES`), each faulty string is
  named with what it lacks, and those marked `shouldTranslate` false are exempted, counted and named.
- `rules/11-ops.md` and `routines/sentry-autofix.md`: the sessions of the last fourteen days say whether an app
  still reports, the traces what the server ran.
- `rules/11-ops.md` and `routines/dependency-upgrade.md`: « declared in production » and « present in the server »
  are two columns of the security report.
- `rules/19-android.md`: the `:graphql` Gradle module is kept only when a before and after saves more than 60 s on
  the whole build.
- `routines/e2e-nightly.md`: the duration of each step of each journey is kept fourteen nights, on the machine.
- `templates/ios/scripts/pre-push.sh`: thirty seconds a test on the machine that pushes. CI keeps Bun's five.
- `templates/backend/.github/workflows/test-*.yml`: each job stops after ten minutes.
- In this package, `bun run validate` refuses a new link from a rule or a routine to one some projects do not
  receive, and the GitHub release waits until npm serves the version.

### Fixed
- `templates/backend/server/system/logger.ts`: an error thrown without a stack, as the timeout of a `fetch`, is
  grouped in Sentry by its logger, its message and its kind. The slow answers of every service were one issue.
- `templates/base/renovate.json` and the `android-jdk-bound` migration of 1.18.0: JDK 21 is held in the workflows
  that run Gradle alone. The JDK of another workflow no longer received its fixes.
- `templates/backend/tsconfig.json`: `typeRoots` keeps a worktree under `build/` from reading the types of the main
  checkout.

### Upgrade
- Run `bunx stack sync`, then update the scheduled tasks of `dependency-upgrade`, `e2e-nightly`, `sentry-autofix`
  and `stack-upgrade` from the rendered files.
- This upgrade may already go in two pull requests: the CLI that keeps the list comes with it.
- Upgrade check templates/backend/.github/workflows/deploy.yml — compiled-server-answers
- Upgrade check templates/backend/.github/workflows/test-server.yml — compiled-server-answers
- Upgrade check templates/backend/.github/workflows/test-unit.yml — test-job-timeouts
- Upgrade check templates/backend/.github/workflows/test-int.yml — test-job-timeouts
- Upgrade check templates/backend/.github/workflows/test-feat.yml — test-job-timeouts
- `compiled-server-answers` (**review**, backend): the projects that compile their server with Bun. One workflow, one
  step of Deploy, whose merge applies Terraform once.
- `test-job-timeouts` (**safe**, backend): one line per test job.
- `graphql-replay` (**safe**, backend): one script, its test and its command.
- `type-roots-held` (**safe**, backend): one line of `tsconfig.json`.
- `sentry-stackless-errors` (**review**, backend): one function of the logger and its test. A lookup still slow opens
  an issue of its own, once.
- `pre-push-test-timeout` (**safe**, iOS): three lines of `scripts/pre-push.sh`.
- `strings-every-language` (**review**, iOS): one script, then the translations and the dead strings it finds.
- `failed-read-unknown` (**review**, iOS, Android): a search, then the places where a failure passes for an absence.
- `android-jdk-files` (**review**, Android): one line of the Renovate rule 1.18.0 added.
- `e2e-step-durations` (**review**, e2e): one copy in the project's runners.

## 1.20.0 (2026.12.30)

The end-to-end journeys and the monkey play on a local stack, and production gets one short journey. Played
on production, a nightly suite had come to read more than all the readers together.

### New
- `templates/e2e/`: a project with the `e2e` stack receives its local stack. `scripts/e2e.sh` starts the Firebase
  emulators and the server, seeds them and plays the command it is given; `scripts/e2e-seed.ts` holds what the
  journeys expect, its test checks that a journey and the seed name the same things, and `scripts/e2e-check.ts`
  asks the server every query of the apps before the first journey.
- `rules/09-backend.md` (End-to-end tests run on a local stack): the two parts, how one build chooses its server,
  how a screen is seeded, and what proves the move.
- `rules/00-collaboration.md` (« Rapport »): the word asks where the work stands and what is left to do, nothing else.
- `templates/android/.github/workflows/release-android.yml`: the release sends its R8 mapping to Sentry under an id
  the bundle carries, so an Android crash reads with the source's names instead of `a.b.c`.
- `templates/android/scripts/play-release.ts` and `play-listing.ts`: the bundle, its mapping, its notes and the store
  listing of `infra/play/` go to Google Play in one edit. It replaces the `r0adkll/upload-google-play` action, which
  cancelled a review under way each time it sent a build.

### Changed
- `routines/e2e-nightly.md`: the journeys, the monkey and the deletion are local; production sees one account
  created then deleted, in three minutes at most, with its own verdict. The iOS and Android suites share no data
  any more and do not wait for each other. The Mac plays the night clone's runner, never the working checkout's.
- The monkey is off by default on a personal phone: its random keys and gestures could start the owner's audio
  player and lose their place. When it plays, it sends no random key and the shade stays closed.
- `rules/01-workflow.md`: a suite moved to another stack is played whole before it is called done.
- `rules/05-release.md`, `rules/14-infra.md` and `rules/15-tooling.md` point to the local stack.
- `rules/11-ops.md`: an Android app has its own Sentry project, `<app>-android`. A nightly brief that lists its
  projects by hand names it too.
- `templates/android/.github/workflows/release-android.yml`, `rules/05-release.md`, `rules/12-ci.md` and
  `rules/19-android.md`: the tag `v<version>` releases Android to production, as it does iOS. It used to stop at the
  internal track, and the rest was done by hand in Play Console. A manual run no longer offers production.

### Fixed
- `templates/backend/server/system/firebase.ts`: the Firestore client no longer uses REST with the emulator, where it
  asked for real credentials and every query failed.

### Upgrade
- Run `bunx stack sync`, then update the scheduled task of `e2e-nightly` from the rendered file.
- Routine routines/e2e-nightly.md: 40 minutes at most for the Android run to a green night and half as long again,
  measured on the project (24 minutes green on the first one, the start of the stack included); the iOS run
  no longer waits up to 90 minutes for the phone, to no wait at all. Set the timeout wherever it is written.
- `e2e-local-stack` (**review**, iOS, Android): the runners, the e2e build, the seed and the instructions. Nothing
  changes for the readers.
- `android-crash-names` (**review**, Android): three small edits and one Sentry project.
- `android-release-through-ci` (**review**, Android): the listing in the repository, the workflow, and two rights for
  its account in Play Console, which only the person can grant. The account's key moves into the GitHub environment
  `google-play`, open to `main` and the release tags alone.
- Upgrade check templates/android/.github/workflows/release-android.yml — android-release-through-ci

## 1.19.0 (2026.12.30)

An end-to-end test pays for nothing any more, a reader refused leaves a line, and a failure swallowed in silence
no longer passes CI.

### New
- `rules/09-backend.md` (End-to-end tests pay nothing): one refusal where the paid call leaves, a fixed content for the
  journeys, test accounts kept out of the scheduled passes, nothing refused remembered as absent.
- `templates/backend/scripts/check-rules.ts`: `swallowed-failure` refuses a `.catch` with an empty body under
  `server/`, unless `// ignored: <why>` says why.
- `templates/backend/server/middleware/auth.ts`: one `info` line per reader refused, with its reason alone. A token
  that has expired, a forged one and Google's keys that could not be downloaded looked the same. The answer
  stays 401.
- `templates/android/scripts/check-android-components.ts`: an SF Symbol the code names and no table translates is
  refused, instead of an empty circle on the screen.
- `routines/dependency-upgrade.md` and `rules/11-ops.md`: `bun audit` completes the Dependabot alerts, which see only
  the direct dependencies, and a flaw in an indirect one is fixed by `bun update <package>` within its range.
- `routines/sentry-autofix.md`: a fix not on sale yet is followed until it is, with thresholds, and a night without
  errors is proven by the events that still arrive.

### Changed
- `templates/backend/.github/workflows/deploy.yml`: no more layer cache in the registry. It only sent the base layers
  back to the runner, billed at each deploy.
- `routines/e2e-nightly.md`: the permanent test account leaves the scheduled passes, no flow leads to a paid call, and
  a run never reads nor touches the owner's app on the same phone.
- `routines/daily-health.md`: two activity tables in every report, the accounts and the use per day.
- `routines/data-catch-up.md`: how many works a search takes depends on the tool, one for Claude, ten for Gemini.

### Fixed
- `templates/backend/server/utils/user-documents.ts`: a whole collection read while a batch was being filled was kept
  for the request, and gave the old value back after the commit.

### Upgrade
- Run `bunx stack sync`, then update the scheduled tasks of `daily-health`, `data-catch-up`, `dependency-upgrade`,
  `e2e-nightly` and `sentry-autofix` from the rendered files.
- Upgrade check templates/backend/.github/workflows/deploy.yml — registry-cache-removed
- `registry-cache-removed` (**review**, backend): two lines of Deploy. Its merge applies Terraform once.
- `swallowed-failures` (**review**, backend): one check, then each empty catch logged or explained.
- `reader-refusal-logged` (**review**, backend): the authentication middleware and its tests. No answer changes.
- `batch-whole-read` (**review**, backend): one function and its tests. A read budget may move.
- `android-symbols` (**review**, Android): one script, then the icons it finds missing.
- `e2e-no-paid-call` (**review**, backend): the projects whose test accounts use a real server. A real reader is never
  refused.
- `e2e-own-app` (**review**, Android): the projects whose test phone holds the owner's app too.
- `health-activity-tables` (**review**, backend): the projects with a health guide of their own.

## 1.18.0 (2026.12.29)

The iOS build cache stops growing, CI proves the exported schema is the one of the code, and Sentry no longer
gathers unrelated warnings into one issue.

### New
- `templates/backend/.github/workflows/test-unit.yml`: the `unit` job exports the GraphQL schema again and fails
  when `shared/schema.graphql` differs. A field removed without exporting passed every check, then left
  production at Deploy.
- `templates/base/renovate.json`: `java-jdk` is held to 21, the JDK of `rules/19-android.md`.
- `rules/19-android.md` (One API contract): a `:graphql` Gradle module once the generated code costs more than 60 s
  on a pull request that changes one `.kt` file.
- `rules/10-ios.md` (Previews and tests): in a UI test, the keyboard is given back to the field before a button
  is tapped, and a scenario green on its second try keeps its captures.
- `rules/09-backend.md`: a store's server notification leaves one `info` line with its outcome (Observability),
  and a test of a time budget moves the clock itself (Tests).

### Changed
- `templates/ios/.github/workflows/build-ios.yml`: the compilation caches have a key dated by the week and are
  written only when none was found. Rewritten by each run, they grew by some 200 MB each time.
- `routines/e2e-nightly.md`: a script that calls `adb shell` closes its standard input.

### Fixed
- `templates/backend/server/system/logger.ts`: a warning without an error is grouped in Sentry by its logger and
  its message. All of them carried the logger's own stack, and unrelated ones shared an issue.

### Upgrade
- Run `bunx stack sync`, then update the scheduled task of `e2e-nightly` from the rendered file.
- Upgrade check templates/ios/.github/workflows/build-ios.yml — weekly-compile-cache
- Upgrade check templates/backend/.github/workflows/test-unit.yml — schema-export-checked
- `weekly-compile-cache` (**review**, iOS): the keys and the save of two caches. The first pull request of each
  week compiles cold.
- `schema-export-checked` (**review**, backend): one CI step. When `main` is not identical to its export, the
  export is read and committed first.
- `sentry-message-grouping` (**review**, backend): one line of the logger and its tests, then the messages that hold a
  value. A problem still active opens a new issue, once.
- `android-jdk-bound` (**review**, Android): one Renovate rule, and the `java-version` of the Android workflows back
  to 21.
- `android-graphql-module` (**review**, Android): a measure first. Does not apply under 60 s.
- `store-notification-outcome` (**review**, backend): the projects that receive the notifications of a store.
- `uitest-keyboard` (**review**, iOS): the projects with a UI test target.
- `e2e-script-stdin` (**review**, Android): the end-to-end scripts that call `adb shell`.

## 1.17.0 (2026.12.29)

A sync cut short resumes, a hook that left the project is no longer called, and two backend helpers do what they
said.

### Changed
- `bunx stack check` also compares the hooks `.claude/settings.json` runs with those sync registers.

### Fixed
- `bunx stack sync` cut short (disk full, session killed) refused to run again: the files it had not reached
  passed for local changes. The inventory is now written last.
- A hook the project no longer receives, once its `ios` stack is gone for instance, stayed registered in
  `.claude/settings.json`, and its missing file failed after every command. `bunx stack sync` takes the
  registration out, one left by an earlier version too, and keeps the project's own hooks.
- `templates/backend/server/utils/firestore.ts`: `withoutAbsentFields` stored `FieldValue.serverTimestamp()` as `{}`,
  and an increment, a `Timestamp`, a `GeoPoint`, a reference or bytes as a map. They reach Firestore as they are.
- `templates/backend/server/utils/nightly-pass.ts`: a reader's failure that could not be recorded ended the night of
  every reader not yet reached. It is logged and stepped over.
- `nightly-pass.unit.test.ts` failed now and then on a busy machine, its budget measured on the real clock.

### Upgrade
- Run `bunx stack sync`: it settles the hooks by itself.
- `firestore-values-kept` (**review**, backend): one function and its tests. A project that already stored such a
  value holds a map in production, to report.
- `nightly-failure-stepped-over` (**safe**, backend): one function and its tests.

## 1.16.0 (2026.12.28)

The iOS build no longer shares its runner with a simulator that starts, and what a port, a catalogue or a list of
migrations forgot is named.

### New
- `templates/android/scripts/port-texts.ts`: the texts iOS shows and Android never names, with their Swift files,
  the wanted ones kept with a reason in `android/texts-not-ported.json`. `routines/android-catch-up.md` reads the
  list every night, even with no commit to port.
- `templates/backend/server/system/migration/migrations/index.unit.test.ts`: a migration number missing or taken
  twice is refused. The runner skips, without a word, a migration deployed after a higher number.
- `rules/19-android.md` (Permissions): a pure, tested function decides between asking again and opening the
  settings after a refusal.
- `rules/04-push.md`: a wait on checks that tells a `gh` that fails from a check not there yet, and an edit of a
  pull request's description that never sends an empty file.
- `bunx stack doctor` names a missing `ios:strings` command in an iOS project.

### Changed
- `templates/ios/.github/workflows/build-ios.yml`: the simulator is chosen first and booted once the app and its
  tests are compiled. Its first start beside the build more than doubled the job.
- `templates/android/.github/workflows/release-android.yml`: a release without its Sentry DSN is refused at its
  first step, as on iOS.
- `templates/ios/scripts/board-drawings.ts` compares the components of the features too.
- `templates/ios/scripts/check-strings.ts`: `LEFT_OUT` leaves out a screen only debug builds show, by its file and
  with a reason.
- `skills/stack-upgrade` and `routines/stack-upgrade.md`: a pull request left open reads the list of migrations
  again each time it is taken up.
- The shared Renovate inventory is pinned to the commit that no longer runs on Node 20.

### Fixed
- `templates/backend/server/test/fake-firestore.ts`: `update`, alone or in a batch, refuses an `undefined`, as `set`
  does and as Firestore does.
- `routines/ci-autofix.md` asked for `gh pr checks --json`, which gh 2.46 refuses. It reads `statusCheckRollup`.

### Upgrade
- Run `bunx stack sync`, then update the scheduled tasks of `android-catch-up`, `ci-autofix` and `stack-upgrade`
  from the rendered files.
- Upgrade check templates/ios/.github/workflows/build-ios.yml — simulator-after-build
- Upgrade check templates/android/.github/workflows/release-android.yml — android-release-dsn
- Upgrade check templates/base/.github/workflows/renovate.yml — renovate-lookup-node24
- `simulator-after-build` (**safe**, iOS): one line of the workflow. One that sets the simulator's language before
  the build is changed by hand.
- `android-release-dsn` (**review**, Android): no release leaves without the Sentry secret any more. Where it does
  not exist, creating it is the person's.
- `renovate-lookup-node24` (**safe**): the pinned commit of the inventory alone.
- `ios-strings-command` (**review**, iOS): the command, its script and the CI step, where one is missing. `stack
  doctor` fails until the command is there.
- `fake-update-undefined` (**review**, backend): a test that turns red shows an update production refuses: the
  write is fixed, not the test.
- `migration-numbers` (**safe**, backend): one test.
- `port-texts` (**safe**, Android) and `board-drawings-features` (**safe**, iOS): scripts that only report.
- `android-refused-permission` (**review**, Android): the screens that ask for a permission.

## 1.15.1 (2026.12.28)

The CLI no longer installs two packages with a published vulnerability.

### Fixed
- `zod` 4.1.12 to 4.6.7, the version of the backend template: a project no longer holds a second copy with
  GHSA-mrhx-c7xc-m3w5 (memory exhausted by an oversized collection, fixed in 4.6.6).
- `semver` 7.7.2 to 7.8.6: GHSA-rfgr-cjwv-66j6 (slow parsing of a crafted range). The CLI parses no
  range and reads only files of the project, so neither was reachable through it.

### Upgrade
- Nothing to do.

## 1.15.0 (2026.12.27)

An end-to-end run repairs what it finds red, however many replays it takes.

### Changed
- `routines/e2e-nightly.md`: no maximum number of whole replays. A run ends on a red only for a phone
  unplugged, a secret, an access, a new cost, a product or design choice or a spent quota, and names it.

### Upgrade
- Nothing to do.

## 1.14.0 (2026.12.27)

A reader sees their own change at once, a test refuses what Firestore refuses, and what a design board or
a checkout hides is listed.

### New
- `templates/backend/server/system/shared-rebuild.ts`: `sharedRebuilds`, one rebuild of a read model for the
  requests that find it stale together, joined only when it started after the last stamp.
- `templates/ios/scripts/board-index.ts`: the artboards without a place or a rank in `canvas.json`, and the
  frames that cover each other.
- `templates/ios/scripts/board-drawings.ts`: the colours, font sizes and variants the board draws otherwise
  than the shared components changed since the last pass.
- `rules/02-commits.md` (Several sessions on one project): a session that waits checks that the other one
  is alive, unfinished work becomes a proven patch, and no session hands back with files modified
  on `main`.
- `rules/09-backend.md`: one function per repository forgets a document's caches (Storage), a rebuild is
  shared only when it started after the last stamp (Read models), an alert's kind is never its FCM
  tag (Scheduled routes).
- `rules/19-android.md` (Receivers and alerts): a tag names an object, and the launch intent is an arrival
  only when `savedInstanceState` is null.
- `rules/12-ci.md`: the language of the unit tests is set on the simulator, and the Renovate inventory is
  run once on the branch that moves its pinned commit. The migration `renovate-lookup-log` of 1.8.0
  says so too.

### Changed
- `templates/backend/server/utils/user-documents.ts`: with a `cacheTag`, the `findOne` calls of one turn leave
  as one read, each key asked once per request, and every write forgets the document. `forget` is
  exported for a write made beside the helper.
- `templates/ios/scripts/orchestrator-sweep.sh`: the age of the oldest file left uncommitted, on `main` and in
  each slot, and who holds the slot.
- `routines/android-catch-up.md`: the pull request lists the end-to-end flows that name a text the port
  removes. `routines/e2e-nightly.md`: a tab is never touched by its text alone.

### Fixed
- `templates/backend/server/test/fake-firestore.ts`: a batch and a transaction store what a direct write
  stores. They accepted an `undefined` Firestore refuses, and a batch that failed halfway kept its
  first writes. A `Timestamp` reads back as a `Date` whatever wrote it.

### Upgrade
- Run `bunx stack sync`, then update the scheduled tasks of `android-catch-up` and `e2e-nightly` from the
  rendered files.
- `fake-batch-writes` (**review**, backend): the fake Firestore. A test that turns red shows a write
  production refuses: the write is fixed, not the test.
- `request-caches` (**review**, backend): `findOne` grouped, and one forget function per repository.
- `shared-rebuilds` (**review**, backend): a project that shares the rebuilds of a read model.
- `alert-arrivals` (**review**, backend and Android): the FCM tag and the launch intent.
- `sweep-ages` (**safe**, iOS) and `board-checks` (**safe**, iOS): scripts that only read.

## 1.13.0 (2026.12.27)

What the person asks of a routine is written into its documentation the same day.

### New
- `rules/16-routines.md` (The person's requests are written down): every request goes into the
  routine's own document on the machine and, when it holds for every project, into this package.
  A routine is independent of the others: a closed, late or failed run elsewhere never holds back
  its own pull request once every check is green.

### Changed
- `routines/android-catch-up.md` carries the person's standing requests: no wait on the iOS
  check, no port deferred for its size, a catch-up during the day when asked, the signed release
  APK for a person.

### Upgrade
- Nothing to do in the code. The scheduled task of the Android catch-up takes the new prompt at
  the next sync.

## 1.12.0 (2026.12.27)

A failure the server catches always reaches Sentry, without what a person typed.

### New
- `templates/backend/server/system/logger.ts`: the `typed` key of a log's context holds what a
  person typed. It stays in the project's logs and is dropped before Sentry.

### Changed
- `rules/09-backend.md` (Observability): typed text goes under `typed`, a failure is reported once,
  and a call anyone can forge is refused at `info`.
- `routines/sentry-autofix.md`: the routine no longer concludes from an empty Sentry when the
  project's logger does not reach it. It reads the logs instead.

### Upgrade
- `logger-reaches-sentry` (**review**): projects whose logger never reported to Sentry adopt the
  template's, with the level of each `warn` and `error` read again; the others take the `typed`
  key.
- Run `bunx stack sync`, then update the Sentry routine's scheduled task from the rendered file.

## 1.11.0 (2026.12.26)

Deploy proves more before it ships: the bundle loads its schema, and Terraform makes up for a push that
never reached production.

### New
- `templates/backend/scripts/check-bundle-schema.ts` (`bun run bundle:check`), run by Deploy after the
  build: loads the GraphQL schema out of the bundle and compares it with `shared/schema.graphql`. The tests
  run the sources, and no deploy step asked the server for a GraphQL answer.
- `rules/09-backend.md` (Scheduled routes): an unreadable answer is not an outage, and a first value nobody
  checked is not a reference.
- `rules/10-ios.md` (Snapshots) and `rules/19-android.md`: the first frame of a screen reads and decodes no
  picture from disk.
- `rules/12-ci.md` (Stack checks): a new check that reads text is played on all the existing code, with a
  correct neighbour it accepts, before it ships.
- The `e2e-nightly` routine is rendered in a project with the `e2e` stack and no Android app, and says what
  applies there.

### Changed
- `templates/backend/.github/workflows/deploy.yml`: Terraform is decided against the last successful Deploy,
  no longer against the push before. A push that was cancelled or failed left its index or its
  variable unapplied for good.
- `rules/00-collaboration.md` and `rules/16-routines.md`: a proposal goes to the supervisor's inbox and is
  decided in the daily list. No session asks for its approval any more. A project without a
  supervisor keeps the request in its report.
- `routines/daily-health.md`: the data audit leaves the test accounts out and dates a record by its real
  creation; a read that failed is "not verified", never zero.
- `bun run validate`, in this package: a search of a project's docs given by an upgrade ignores case.

### Fixed
- `templates/ios/scripts/check-ios-components.ts`: the argument label of `func open(for item: Item)` was read
  as a loop.
- The searches of the docs of 0.32.0, 1.5.0 and 1.9.0 missed a name written in mixed case. A project
  that ran the one of 1.5.0 runs it again: `grep -rniE "holy(gemini|astra|claude)" .`, outside
  `node_modules`, since scripts and READMEs name them too.

### Upgrade
- Run `bunx stack sync`, then update the scheduled tasks of `daily-health` and `e2e-nightly` from the rendered
  files. A project whose own docs ask for the approval of a proposal in the conversation drops it.
- Upgrade check templates/backend/.github/workflows/deploy.yml — terraform-since-last-deploy
- `terraform-since-last-deploy` and `bundle-schema` (**review**, backend): one commit for both, whose merge
  applies Terraform.
- `loop-check-labels` (**safe**, iOS): one line of the component check.
- `data-audit-accounts` (**review**, backend): a project with a `scripts/data-audit.ts`.
- `first-frame-pictures` (**review**, iOS and Android): the pictures read while a screen opens.
- `provisional-first-value` (**review**, backend): the filters on a gap, and the passes that stop on an outage.

## 1.10.0 (2026.12.26)

A secret a server no longer reads is retired in two deploys, so the server keeps starting in between.

### New
- `rules/11-ops.md` (Secrets): the first deploy takes the secret off the service and keeps it, the next
  one removes it from Terraform. In one deploy, Terraform destroys the secret before it updates the
  service, and an instance started in between does not boot.

### Upgrade
- Run `bunx stack sync`. Nothing to do in the code: the rule applies the next time a secret is removed.

## 1.9.1 (2026.12.26)

The daily health routine counts the users of a project that has no admin screen.

### Fixed
- `routines/daily-health.md` (User activity): it read the users in `admin-metrics/current` whatever the
  project. Once an admin screen is removed that document stays and no longer changes, and its old
  figures would have been given as today's. The document is now read only in a project that declares
  the `admin` stack, and a stale one is a finding. The others count their accounts and subscribers
  with Firestore aggregations.

### Upgrade
- Run `bunx stack sync`, then update the scheduled task of the daily health routine from the rendered
  file. No migration: a project with an admin screen reads its projection as before. A project that
  removes its screen takes `admin` out of `stacks` in the same change.

## 1.9.0 (2026.12.25)

One push for everything that waits on `main`, then one install once the deploy is green. Sessions that
finish together no longer ask for a push each.

### New
- `templates/base/scripts/push.sh`: checks `main` once, pushes the very commit that passed, and says
  what left. A lock lets one session push at a time, worktrees included: a second one waits, finds
  its commits gone and stops.

### Changed
- `rules/02-commits.md` (Push): a session ends once its work is merged, and says how many commits wait.
  It asks neither to push nor to install.
- `rules/04-push.md` (One push for everything that waits): a "push" said to any session takes all of
  `main`, the commits of the other sessions included.
- `rules/10-ios.md` (Physical device): the install closes a push, not a task. The session that pushed
  does it without asking, once Deploy is green, or right after a push that starts none. Until now an
  app-only change was installed before its push.
- `templates/ios/scripts/pre-push.sh`: skips the component check in a project that does not have it.

### Fixed
- `templates/ios/scripts/pre-push.sh`: on a very large batch of files, `printf | grep -q` under
  `pipefail` could answer no, and the app and schema checks were skipped without a word.

### Upgrade
- Run `bunx stack sync`. Then `grouped-push` (**review**, any): the script, and what the project's own
  docs say about who pushes and when the app is installed.

## 1.8.0 (2026.12.25)

What the projects learned in a week of audits, health checks and nightly runs: writes that survive
a concurrent change, calls that end, tests that really ran, and routines that prove what they claim.

### New
- `templates/backend/server/utils/user-documents.ts`: `revise` changes a document in a transaction, so
  a pass at night no longer puts back a setting changed meanwhile.
- `templates/backend/server/utils/fetch.ts`: `fetchPublic` downloads an address a model, a page or a
  person gave, from public hosts alone, redirects included, up to a size.
- `templates/backend/scripts/check-rules.ts`: `outbound-deadline` refuses an outgoing call that can wait
  for ever, `direct-fetch` a bare `fetch` in a domain.
- `templates/ios/scripts/check-ios-components.ts`: refuses a loop that waits without reading whether
  its task was cancelled.
- `templates/ios/scripts/check-tests-ran.sh`: a unit test step that ran no test fails.
- `templates/ios/scripts/board-texts.ts`: lists the texts of the design board the app no longer says.
- `templates/base/.github/workflows/workflow-lint.yml`: actionlint on every change of a workflow.
- `templates/backend/.github/workflows/image-actions.yml`: the Docker actions are played on a pull
  request before Deploy uses them.
- `rules/09-backend.md`: deadlines and retries, one total deadline for chained lookups, public
  downloads, concurrent writes, the order of store transactions, both scopes of a shared space, passes
  over shared documents, end-to-end requests that warm nothing, budgets on the app's own query,
  what a paid pass obtained.
- `rules/13-ai.md` (Keeping a paid answer): an incomplete result expires in every cache that holds it.
- `rules/10-ios.md` and `rules/19-android.md`: signing out leaves nothing of the account on the
  device, a gesture made during a slow call stays, receivers test their own actions, an alert carries
  its kind and text in `data`, an icon button has a name.
- `rules/18-design.md`: shared elements are drawn, example pictures show what is named, the app's
  pictures are part of the comparison, a commit names its artboards.
- `rules/04-push.md` and `rules/16-routines.md`: the tested head contains `main`, an edited pull request
  is read back, a routine checks its Bun, its worktree and its disk before it works.

### Changed
- `templates/ios/.github/workflows/build-ios.yml`: the Release compile waits for the Debug build, and a
  manual run can compile Release alone (`release_only`).
- `templates/backend/infra/ci-cache.tf`: the CI cache lives in one region.
- `routines/daily-health.md`: the Google Cloud project and the observer come from `GCP_PROJECT` and
  `OBSERVER_CONFIG` of `stack.config.json`, with the organisation's names by default. The p95 is given
  with and without the operations that call a model, and long log reads are paged.
- `routines/sentry-autofix.md`, `data-catch-up.md`, `android-catch-up.md`, `e2e-nightly.md`,
  `ci-autofix.md`, `dependency-upgrade.md` and `stack-upgrade.md`: which build a reader has, one edition
  and one work per search, the final files of a port compared, verdicts that do not mix, a red
  `workflow_call`, licence terms and dated inventories.
- `stack migrations` lists the manual steps of 1.3.0 and 1.5.0, which only the changelog named. The
  package's checks refuse a step with a risk and no migration, and a routine's new delay left unsaid.

### Fixed
- The check of `offline-tests` passed with its preload commented out.
- `isTimeout` missed a deadline wrapped by `$fetch`, so the retry written for it never ran.
- `schema:check` ran on the machine's Node, and failed on Node 20.
- `scripts/testflight.ts` named one missing App Store Connect setting per run. It names them all.
- The shared Renovate lookup says why it found no inventory.

### Upgrade
- Run `bunx stack sync`, then update the scheduled tasks from the rendered routines. A project whose
  Google Cloud project is not `<app>-polyforms`, or that has its own observer, first sets `GCP_PROJECT`
  and `OBSERVER_CONFIG` in the placeholders of `stack.config.json`.
- Upgrade check templates/base/.github/workflows/renovate.yml — renovate-lookup-log
- Upgrade check templates/base/.github/workflows/workflow-lint.yml — workflow-lint
- Upgrade check templates/backend/.github/workflows/image-actions.yml — image-actions
- Upgrade check templates/ios/.github/workflows/build-ios.yml — ios-release-after-ios
- `offline-tests-active` (**review**, any), `renovate-lookup-log` (**safe**, any), `workflow-lint`
  (**review**, any): each has its script and its check.
- `ci-cache-region` (**review**, backend): Terraform replaces the CI cache bucket, one cold build.
- `ios-release-after-ios` (**review**, iOS) and `image-actions` (**review**, backend): the two workflows.
- `outbound-calls` (**review**, backend): the two checks list the calls to fix.
- `concurrent-writes` (**review**, backend): documents read then saved, answers of a model, store
  transactions.
- `stamps-and-budgets` (**review**, backend): read models, shared spaces and periodic passes.
- `partial-answers-expire` (**review**, ai): the caches that hold a paid answer.
- `schema-check-on-bun` (**safe**, backend) and `app-store-settings` (**safe**, iOS): one line, one function.
- `cancelled-waits` (**review**, iOS), `sign-out-clears-device` (**review**, iOS and Android) and
  `android-alerts-and-names` (**review**, Android).
- `e2e-verdicts` (**review**, a project with end-to-end suites): its scripts, flows and launcher.
- `board-texts` (**safe**, iOS): a project with a design board.

## 1.6.0 (2026.12.25)

Gemini Neon gives a second look at risky changes and at decisions hard to undo, and an idea or a
decision is answered with a critical look instead of an agreement.

### New
- `rules/00-collaboration.md` (A critical look at the end): the answer to an idea, a proposal or a
  decision ends with a verdict on the request itself, with its reason, its alternative and how
  sure it is. Never flattery, never an invented objection. An objection that would change what
  gets built comes before the work, which waits for the person's answer.
- `rules/03-code-review.md` (Second review by Neon): through T3 Code, Gemini Neon reads the
  uncommitted diff when it touches data, access, payments, the API contract, infrastructure or
  logic across several files, and the decision itself before an architecture, a data model or a
  new paid service. Each finding is verified, and the report counts the right ones. Without Neon,
  the task goes on and the report says so.

### Changed
- `rules/00-collaboration.md` (No agent, no plan mode, no spec by default): this second look is the one standing exception.
- `rules/01-workflow.md` (The cycle): the framing asks for Neon's opinion on a decision hard to undo,
  and the review step names both reviews.

### Upgrade
- Run `bunx stack sync`. Nothing to do in the code: the rules apply from the next session.

## 1.5.0 (2026.12.24)

The iOS end-to-end routine repairs its red suite instead of reporting it, and what drove the
deleted server containers leaves the package: every scheduled task runs through T3 Code.

### Changed
- `routines/e2e-nightly.md` (The iOS side): the task fixes what fails, through its pull request,
  and replays the suite on `main` until it is green. It changed no code before.
- `routines/e2e-nightly.md`: on a simulator shared by several projects, the e2e build finds its
  test photo by its size, never as the newest one.
- Removed: `templates/pi6/` (the `holygemini` and `holyastra` containers), and the two routines
  that needed them, `routines/gemini-audit.md` and `routines/android-catch-up-astra.md`. The
  code audit stays `nightly-audit`, the Android port `android-catch-up`.
- `templates/ios/scripts/orchestrator-sweep.sh`: it no longer asks the server for its running
  tasks, which lived in a deleted container. `rules/18-design.md` says so.

### Upgrade
- Run `bunx stack sync`: it deletes the two removed routines from `stack/routines/`. Verify:
  `bun run stack:check`. A scheduled task still made from one of them is deleted by hand.
- `orchestrator-sweep-server` (**safe**, a project that has `scripts/orchestrator-sweep.sh`): delete its
  last block, from the comment `# pi6: a task running now` to the end, and drop `pi6` from the header
  comments. Its own docs drop the mention too (`grep -rniE "holy(gemini|astra|claude)" docs`).
- Upgrade check templates/pi6/holyastra/Dockerfile — none: the container is deleted, no project ever received it
- Upgrade check templates/pi6/holygemini/Dockerfile — none: the container is deleted, no project ever received it
- End-to-end repair: nothing to do in the code. A project whose iOS end-to-end task has its own instructions: replace
  "report only" there with the repair.

## 1.4.0 (2026.12.24)

User feedback sent from the app is analysed every night.

### New
- `routines/sentry-autofix.md` (User feedback), `rules/11-ops.md` (Monitoring and Sentry) and the
  Sentry row of `rules/16-routines.md`: the routine queries `issue.category:feedback`, which the
  normal search leaves out. It fixes and reports a confirmed bug, and submits a feature request
  for validation without building it.

### Upgrade
- Run `bunx stack sync`, then update the scheduled task from the rendered routine. Check after a
  night: the report gives a verdict for every open feedback issue.

## 1.3.1 (2026.12.23)

A Sentry regression is compared with the original error before the earlier fix is blamed.

### Changed
- `routines/sentry-autofix.md`: on a regression, the routine compares the release, blocking
  library, stacks and journey of the oldest and latest events. Different stacks point at the
  grouping, not at the fix, and an unproven cause leaves the issue open.

### Upgrade
- Run `bunx stack sync`, then update the scheduled task from the rendered routine. Nothing else
  to do.

## 1.3.0 (2026.12.22)

End-to-end suites stay out of sessions, "remember this" writes a rule here, and mockups are
interactive pages that show every case, in light and dark.

### New
- `rules/00-collaboration.md`: what the person asks to remember goes into this package's rules,
  not into the agent's private memory.
- `rules/18-design.md` (Mockups): a mockup is one interactive HTML page with a light and dark
  switch, a picker of the cases that can happen, and the variants as a switch.

### Changed
- `rules/01-workflow.md` (No end-to-end run in a session): the end-to-end suites run at night,
  never to verify a task nor before a push, unless the person asks. `rules/04-push.md` and
  `rules/05-release.md` point to it.

### Upgrade
- Run `bunx stack sync`.
- `e2e-runs-nightly` (**review**, a project with end-to-end suites): check that something runs them
  every night, a routine or a workflow with a `schedule`. When nothing does, tell the person: only
  the release gate would then play them.
- Routine routines/e2e-nightly.md: the Android run is allowed 40 minutes instead of 20. Raise the limit
  of whatever wraps it.
- A project whose own docs describe how a mockup is presented
  (`grep -rniE "mockup|maquette" docs CLAUDE.md`) drops the lines the rule now covers. Verify:
  `bun run stack:check`.

## 1.2.0 (2026.12.22)

No test reaches the network: a call to a third party fails its test at once.

### New
- `templates/base/scripts/offline-tests.ts`, preloaded by `bun test` (`[test] preload` in
  `bunfig.toml`): a `fetch` or `node:http(s)` call to anything but loopback is refused
  immediately, and the test that made it fails even when the code recovers from the refusal.
  The message names the method and the URL without its query string. Seven integration tests of
  one project were looking covers up on live sites and timing out in CI; with the guard they
  fail in 0.3 s on the machine.
- `rules/09-backend.md` (Tests): no test reaches the network; the fix is a mock of the module
  that asks, never an allowed host.

### Upgrade
- Upgrade check templates/base/bunfig.toml — offline-tests
- `offline-tests` (**review**, any stack): run
  `bun node_modules/@moifort/stack/migrations/1.2.0/offline-tests.ts`, then the test families
  separately; mock the module behind each `network call in a test: <METHOD> <url>`. Verify with
  the migration's `--check` and green families.

## 1.1.0 (2026.12.22)

### Changed
- A pinned read-only workflow supplies Renovate inventories without a personal token.
  Projects retain their schedules and version constraints. Upgrade agents own PRs.

### Upgrade
- Upgrade check templates/base/.github/workflows/renovate.yml — renovate-lookup
- Review the `renovate-lookup` migration for every project. Verify the inventory consumer
  and independent alert access. Preserve customized jobs and existing secrets.

## 1.0.0 (2026.12.22)

### New
- Tracked agent entry points, generated file inventory and optional private supervision.
- Independent dependency review and non-blocking approval for shared improvements.

### Changed
- New applications opt into discovery. Existing projects register explicitly.
- The legacy post-push hook leaves shared devices running.

### Upgrade
- Run `bunx stack sync`, review and commit the links and managed inventory. Resolve local
  collisions explicitly. Use `bunx stack ops register` only for supervised repositories.
- `compiled-bun` (safe, backend) checks compiled Docker stages and per-service timeouts.
- Set Renovate automerge to false for updates subject to pre-merge analysis.

## 0.42.0 (2026.12.22)

Whoever opens a pull request stays on it until main is green.

### New
- `rules/04-push.md` (A pull request has one owner until main is green): whoever opens a pull
  request comes back to it until it is green, merged, and `main` is green, the suites only `main`
  can play included. Watching `main` was asked before; coming back until green had no owner.

### Upgrade
- Nothing to do in the code. A project whose own instructions say who follows a pull request takes
  the same wording.

## 0.41.0 (2026.12.22)

Sentry noise is ignored until its next occurrence instead of staying open.

### Changed
- `rules/11-ops.md` (Monitoring and Sentry), `routines/sentry-autofix.md` (step 5) and the Sentry
  row of `rules/16-routines.md`: an issue that needs no code change, that a deployed fix already
  covers, or that has been silent for seven days with no lead is ignored with `ignoreCount: 1`,
  so its next occurrence reopens it. The routine never ignored an issue before.
- `rules/00-collaboration.md` (Where feedback goes): every standing request is written down in
  the same task, in this package when it holds in any project and in the instructions it came from.

### Upgrade
- Nothing to do in a project. On the machine that runs the Sentry routine: update its prompt from
  `stack/routines/sentry-autofix.md`. Check after a night: every issue the report lists as ignored
  reads `status: ignored` and `statusDetails.ignoreCount: 1`.

## 0.40.2 (2026.12.21)

The compiled server keeps class names: Firestore queries on an integer work again.

### Fixed
- `templates/backend/Dockerfile`: `bun build --minify` renamed every class, and
  `proto3-json-serializer` (Firestore over REST) recognises a 64-bit integer by
  `value.constructor.name === 'Long'`. Every query or write carrying an integer (a year, a
  count) failed with `toProto3JSON: don't know how to convert value 2026`, and a streamed query
  with `e.on is not a function` (google-gax hands the encoding failure to `end-of-stream`). The
  compile step now passes `--keep-names`.

### Upgrade
- In `Dockerfile` (**safe**, backend): add a `--keep-names \` line after `--minify \` in the
  `bun build` of the `compile` stage. Verify: `grep -n -- "--keep-names" Dockerfile` answers
  one line; after the deploy, Sentry shows no new `toProto3JSON` or `e.on is not a function`
  event.

## 0.40.1 (2026.12.20)

The server no longer cuts a request that stays silent for 10 s.

### Fixed
- `templates/backend/Dockerfile`: the image sets `NITRO_BUN_IDLE_TIMEOUT` to the Cloud Run
  `timeout` (60 s). Without it `Bun.serve()` answered 503 to any request silent for 10 s,
  scheduled routes and model calls included.
- `rules/11-ops.md` (Scale to zero): the idle timeout follows the service's `timeout`.

### Upgrade
- `bun-idle-timeout` (**safe**, backend): add `NITRO_BUN_IDLE_TIMEOUT` to the `Dockerfile`,
  equal to `infra/function.tf`'s `timeout`, at most 255.

## 0.40.0 (2026.12.20)

The server binds its port before it imports anything external, and ships as one compiled
executable: a cold start no longer opens a single `node_modules` file.

### New
- `templates/backend/server/system/sentry/runtime.ts`: `ensureSentry()` loads and starts
  `@sentry/bun` on the first request and wires the logger's reports.
- `templates/backend/server/system/graphql-server.ts`: `createApolloServer()`, the former
  `02-graphql` plugin, called on the first `/graphql` request.

### Changed
- `templates/backend/Dockerfile`: a `compile` stage runs `bun build --compile --bytecode
  --minify --sourcemap=external` on `.output/server`; the image is that executable on
  `gcr.io/distroless/cc-debian12:nonroot`.
- `server/system/firebase.ts`: `ensureFirebase()` imports and starts firebase-admin on first
  use; `db()` throws before it. The auth middleware awaits it, imports `firebase-admin/auth`
  on the token path and warms Apollo for `/graphql` meanwhile; `identity.ts` imports
  `firebase-admin/auth` where it deletes a user.
- `server/utils/apollo.ts`: `getApollo()` and `warmApollo()` replace `setApollo()` and
  `useApollo()`; `server/plugins/02-graphql.ts` is gone.
- `server/plugins/00-sentry.ts`, `server/system/logger.ts`, `server/system/auth/google-id-token.ts`:
  no static import of `@sentry/bun` or `google-auth-library`.
- `server/system/boot-marks.ts`: `resetBootClock()` and `recordBootStep()` time the lazy phases;
  `boot steps` is logged once Apollo has started.
- `rules/11-ops.md` (Scale to zero): nothing external loads before the port binds.
  `skills/cold-start/SKILL.md` says how, and how to check the entry bundle.

### Upgrade
- `lazy-boot-binary` (**review**, backend): lazy Firebase, Sentry and Apollo, the compiled
  image. Verify that the built `index.mjs` imports `node:` modules only and that `server ready`
  drops in the Cloud Run logs.

## 0.39.0 (2026.12.20)

The server runs on Bun in a Cloud Run container, and the pipelines stop rebuilding from
scratch: an iOS pull request builds in minutes instead of 46–60, a server deploy rolls an image
out without Terraform, and a change to the apps runs no server workflow.

### New
- `templates/backend/Dockerfile` and `.dockerignore`: the Nitro `bun` build in an `oven/bun`
  image of the `.bun-version` release, `node_modules` in its own layer.
- `templates/backend/infra/ci-cache.tf`: a private bucket for the CI build caches (14-day
  expiry, no soft delete) and an account that reaches it alone, over the Workload Identity pool.
  `templates/ios/scripts/ci-cache.sh` reads and writes it (`curl`, `zstd`), and falls back when
  it cannot.
- `templates/ios/.github/workflows/build-ios.yml`: three jobs at once (Linux checks, Debug build
  and tests, Release compile on a pull request); packages keyed on `Package.resolved` and not
  resolved when the cache matches; Xcode's compilation cache with prefix mappings; the Release
  compile arm64 only, without dSYMs.
- `rules/12-ci.md`: the caches live in a bucket; a secret is never read in a step's `if`; a
  workflow running `sentry-cli` clones whole.

### Changed
- `templates/backend/nitro.config.ts`: `preset: 'bun'`, no `firebase` block;
  `templates/backend/infra/function.tf`: a `google_cloud_run_v2_service` running
  `var.server_image` (scale to zero, CPU billed per request, startup boost), no source bucket,
  no Cloud Build role; `firebase-functions` and the `archive` provider are gone.
- `templates/backend/.github/workflows/deploy.yml`: builds and pushes the image, then applies
  Terraform only when `infra/`, the Firestore rules or the workflow changed (or on a manual run,
  a staging deploy, a missing service), and otherwise runs `gcloud run services update`; creates
  the image repository on a project's first deploy; caches `sentry-cli` and the Terraform
  providers; reads the service URL from gcloud for the migrations.
- Sentry on the server is `@sentry/bun` (`templates/backend/package.json`, 11.28.0), with its
  error integrations and Fetch only (`server/plugins/00-sentry.ts`).
- `deploy.yml`, `test-unit.yml`, `test-int.yml`, `test-feat.yml` ignore `ios/**` and
  `android/**`; `schema.yml` runs on the schema and its checks only; `test-unit.yml` loses its
  `deploy-deps` job.
- `templates/ios/.github/workflows/ios-upload.yml`: the packages and the archive's compilation
  cache come from the bucket (no prefix mapping, so Sentry still reads the sources), `sentry-cli`
  is cached. `release-ios.yml` and `testflight-ios.yml` grant `id-token: write`.
- `templates/android/.github/workflows/release-android.yml`: lint, tests and bundle in one
  Gradle invocation; the Gradle cache read-only.
- `templates/base/gitignore`: `Package.resolved` is versioned.
- `rules/09-backend.md`, `rules/14-infra.md`, `skills/cold-start/SKILL.md`,
  `routines/daily-health.md`: Cloud Run and Bun where they said Cloud Functions and Node.

### Upgrade
- `cloud-run-bun` (**review**, backend): Bun preset, Docker image, Cloud
  Run service adopted in place of the function (detached once by the deploy), `@sentry/bun`.
- `ci-build-caches` (**review**, backend and iOS): the cache bucket,
  `scripts/ci-cache.sh`, `Package.resolved` versioned, the new `build-ios.yml` and the cached
  archive.
- `ci-skip-unrelated` (**safe**, backend): the path filters, the schema
  check on the schema alone, no `deploy-deps`.
- `gradle-one-invocation` (**safe**, Android): one Gradle call, the cache
  read-only outside `main`.

## 0.38.0 (2026.12.19)

Readers report a wrong page, and the nightly data catch-up answers every report within 24 hours.

### New
- `routines/data-catch-up.md` step 2, « Readers' reports first »: the open reports of the
  `data-reports` collection are answered every night before any gap is filled, outside the 200
  works. Each case finds the record the page draws, checks the problem picked against free
  sources, finds which write put the wrong value there (naming the file and the mechanism when
  the code is at fault, never fixing code), and corrects the reported field in that night's
  migration, which also writes each report's `status` (`fixed`, `dismissed`), `verdict` and
  `handledAt`. A case the sources cannot settle stays open three nights, then is dismissed as
  unconfirmed. The report opens on one line per report.

### Changed
- `routines/data-catch-up.md`: a pull request still open from the night before no longer holds
  the reports back (their migration joins its branch); the state file keeps the reports still
  open with their nights; the steps after 2 are renumbered.

### Upgrade
- On the server host (**safe**): refresh the `data-catch-up` task's `prompt.md` from the routine
  (placeholders filled, the project's own sections kept). Verify: `grep -c "Readers' reports"
  /opt/taches/<app>-data-catch-up/prompt.md` answers 1.
- In a project with content records and no report yet (**review**, optional): add what Shiori
  added on 2026-12-19 (commits `0c430549` and `3e6ba3fb` of `moifort/boukin`): a flat
  `data-reports` collection (`userId`, `problem`, `note`, `place`, `book` as the page showed it,
  `reportedAt`, `status: "open"`), a `reportDataError` mutation (a note required with `other`),
  the collection erased with the account and declared per-reader in the deletion test, and in the
  app a « Signaler une erreur » line in the "…" of every book page opening a short sheet: one
  problem picked, a field glued under « Autre », a confirmation that promises 24 hours. Verify:
  the mutation's feature test passes, and a report sent from the app shows in the next night's
  report. A project without the collection: the step reads nothing and says so in one line.

## 0.37.0 (2026.12.19)

Astra never works on credits: once the ChatGPT plan's quota is spent, Claude Opus does Astra's
work.

### New
- `templates/pi6/holyastra/astra-usage --free`, reached as `astra.sh free` (a new `astra-gate`
  verb): exit 0 while quota is left, 1 once any window of any limit reaches 95 %, a limit is
  reached or the quota cannot be read. Past the plan's quota Codex bills the account's credits.
- `templates/pi6/holyastra/README.md` (Never on credits): `astra.sh free` before every run;
  refused, Claude Opus does the step, visual work included, until the window resets. A scheduler
  that picks a task's model switches the thread to Opus before the occurrence and back after.

### Changed
- `routines/android-catch-up-astra.md`: the « under 15 % left, port nothing » rule is gone. With
  `astra.sh free` refused, the session ports itself, as `android-catch-up` does, on the same
  branch and steps; the check is repeated before every retry and fix round.

### Upgrade
- On the server that runs `holyastra` (**safe**): copy `astra-usage` and `astra-gate` from
  `templates/pi6/holyastra/` to `/srv/stack/holyastra`, `docker compose build && docker compose
  up -d`, then `docker builder prune -f`; copy `astra.sh` into the task folder (`/opt/taches`).
  Refresh the `android-catch-up-astra` task's `prompt.md` from the routine (placeholders filled,
  the project's server section kept). Verify: `/opt/taches/astra.sh free; echo $?` prints the
  verdict and 0 or 1, the same as the windows `astra.sh usage` shows.
- Any other task or prompt that hands work to Astra (a delegation, a recovery) runs
  `astra.sh free` first and gives the work to Claude Opus when it fails. Verify:
  `grep -rn "astra.sh run" /opt/taches` and check each prompt names `astra.sh free` before it.
- Nothing to do in a project's repository.

## 0.36.0 (2026.12.19)

Bun's own type checker, linter and formatter replace `tsc` and Biome.

### Changed
- `templates/base/bunfig.toml` carries the `[lint]` and `[fmt]` sections: ESLint and
  typescript-eslint recommended rules, `no-unused-vars` and `no-namespace` as errors, `no-console`
  under `server/` (tests excepted), Prettier options matching the old Biome style (100 columns,
  single quotes, no semicolons, imports sorted), Markdown and YAML left as written, and import
  sorting off for `server/plugins/00-sentry.ts`. `templates/base/biome.json` is gone.
- `templates/backend/package.json`: `typecheck` runs `bun check`, `lint` runs `bun lint` and
  `bun fmt --check`, `lint:fix` fixes and formats; `@biomejs/biome` removed, Bun types 1.5.0.
- `templates/backend/.github/workflows/test-unit.yml` and `templates/ios/scripts/pre-push.sh` call
  the same commands.
- `rules/15-tooling.md` (Runtime): Bun's own tools only, always with `--no-script`.
  `rules/09-backend.md`, `rules/12-ci.md` and `rules/19-android.md` name `bun lint` where they
  named Biome.
- The package itself lints, formats and type checks with Bun; `src/templates.int.test.ts` runs
  `bun lint` and `bun fmt --check` in the generated project.
- CI runs the machine's Bun: `templates/base/.bun-version` (1.5.0), read by every `setup-bun`
  step of the templates' workflows through `bun-version-file`, bumped by Renovate.
- Every `bun test` of the templates (scripts, test workflows, `pre-push.sh`) runs with
  `--isolate`: under Bun 1.5 a `mock.module` re-evaluated the GraphQL domain modules across
  files and the feature suite failed with `Duplicate typename`.

### Upgrade
- `bun-lint-fmt-check` (**review**, backend): Bun 1.5 pinned in `.bun-version` for every CI
  step, `bun test --isolate`, the `bunfig.toml` sections, Biome removed, scripts, CI and
  pre-push switched, then fix what `bun lint` reports. Verify with the
  migration's `check` line, `bun run preflight` and the three test families separately.

## 0.35.0 (2026.12.19)

A build behind `origin/main` no longer reaches the phone.

### New
- `templates/ios/scripts/require-current-main.sh`: fetches `origin/main` and exits 1 when the
  checkout lacks one of its commits, naming how many and asking for a rebase. Offline, it warns
  and checks against the last fetched `origin/main`.

### Changed
- `templates/ios/scripts/install-device.sh` runs it before building: a worktree cut from an older
  main had installed a build that took back assets main had shipped the day before.
- `rules/10-ios.md` (Physical device): a build behind `origin/main` never goes on the phone;
  every script that installs on it runs the check first.

### Upgrade
- **safe**, iOS: copy `templates/ios/scripts/require-current-main.sh` to `scripts/` (`chmod +x`).
  In `scripts/install-device.sh`, and in every other script that installs on the phone (a
  device-capture script, for one), add `scripts/require-current-main.sh` before the build (with
  `SKIP_BUILD`, before the install). Verify: in a worktree,
  `git switch --detach origin/main~1 && scripts/install-device.sh` stops with "lacks 1
  commit(s) of origin/main" and installs nothing; on `origin/main` it goes on.

## 0.34.0 (2026.12.17)

The nightly Android catch-up can have Astra write the Kotlin: a variant routine where Claude
orchestrates and checks, and OpenAI's `gpt-6.3-astra` ports, on the ChatGPT plan's quota.

### New
- `routines/android-catch-up-astra.md` (stack `android`): the `android-catch-up` routine with the
  port handed to Astra in `holyastra` (`astra.sh run --model gpt-6.3-astra --effort high --mode
  accept-edits`). Claude picks the iOS commits, writes a self-contained brief, checks every
  `Ports <sha>` commit against its iOS diff, regenerates the strings and runs the Bun checks
  (`holyastra` has no Bun), opens the pull request, sends a red check back to Astra (8 rounds),
  merges once every check is green, watches `main` and writes the end-to-end marker. Branches
  `astra/android-<date>`, the only ones Astra's hook lets it push. Under 15 % of quota left, the
  night ports nothing. The state file is the same as `android-catch-up`'s, so switching either
  way carries `ported-up-to` over.

### Changed
- `routines/android-catch-up.md`: last night's pull request may be an `astra/android-*` one.
- `routines/ci-autofix.md` (who owns a branch): `astra/android-*` and `gemini/audit-*` belong to
  their routines, like `claude/*`, instead of counting as a person's.
- `rules/19-android.md`: Android code is also written by the Astra variant.

### Upgrade
- Nothing to do in a project that keeps Claude porting. The `ci-autofix` and `android-catch-up`
  routines a server runs are copies: refresh them from the lib (`ci-autofix/prompt.md`,
  `<task>/prompt.md`), **safe**.
- To have Astra port (**review**, needs `templates/pi6/holyastra/` installed, signed in, with a
  clone of the repository and `astra.sh` in the task folder; see 0.31.0): on the server, keep the
  current prompt as `prompt.claude.md` in the task's folder, write the new `prompt.md` from
  `routines/android-catch-up-astra.md` with the placeholders filled and the project's own server
  section (the one the Claude prompt ends on) appended, and say in `tache.env`'s comment that
  Astra ports. `TITRE`, `DOSSIER`, `MODELE` and the timer are unchanged. Verify:
  `astra.sh usage` names the plan, `astra.sh models` lists `gpt-6.3-astra`, then start the task
  by hand (`systemctl start tache@<id>.service`) and follow it to its report.
- Back to Claude: `mv prompt.claude.md prompt.md` in the task's folder.
## 0.33.1 (2026.12.15)

A generated iOS project passes its strings check again.

### Fixed
- `templates/ios/…/Localizable.xcstrings`: the `WorkingRing.swift` preview added in 0.27.0
  shows "Se connecter", which the catalogue lacked, so `ios:strings` failed on every generated
  project ("Sample: \"Se connecter\"", then "catalogue out of date"). The catalogue now holds it,
  in French and in English ("Sign in").

### Upgrade
- Nothing to do in a project whose `ios:strings` is green: its own build writes the entry when
  `bun scripts/check-strings.ts <derived-data> --write` runs, and its English is the project's.
  A project that copied the template's catalogue as is (**safe**, iOS): run
  `bun run ios:build && bun scripts/check-strings.ts build/derived --write`, fill the English of
  "Se connecter" ("Sign in") in `ios/<App>/Localizable.xcstrings`, then verify with
  `bun run ios:strings`.

## 0.33.0 (2026.12.15)

`/admin/*` admits only a Google-signed ID token: Cloud Scheduler, Cloud Tasks and the Deploy
workflow mint one per call, and no admin secret exists anywhere.

### Changed
- `templates/backend/server/middleware/auth.ts`: the `/admin/` branch calls `admitAdminCaller`
  (`server/system/auth/google-id-token.ts`, new): `google-auth-library`'s
  `OAuth2Client.verifyIdToken` checks the signature against Google's certificates (cached per
  their Cache-Control), issuer, audience and times; the caller's email must be verified and in
  `NITRO_ADMIN_CALLERS`, the audience is `NITRO_SELF_URL`. No Firestore read. Unreachable
  certificates log a `warn`, a wrong token an `info`; both answer 401. The middleware imports
  `h3` explicitly, so `auth.int.test.ts` (new) runs it under `bun test`.
- `templates/backend/infra/admin-callers.tf` (new): the `<app>-scheduler` invoker account, the
  `self_url` and `admin_callers` locals, the Cloud Scheduler agent's right to mint the invoker's
  tokens, the runtime's `actAs` on the invoker (for Cloud Tasks queues that sign as it), and the
  deploy account's right to mint its own ID token. `function.tf` sets `NITRO_SELF_URL` and
  `NITRO_ADMIN_CALLERS`; the example job in `scheduler.tf` signs with `oidc_token`.
- `templates/backend/.github/workflows/deploy.yml`: the migration step mints an ID token for the
  deploy account through the IAM Credentials API (`generateIdToken`), retrying for five minutes
  while a fresh grant propagates, and masks it. The `ADMIN_TOKEN` secret is gone from the checks
  and the tfvars.
- `rules/09-backend.md`, `rules/14-infra.md`: how `/admin/*` is guarded, and `admin-callers.tf`.
- The static admin token is removed: `random_password.admin_token`, the `admin-token` secret and its
  `NITRO_ADMIN_TOKEN`, the `admin_token` variable and output (replaced by `admin_audience`), the
  `AdminToken` brand and runtime config, `NITRO_ADMIN_TOKEN` in `.env.example`. A bearer in a
  scheduler job's headers is readable by every viewer of the project, the read-only observer
  included.

### Fixed
- `templates/backend/.github/workflows/test-unit.yml`: "Prod deps (npm strict)" resolves the
  bundle's `package.json` alone in `$RUNNER_TEMP`, as the Cloud Functions build does. Inside
  `.output/server`, npm followed Nitro's `.nitro/<pkg>@<v>` symlinks as linked packages and
  resolved their devDependencies, and failed on `agent-base`'s unpublished `tsconfig@0.0.0`.

### Upgrade
- **review** `admin-oidc` (backend): in two commits, each deployed. Commit 1 adds
  `google-auth-library`, the verifier, `admin-callers.tf`, the two environment variables, and
  moves every scheduler job and task queue to `oidc_token`, while the middleware still takes the
  static token. Commit 2 removes the token from the middleware, config, Terraform (secret,
  variable, output), the Deploy workflow (whose migration step now mints an ID token) and
  `.env.example`. Then `gh secret delete ADMIN_TOKEN`. Verify: a forced scheduler run answers
  200 and `gcloud scheduler jobs describe` shows `oidcToken` and no `Authorization` header; the
  migration step answers `{"outcome":...}`. Steps in `migrations/0.33.0/admin-oidc.md`.
- **safe** `prod-deps-package-json-alone` (backend): in `.github/workflows/test-unit.yml`, the
  npm strict step copies `.output/server/package.json` to `$RUNNER_TEMP/function-deps` and runs
  `npm install --dry-run --ignore-scripts` there. Verify: the job is green on the next pull
  request. Steps in `migrations/0.33.0/prod-deps-package-json-alone.md`.

## 0.32.0 (2026.12.14)

The docs shrink to what holds today: no spec, plan or backlog in a project, the parent's workflow
on one page, the push-time checks in one script and one verdict, ci-autofix once a day.

### New
- `templates/ios/scripts/pre-push.sh`: every check a push to `main` needs, in one background run
  that prints one line (`✓ pre-push: …` / `✗ pre-push: <step> failed`), log in
  `build/pre-push.log`; the app's suite and Release compile run only when the commits waiting
  touch the app; a tree that passed is remembered, prose left out.
- `templates/ios/scripts/orchestrator-sweep.sh`: what the parent checks on each of the person's
  messages, in one call (`main`, slots, stray worktrees and branches, build slot owner, pull
  requests, the server's routines waiting); lines starting with `!` need action.
- `rules/01-workflow.md`, « Docs »: docs are technical, rules in the present, one idea each,
  without dates, quotes or incident stories.

### Changed
- `rules/04-push.md`, « A linear main »: `main` takes no merge commit; work lands by rebase or
  fast-forward, a pull request by squash, enforced by GitHub (merge commits disabled, a
  linear-history ruleset). Old merge commits stay; history is never rewritten.
- `rules/01-workflow.md`: no spec, plan or backlog in the repository; the code is the source of
  truth. « Ideas and decisions » (`docs/ideas.md`, ADRs) is gone.
- `rules/04-push.md`: the checks before a push are `scripts/pre-push.sh`; a ticket runs no app
  test suite, the suite runs once per batch at the push.
- `routines/ci-autofix.md`, `rules/16-routines.md`, `routines/daily-health.md`: ci-autofix runs
  once a day at 11:00 instead of every 30 minutes.
- `rules/18-design.md`: a reserve renames itself (`BN · <task>`, then `BN · libre`); the board
  audit covers the screens touched since the last one, the whole board once per release; the
  workflow lives in the project's `docs/orchestrator.md`.
- `rules/19-android.md`: while the Play store is not open, a release is iOS alone
  (`ios-v<version>`), after the Android catch-up is checked complete.
- `rules/15-tooling.md`, `rules/04-push.md`, `hooks/shutdown-simulators-after-push.sh`: DeviceHub
  replaces Simulator.app; the hook shuts the simulators and leaves DeviceHub open.

### Upgrade
- `ci-autofix-daily` (**review**, any), `migrations/0.32.0/ci-autofix-daily.md`: move the host
  timer to 11:00 daily.
- Scripts (**safe**, iOS): `stack sync` brings `scripts/pre-push.sh` and
  `scripts/orchestrator-sweep.sh`. In `pre-push.sh`, adjust the step list to the project's own
  scripts (`generate:assets`, `check-ios-components.ts`, `ios-test.sh`); in
  `orchestrator-sweep.sh`, the slot paths (`build/wt-[1-4]`), the build-slot lock and the server
  host (`pi6`). Verify: `bash -n scripts/*.sh`, then `scripts/orchestrator-sweep.sh --local`
  prints the state of `main` and the slots, and `scripts/pre-push.sh` ends on one `✓`/`✗` line.
- Docs (**review**): delete `docs/superpowers/` (specs and plans), any roadmap or backlog file,
  `docs/ideas.md` and `docs/adr/` if empty, and the `!docs/superpowers/` line of `.gitignore`;
  fix every link to them (`git grep -n "superpowers\|roadmap\|ideas.md"`). Move the parent's
  workflow from `CLAUDE.md` into `docs/orchestrator.md` and leave one line per rule in
  `CLAUDE.md`. Strip dates, quotes and incident stories from the rules and guides. Verify:
  `git grep -n "superpowers" -- CLAUDE.md docs` answers nothing.
- Hook (**safe**): `stack sync` refreshes `shutdown-simulators-after-push.sh`; nothing else.
- `linear-main` (**safe**, any GitHub project), `migrations/0.32.0/linear-main.md`: disable merge
  commits and add the linear-history ruleset on the default branch.

## 0.31.0 (2026.12.12)

Astra (OpenAI's GPT-6.3 Astra, through the Codex CLI) runs on the server host beside Neon, on the
owner's ChatGPT subscription, driven by a Claude session over SSH like Neon is; the two runners
never work at the same time.

### New
- `templates/pi6/holyastra/`: the container (`Dockerfile`, `compose.yaml`, `entrypoint.sh`,
  `sshd_config`), Codex CLI 0.177.3 pinned from OpenAI's GitHub release (sha256 checked,
  root-owned), user `astra` (uid 1002) with its own home and clone; `astra-gate` (forced command:
  `run`, `put`, `usage`, `models`, `sync`; `put` stores a picture that `run --images` attaches), `astra.sh` (its client in the task folder), `astra-usage`
  (the plan and the five-hour and weekly quota, read from Codex's own app server), `pre-push`
  (only `astra/*` branches), `AGENTS.md` and `config.toml` (`gpt-6.3-astra` at `high`, no
  approvals, ChatGPT sign-in forced, never an API key). `run --mode plan` runs in Codex's
  read-only sandbox, which needs `seccomp=unconfined`: the container drops every capability and
  sets `no-new-privileges` in exchange. The README says how to hand Astra a task: Neon's method,
  dry runs in `--mode plan` until the person gives Astra a role.

### Changed
- `templates/pi6/holygemini/gemini.sh`: `run` and `sync` take the runners' lock
  (`flock /home/claude/.claude/runners.lock`, up to 3 h), the one `astra.sh` takes. A Neon run,
  the nightly `gemini-audit` included, waits while an Astra run works, and the other way round.
  `usage` and `models` never wait.

### Upgrade
- **safe**, server host only, for a project that runs `holygemini`: copy the new
  `templates/pi6/holygemini/gemini.sh` over `/srv/stack/holyclaude/taches/gemini.sh` (and
  `/srv/stack/holygemini/gemini.sh`). Verify:
  `docker exec -u claude holyclaude /opt/taches/gemini.sh usage` prints the quota, and
  `grep -c runners.lock /srv/stack/holyclaude/taches/gemini.sh` answers 1. Nothing else changes
  until Astra is installed; the lock costs nothing while only Neon runs.
- Installing Astra is optional: follow `templates/pi6/holyastra/README.md` (Install, then the
  owner's steps: a ChatGPT Plus plan or above, `codex login --device-auth` after turning on
  device-code sign-in in ChatGPT's Security settings, a fine-grained GitHub token). Verify:
  `/opt/taches/astra.sh usage` names the plan and its two windows, and
  `/opt/taches/astra.sh models` lists `gpt-6.3-astra`.

## 0.29.0 (2026.12.11)

The parent's honest opinion widens: on every message, on features as much as on technique, and
against the person when it must. A Gemini container for the server host, driven by a Claude
session so that its reports land in the Claude app.

### New
- `templates/pi6/holygemini/`: Google's Antigravity CLI (`agy`, Gemini 4 Neon on a paid Google AI
  Pro plan) in its own container beside the Claude one, pinned build checked against Google's
  manifest, OAuth token in a Secret Service keyring that survives restarts, its own user, home and
  clone, a pre-push hook that only lets `gemini/*` branches out, and an SSH forced command
  (`agy-gate`) that the Claude container calls through `gemini.sh` (`run`, `usage`, `models`,
  `sync`). Copied by hand to the host, never by `stack init`. Its README holds the owner's own
  steps (subscription, sign-in, a fine-grained token) and the limits. `run` and `sync` wait for
  each other (`flock`), so several sessions can share the one clone and the plan's quota.
- `routines/gemini-audit.md` (server, nightly 23:30): Gemini audits one theme a night in rotation
  (performance, security, backend code, frontend code); Claude verifies every finding, has Gemini
  fix the most severe safe one on a `gemini/audit-*` branch, reviews the diff and merges once every
  check is green. Never a visible UI change, a data migration, a paid call, CI, secrets or the
  cold start. Skips findings the nightly Claude audit already holds, and stops under 30 % of the
  five-hour quota.
- `templates/pi6/holygemini/README.md`, "Handing Neon a task": how to give Neon a task the person
  follows: agree the method and merge rule first, check the quota, a self-contained brief file, an
  inventory before any deletion, one pull request per area, the session started with
  `lancer-session-code.sh` and answered through Remote Control or `tmux send-keys`. The session
  asked for a Neon task never drives it itself: it starts a child session that does, and reads
  its reports.

### Changed
- `rules/18-design.md` (comments on the board): the parent owes its opinion on every message of
  the person, whether it asks for a screen, a behaviour, a product idea or a technical choice;
  it contradicts the person plainly when it thinks they are wrong, with what it would do
  instead; a reply that only agrees and dispatches is a fault; the person decides and the
  decision is then carried out without being reopened; the children hold the same line.

### Upgrade
- `opinion-contradicts-the-person` (**safe**, any), `migrations/0.29.0/opinion-contradicts-the-person.md`,
  only for a project with a board and reserve sessions: add the paragraph it quotes to the orchestrator rule of
  `CLAUDE.md` (after "nor agrees by default"), to `docs/board.md` (after the honest-opinion
  paragraph) and to the "Give your honest opinion" bullet of `docs/reserve-brief.md`. Verify:
  `grep -n "agrees and dispatches" CLAUDE.md docs/board.md` answers one line per file, and
  `grep -n "features as much as" docs/reserve-brief.md` one line.
- `templates/pi6/holygemini/`: nothing to do in projects. On the server host, follow its README to
  add the container, or copy the new `agy-gate` into a running one (`docker cp`, root, 755).
- `routines/gemini-audit.md` (**safe**, server): only for a project whose host runs `holygemini`.
  Install it like `nightly-audit` (prompt from the routine with the host's paths, `tache.env`,
  a timer at 23:30, `systemctl enable --now`). Verify: `systemctl list-timers
  'tache@<app>-gemini-audit*'` shows the next run.

## 0.28.1 (2026.12.09)

The lib's own witness check works again. Nothing a project receives changed.

### Fixed
- The witness project (a scratch project generated by `stack init` whose preflight must pass
  before every commit to the lib) installed `@moifort/stack` from npm. From the 0.26.0 version
  commit on, the pinned version was not published yet, so the install failed and the gate was
  skipped for 0.27.0 and 0.28.0; before that, it passed only because it checked the templates
  against the published CLI rather than the lib being changed. `bun run witness` now packs the
  checkout, installs that tarball, runs the witness's preflight and deletes it. The templates
  of 0.26.0, 0.27.0 and 0.28.0 all pass it.

### Upgrade
- Nothing to do in projects.

## 0.28.0 (2026.12.09)

A nightly routine of its own fills what old content records lack, from free sources found in the
session, never a server job that writes guessed facts.

### New
- `routines/data-catch-up.md` (backend, nightly at 3:00): at most 200 works a night, extracted
  read only and grouped by work; values from Open Library, the national library by ISBN and web
  search, never a paid call; strict rules per field (empty fields only, closed genre list, first
  publication year, synopsis in one's own words in the reader's language, an edition's ISBN,
  pages and publisher only when the edition is certain, a cover only for a record with none);
  a forward-only migration keyed by work, idempotent, one log line per record; merged once CI is
  green; a state file keeps what was filled and what was not found; the report opens on a
  before/after review (stock per field measured before and after the deploy, ten records).

### Changed
- `routines/daily-health.md` 2c: the old stock is left to `data-catch-up`; health only counts it.

### Upgrade
- Install the routine on the server host like the other nightly ones (prompt from
  `stack/routines/data-catch-up.md`, a data directory, a 3:00 timer). A project that runs its own
  server job to complete records from free catalogues removes it (scheduler job, route, import
  flag) and clears the flag in the first catch-up migration, as Shiori did on 2026-12-09
  (migration 56). Verify: `infra/scheduler.tf` holds no completion job, and the first night's
  report names its pull request.

## 0.27.0 (2026.12.08)

Two kinds of button: one that needs no answer acts at once, and only one whose next step waits
on the server shows the ring, the one working state every button shares. The template's async
buttons no longer swap in the system spinner nor disable themselves.

### New
- `templates/ios/…/Shared/Components/atoms/WorkingRing.swift`: `WorkingRing` (a thin turning
  ring in the label's colour), `WorkingLabel`, `WorkingAccessory` (a row's trailing ring),
  `.actionWorking(_:)` and `settleWorking` (ring after 300 ms, held 0.5 s at least, taps
  ignored, nothing greyed).

### Changed
- `rules/10-ios.md`: new section "Buttons: act at once, or the ring". A button that needs no
  answer (add to a list, mark read, favourite, follow) draws its done state on the tap, sends
  the request behind, and rolls back with a shake if refused, with no ring. The ring is only
  for a button whose next step waits on the server (a save in a sheet, a sign-in, a
  connection, a payment, a page opened with what comes back); there, never greyed, never
  `.disabled`, never `ProgressView` in a button. "Screen, page, action", "Loading and failures"
  and "Shared components" point at it.
- `rules/18-design.md`, "Board first, the app in sync": a button is drawn on the board in the
  state it really takes.
- `skills/ios-feature/SKILL.md`, "Loading rules in code": the two kinds of button.
- Template `AsyncButton` / `AsyncToolbarButton`: the label in `WorkingLabel` with
  `.actionWorking` instead of `ProgressView()` + `.disabled`; `AsyncToolbarButton` gains
  `showsRing` (false for a bar action that needs no answer). `DeleteAccountButton` and
  `FirstNamePage` use the shared working state; `FirstNamePage` stays disabled only for an
  empty name.

### Upgrade
- `buttons-act-or-ring` (**review**, ios), `migrations/0.27.0/buttons-act-or-ring.md`. Copy `WorkingRing.swift` into
  `ios/<App>/Shared/Components/atoms/`, replace `AsyncButton.swift` and
  `AsyncToolbarButton.swift` with the template's (keep app additions on top). Then find the
  offending buttons with `grep -rnE 'ProgressView\(\)' ios/ --include=*.swift` (fix those inside a
  `Button` label, keep page and list loaders) and
  `grep -rnE '\.disabled\((is)?(InProgress|Working|Saving|Deleting|Submitting)' ios/ --include=*.swift`
  (drop the disable on a working button; a page disabled while it saves is outside this rule).
  Sort each button: needs no answer → plain `Button`, optimistic local state, rollback with a
  shake on refusal (`AsyncToolbarButton(showsRing: false)` in a bar); waits on the server →
  `WorkingLabel { … }` + `.actionWorking(isWorking)`, or `WorkingAccessory()` in a row. Add the
  two-kinds rule to the project's iOS guide. Verify: the migration's `check` passes, the iOS
  Release compile is green, and on the simulator a sheet save shows the ring only past 300 ms
  without greying while an add or a favourite changes on the tap.

## 0.26.0 (2026.12.07)

The board must match production: the parent answers for it, ticket by ticket and through a
daily audit run by a reserve.

### Changed
- `rules/18-design.md`, "Comments on the board", new rule 9 "The parent answers for the board
  matching production": what "up to date" means (every shipped screen has a production
  artboard drawn from the source and a real capture; prototyping zone and archived variants
  exempt), the per-ticket check (the child's report names its artboards, the parent compares
  them with the merged commits by reading the board's files), and the audit (at every lull
  before a push and at least daily, by a reserve; output « artboard · what lags · fixed / left
  and why »). The closing line now says every child brief asks for the artboards in the report.

### Upgrade
- **safe** (projects with a design board): in the project's `CLAUDE.md`, in the workflow rule
  on board comment sessions, add a paragraph « The parent answers for the board matching
  production » carrying rule 9 (per-ticket check before recycling a child, audit at every lull
  before a push and at least once a day, one-line report to the person), linking
  `docs/board.md`. In `docs/board.md`, next to « The parent checks that every ticket it hands
  out is handled », add a section « The board matches production » with the three parts of
  rule 9 (definition, per-ticket check, audit and its table). In `docs/reserve-brief.md`, add
  a line: the report names the artboards brought up to date. Check:
  `grep -c "board matching production" CLAUDE.md` is 1 and
  `grep -c "artboard · what lags" docs/board.md` is 1.

## 0.25.0 (2026.12.07)

The CI and pull requests routine's daily round keeps a repository to its default branch and a
week of work: any pull request or branch idle for a week is closed or deleted, a person's
included; an unmerged branch is archived under a tag for 30 days first.

### Changed
- `routines/ci-autofix.md`, section 5, step 4: a pull request with no commit for 7 days,
  Renovate's apart and whoever opened it, that the round did not merge is closed with a comment
  saying how to bring it back.
- Step 5 "Every remote branch": a branch with no commit for 7 days is deleted, whoever owns it
  and merged or not. A merged one is deleted outright; an unmerged one is first archived under a
  tag `archive/<branch>` on its last commit (restored by
  `git push origin archive/<branch>:refs/heads/<branch>`), and the tag is deleted after 30 days.
  A younger branch or pull request is listed with the day it will go. The
  standing authorisation, the "never" list (a person's branch is still never pushed to, rerun or
  merged; no tag but `archive/*`), the limits (the oldest first) and the report's Branches part
  follow.
- `rules/16-routines.md`: the routine's line in the table says so.

### Upgrade
- **review** (machines that run `ci-autofix`): the round now closes people's pull requests and
  deletes their branches after a week without a commit. Tell the people who push to the
  repositories; work to keep gets a commit within the week. Then re-render the routine's prompt as for 0.24.0 and replace the task's prompt
  with it (on a server host, its `prompt.md`; `detect.sh` is unchanged). Check:
  `grep -c "older than 7 days, whoever owns it" <prompt>` is 1, and the next daily round's
  Branches part names the branches deleted and the `archive/*` tags created.

## 0.24.0 (2026.12.06)

The CI and pull requests routine's daily round covers every remote branch, pull request or not,
and no longer leaves a pull request open on a cancelled check.

### Changed
- `routines/ci-autofix.md`, section 5 "The daily round": step 3 "Other open pull requests and
  branches with a red latest run" becomes three steps. "Who owns a branch" (a `claude/*` branch
  belongs to the routine its prefix names, gone when no session of it runs and the branch has not
  moved for 24 hours; any other branch is a person's). "Every other open pull request": a check
  cancelled, timed out, stuck for 6 hours or missing is not green; on a routine's pull request
  whose owner is gone it is rerun (or the workflow started, or the pull request closed and
  reopened), then the routine's own merge rules apply. "Every remote branch": its distance to the
  default branch; a merged routine branch is deleted, a routine branch ahead with no pull request
  gets one, a person's branch is only listed (merged and to delete, or ahead with its age).
  The standing authorisation, the limits (10 deletions per repository and pass) and the report
  (a Branches part) follow.
- `rules/16-routines.md`: the routine's line in the table says so.

### Fixed
- A routine pull request whose iOS check was cancelled stayed open three days with every other
  check green: the round only looked at a red latest run (Shiori `claude/sentry-SHIORI-IOS-F`,
  2026-12-03). A branch pushed without a pull request, or merged and never deleted, was seen by
  nothing.

### Upgrade
- **safe** (machines that run `ci-autofix`): re-render the routine's prompt from
  `stack/routines/ci-autofix.md` (or the package's `routines/ci-autofix.md`) with the host's
  values (`{{CODE_DIR}}`, the gate script's path, the data directory, the daily hour), and
  replace the task's prompt with it (on a server host, its `prompt.md`; the gate script
  `detect.sh` is unchanged). Check: `grep -c "Every remote branch" <prompt>` is 1, and the next
  daily round's report has a Branches part listing every remote branch other than the default
  branch, `gh-pages` and Renovate's.

## 0.23.0 (2026.12.04)

Deploys and iOS uploads install the Sentry CLI they call.

### Fixed
- `templates/backend` `deploy.yml` and `templates/ios` `ios-upload.yml` installed the Sentry CLI
  with `curl -sL https://sentry.io/get-cli/ | bash`, which since 2026-12-04 installs v4 (`sentry`)
  instead of `sentry-cli`: the next `sentry-cli` call failed with exit 127 and stopped the deploy
  before Terraform (Shiori, 2026-12-04). The install now pins `SENTRY_CLI_VERSION=3.8.2`.

### Upgrade
- `sentry-cli-pinned` (safe, backend and ios): in every workflow that runs the installer
  (`deploy.yml`, `ios-upload.yml` or the project's iOS release workflow), replace
  `curl -sL https://sentry.io/get-cli/ | bash` with
  `curl -sL https://sentry.io/get-cli/ | SENTRY_CLI_VERSION=3.8.2 bash`. Check with
  `grep -rnE "get-cli/ \| (ba)?sh" .github/workflows/` (nothing), then the next deploy's
  "Upload the source maps to Sentry" step is green.

## 0.22.0 (2026.12.03)

The daily health pass checks the production data too: the records readers would see as broken,
and the code still writing them.

### New
- `routines/daily-health.md`: "2c. Data quality". The project's `scripts/data-audit.ts` (no AI,
  about one Firestore read per record, run with the observer configuration) counts records
  without a cover, ISBN, author, page count, language or genre, duplicates for one reader, series
  volumes the catalogue lacks and dead cover addresses (sampled), each by origin and with the
  records of the last 48 hours. The pass compares with the previous day, traces a rise to its
  writer in the code and fixes it through step 4; a data repair is a forward-only migration in
  that pull request, merging or deleting records only proposed. The report gains a Data part.

### Upgrade
- **review** (projects with a server and the daily health routine): optional. Copy
  `scripts/data-audit.ts` from the reference project and adapt its collections and checks to the
  project's data model; run it once by hand with the observer configuration and check a few
  records behind each count. Then re-render the health task's prompt from the routine (section
  2c and the report line), with its data directory. Check: the next report has a Data part with
  every check, and `<data dir>/data-audit/<date>.json` is written.

## 0.21.0 (2026.12.02)

The nightly end-to-end run covers iOS too, played on the person's Mac by the server over SSH.

### New
- `routines/e2e-nightly.md`: "The iOS side". An e2e iOS build that signs test readers in by
  email and password (Debug + `E2E` only), a server guard on password sign-ins, iOS's own
  throwaway reader, a forced-command SSH entry on the Mac (`run`, `results`, `status`), and a
  second task at 5:45 that waits for the Android run, which shares B.

### Upgrade
- **review** (projects with the `ios` stack and a Mac that stays on): optional. Copy `ios/e2e/`
  (`run.sh`, `ssh-entry.sh`, `set-test-passwords.ts`, `flows/`), the `#if DEBUG && E2E` block
  of `ios/<App>/Shared/UITestEnvironment.swift` and its `.onOpenURL` hook, `E2ESecrets.swift.example`
  and the `.gitignore` line from the reference project, and `server/system/auth/password-sign-in.ts`
  with its call in the auth middleware. Turn the Email/Password provider on in
  `infra/auth.tf`, add the iOS reader to the `TEST_USER_EMAILS` repository variable, push, then
  run `bun ios/e2e/set-test-passwords.ts` and `ios/e2e/run.sh` twice green. On the server: the
  key, the `authorized_keys` line, the task `<app>-e2e-ios` and its 5:45 timer. Check:
  `ssh <mac> status` from the server's container answers, and the task's first report is ✅.

## 0.20.0 (2026.12.01)

A development session on the person's computer can borrow the nightly test phone, and never at
the same time as the night run.

### New
- `routines/e2e-nightly.md`: the phone lent to a workstation. `android/e2e/remote-adb.sh`
  (`up`, `down`, `status`, `run <cmd>`, `env`) reaches the container's adb server through an
  SSH tunnel and a relay that lives only while the phone is borrowed (`android/e2e/adb-relay.py`),
  on local port 5037 so adb, Gradle and Maestro need nothing set (Maestro reads no other port;
  the workstation's own adb server is stopped for the borrow, 5038 keeps it). One lock,
  `<data dir>/phone.lock`, held by the relay and by `run.sh`.

### Changed
- `routines/e2e-nightly.md`: `run.sh` takes the phone lock for the whole run; it waits 15
  minutes for a borrowed phone, takes it back from a borrow two hours old or more, else exits 2
  with "the phone is in use by a Mac session". Exit 2 lists that reason.

### Upgrade
- **review** (projects with the `android` stack and a nightly E2E run): migration
  `e2e-phone-lock`. Copy `adb-relay.py` and `remote-adb.sh` from the reference project's
  `android/e2e/` (set `CONTAINER`, the data directory path and the night run's pattern to the
  project's), add the lock block (step 0) to `run.sh` before the phone step, the `adb()`
  wrapper that closes fd 9, and `9>&-` on the Maestro call and on the `timeout ... adb
  get-state` wait. Document it under "Running" in `android/e2e/README.md`. The task prompt on
  the server needs no change: an exit 2 already says its reason in one line. Check:
  `grep -q phone.lock android/e2e/run.sh`, then from the workstation `remote-adb.sh up`,
  `remote-adb.sh run adb devices` lists the phone, and `remote-adb.sh down`.

## 0.19.1 (2026.12.01)

The end-to-end suite lives inside its platform's folder, beside the app it tests, as the iOS UI
tests already do (`ios/<App>UITests/`).

### Changed
- `routines/e2e-nightly.md`: the script is `android/e2e/run.sh` (was `e2e/android/run.sh`); the
  routine's pull requests touch only `android/e2e/`, and it never touches the rest of
  `android/`.

### Upgrade
- **safe** — move the suite: `git mv e2e/android android/e2e`, then remove the empty `e2e/`.
  `run.sh` finds the repository two levels up, which still holds; replace every
  `$REPO/e2e/android/` by `$REPO/android/e2e/` in it, and every other mention of
  `e2e/android` in the repository (`git grep -n e2e/android`: README, helper scripts,
  workflow and Gradle comments, docs). In the Android workflow's `paths` filters, add
  `'!android/e2e/**'` after `'android/**'` so a flow change does not rebuild the app. Copy the
  routine's changed Steps and Standing authorisation into its prompt on the server
  (`/srv/stack/holyclaude/taches/<app>-e2e-android/prompt.md`). Check:
  `git grep -n e2e/android` answers nothing, `test -x android/e2e/run.sh`, and the next
  night's report comes in.

## 0.19.0 (2026.12.01)

The orchestrating session says what it thinks on every session, instead of only relaying.

### New
- `rules/18-design.md`, "Comments on the board", rule 8: the parent gives its honest opinion
  on every ticket and every child report or question (objections, alternatives, one
  recommendation), and the children put their recommendation and objections in their questions.

### Upgrade
- `orchestrator-gives-opinion` (safe): one paragraph in `CLAUDE.md`
  (the orchestrator rule), `docs/board.md` and `docs/reserve-brief.md`. Check:
  `grep -c "honest opinion" CLAUDE.md docs/board.md docs/reserve-brief.md` answers 1 or more per
  file.

## 0.18.2 (2026.11.30)

The nightly end-to-end suite covers two readers on one phone, being offline, and the screens a
test account cannot reach, without paying more than once.

### Changed
- `routines/e2e-nightly.md`, "The setup this routine assumes": what a flow may cost is now
  "nothing after the first night", with the rule for pages the model describes once (one fixed
  entry) and for shared catalogues (never built nor written by the test); new paragraphs on
  what a test account cannot reach (debug previews for the wall, the live Premium sheet), on
  switching accounts without clearing the app, and on the phone always put back (airplane mode
  undone by the script's exit trap and before the journeys); the monkey's pictures (a system
  screenshot a random gesture takes) are deleted after it.

### Upgrade
- **safe** — in the script that runs the night (`e2e/android/run.sh` in Shiori), the exit trap
  and the start of the run turn airplane mode off and Wi-Fi on
  (`adb shell cmd connectivity airplane-mode disable; adb shell svc wifi enable`), and after the
  monkey every file of `/sdcard/Pictures` and `/sdcard/DCIM` newer than a marker touched before
  it is deleted and unindexed (`find … -newer /sdcard/Download/.e2e-monkey-start`). Copy the
  four changed paragraphs into the routine's prompt on the server
  (`/srv/stack/holyclaude/taches/<app>-e2e-android/prompt.md`). Check:
  `grep -n airplane-mode e2e/android/run.sh` shows two lines, `grep -n e2e-monkey-start` two.

## 0.18.1 (2026.11.30)

The nightly end-to-end report says where the night's time went.

### Changed
- `routines/e2e-nightly.md`: the report gives each scenario's time and the night's times (start,
  end, total, and each phase: phone and install, journeys, monkey, deletion of the throwaway
  account), and says when a flow or a phase took half as long again as on the previous nights.
  The run may take 60 minutes (was 40): the suite grows by up to two flows a night.

### Upgrade
- **safe** — the script that runs the night (`e2e/android/run.sh` in Shiori) writes a `## Time`
  section in `report.md`: the run's start (`run_start=$(date +%s)` before the phone step), a
  `phase_done <label>` after the install, the journeys, the monkey and the deletion, and the
  total and each phase printed before the screen count. Then copy the new Report paragraph and
  the 60-minute bound into the routine's prompt on the server
  (`/srv/stack/holyclaude/taches/<app>-e2e-android/prompt.md`, read-only inside the container).
  Check: `grep -n '## Time' e2e/android/run.sh` and the next night's report shows the section.

## 0.18.0 (2026.11.30)

No CI stays red and no dependency update waits: a server routine repairs every red workflow,
whatever started it, and merges the green dependency pull requests, majors included. Every
scheduled routine now reaches `main` through a pull request that runs every check; only the
person's own development sessions push to `main` directly.

### New
- `routines/ci-autofix.md`, "CI and pull requests" (scope machine, runtime server): a shell gate
  (appendix of the routine, no Claude) runs every 30 minutes and starts a session only when the
  latest run of a workflow on the default branch or a release tag is red (finished more than 20
  minutes ago, never handed before, at most 3 times per workflow and commit), or once a day for
  the daily round. The Opus session diagnoses the log: a transient failure is rerun once; a code
  failure is fixed through a `claude/ci-<run id>` pull request, merged once every check is green
  and a run of the branch exercised the failed job (for instance the release workflow with its
  upload skipped for a Release-only compile error); then the failed workflow runs again until
  green. An
  infrastructure or account failure (secret, certificate, quota, agreement) becomes a `decision`
  issue. The daily round also covers every branch and open pull request: it merges every green
  dependency pull request, minor or major, repairs the red ones, and reports for each major
  merged why it was taken and what it brings, from its changelog. Never a check weakened to get
  green, never a tag moved or created, never a person's branch touched.

### Changed
- `04-push`, new section "Who pushes to main": only the person's own development sessions push
  to `main` directly; every scheduled routine goes through a pull request, merges it once every
  check is green (an empty check list is not green), and watches `main` after. A pull request
  runs every guard `main` runs before it deploys. Pull requests for everyone is the later aim.
- `routines/daily-health.md` and `routines/deprecations.md`: their fixes go through a
  `claude/health-<date>` or `claude/deprecations-<date>` pull request, no longer a direct push.
- `templates/ios/.github/workflows/build-ios.yml`: a pull request also compiles the app in
  Release (for the simulator, unsigned, its own derived data). Every other pull request build
  compiled Debug, so a `#if DEBUG` symbol used outside its block reached `main` and broke the
  nightly TestFlight archive.
- `templates/base/renovate.json`: `rebaseWhen: conflicted` and `platformAutomerge: false`; majors
  automerge once green, like the rest. Renovate rebased every update branch each night because
  automerge was on, which restarted the checks after its own run: it never saw them green, and
  updates waited for weeks.
- `11-ops` Dependencies: every update merges itself once green, majors included, ci-autofix as
  the backstop; a project with staging still sends a major there first.
- `routines/stack-upgrade.md`: only the `stack` pull requests; majors moved to ci-autofix.
- `routines/daily-health.md`: CI covers the scheduled and manual workflows too (TestFlight
  included, no longer out of scope); a workflow still red on main an hour after it failed is a
  finding at the top, with what ci-autofix did about it. Its routine watch lists CI autofix.
- `16-routines`: the CI and pull requests row, the Upgrades row reduced to stack pull requests,
  and the rule that no workflow stays red on `main`.

### Upgrade
- `pr-compiles-release` (safe): the iOS pull request build compiles Release too. Check: the
  migration's `grep` command finds the step.
- Scheduled tasks installed from earlier versions that push to `main` (daily health, deprecations,
  any task of the machine's own): their prompt now says pull request, merge once green. Check:
  `grep -il "push.*directly to main\|straight to .main." <each task prompt>` finds nothing.
- `renovate-merges-itself` (safe): `renovate.json` rebases only on conflict, merges itself, and
  automerges majors. Check: the migration's `jq` command answers `true`.
- On the server that runs the machine routines: install `ci-autofix` (fill `{{CODE_DIR}}`, give it
  a data directory), copy the appendix script as its gate, and schedule it every 30 minutes with
  the gate as the start condition (systemd: a timer `OnCalendar=*:00/30`, and
  `ExecCondition=<gate>` in the service, so a tick with nothing to do sends nothing). Opus. git
  must push over HTTPS there (`gh auth setup-git`). Check: run the gate by hand with
  `CI_AUTOFIX_REPOS` set to one repository and `CI_AUTOFIX_DAILY_HOUR=23`; it exits 1 when every
  latest run is green, and 0 with `pending.json` listing a red one otherwise; run it again at
  once and it exits 1 (already handed).
- On the machine of the upgrade routine: the next sync narrows it to `stack` pull requests.

## 0.17.0 (2026.11.30)

Every night, once the Android catch-up has finished, a real Android phone runs the app's main
journeys against production with test accounts.

### New
- `routines/e2e-nightly.md` (android stack): Maestro flows versioned in the project
  (`e2e/android/flows/`) run by `e2e/android/run.sh` on a test phone plugged into the routines'
  server; Opus only reads the report, sorts a failure (app, server, test, environment) and may
  fix a flow in a `claude/e2e-<date>` pull request. The phone runs the project's `e2e` build
  (application id `<package>.e2e`, its own Firebase app) beside the owner's install, signs in a
  test account. A permanent account B holds a copy of a real library; a throwaway account A
  signs up every night, takes B's invitation, runs the journeys and the monkey pass, and is
  deleted. Test accounts are known by email and left out of the admin metrics. Each night replaces
  a library of screenshots, and the session reports as QA (checklist, fixes, flows added,
  journeys missing). At most one paid AI call ever: the scan
  flow sends the same image every night and the scan cache answers after the first.

### Changed
- `routines/android-catch-up.md`: a last step writes the dated marker `<data dir>/done`
  (date, how the night ended) that starts the E2E tests, after the merge commit's Build Android
  is green, every night, nothing ported included.
- `routines/daily-health.md`: requests from the `.e2e` application id are the E2E run, not
  users.

### Upgrade
- Nothing to do for a project without the android stack.
- With it, when the person wants the nightly tests (they need a phone on the server, so the
  routine is opt in): reproduce Shiori's setup, in this order.
  1. Server: mount `/dev/bus/usb` into the routines' container with the device cgroup rule
     `c 189:* rmw`, add the host udev rule `SUBSYSTEM=="usb", ATTR{idVendor}=="<vendor>",
     MODE="0666"`, and put adb (Debian `adb` with its libraries, extracted), a Java 21 runtime
     and the Maestro CLI under the persistent tools volume. Check: `adb devices` in the
     container lists the phone as `device` after the person allowed the key.
  2. Android: an `e2e` build type in `android/app/build.gradle.kts` (`initWith(debug)`,
     `applicationIdSuffix = ".e2e"`, debug signing), `src/e2e/AndroidManifest.xml` relabelling
     the app, `/app/src/e2e/google-services.json` in `android/.gitignore`. Check:
     `./gradlew :app:assembleE2e`.
  3. Infra: a second `google_firebase_android_app` for `<package>.e2e` with the debug SHA-1,
     its config written to `android/app/src/e2e/google-services.json`; after the deploy, its
     config as the secret `ANDROID_E2E_GOOGLE_SERVICES_JSON`, and the debug keystore as
     `ANDROID_DEBUG_KEYSTORE`. Build Android, on `main` and `workflow_dispatch`, builds
     `assembleE2e` with them and uploads `shiori-e2e-apk`. Check: the artifact is on the last
     green run of `main`.
  4. Server: the test accounts by sign-in email (`NITRO_TEST_USER_EMAILS`, repository variable
     `TEST_USER_EMAILS`), since the nightly run deletes them and their uid changes: Premium
     from the first request through the TestFlight grant path (no App Store Connect call), and
     taken off the admin account counts through one Firebase Auth lookup. The comp list gains
     the same by email (`NITRO_PREMIUM_USER_EMAILS`, `PREMIUM_USER_EMAILS`), usable before the
     account exists; `PREMIUM_USER_IDS` stays for Apple relay addresses. Integration tests for
     both. Check: a listed email signing up lands past the paywall.
  5. Repository: `e2e/android/{run.sh,flows/,assets/,README.md}` copied from Shiori and adapted
     to the app's labels.
  6. Routines: the step 6 marker in the project's android-catch-up prompt, the e2e-nightly task,
     a host path unit on the marker, a 7:00 fallback timer and the one-run-a-day
     `ExecCondition`. Check: a manual run leaves production clean and writes a readable report.

## 0.16.0 (2026.11.30)

A Release-only compile error is caught on the Mac before the commit, and named at the top of a
failed run if it reaches CI anyway.

### New
- `templates/ios/scripts/check-ios-release.sh` (`bun run ios:release-check`): compiles the app
  in Release for a generic iOS device, unsigned, in the usual derived data, under the shared
  build slot `build/build-slot-1.lock`; prints only the error lines and the verdict, exits 1 on
  failure. Every other build compiles Debug, so a `#if DEBUG` symbol used outside its block
  passed them all and broke the nightly archive (Shiori, 2026-11-30).
- `templates/ios/scripts/xcode-errors.sh <log> [--annotate]`: the deduplicated
  `file:line:col: error:` lines and the "build commands failed" block of an xcodebuild log, raw
  or downloaded from GitHub; `--annotate` prints them as `::error` annotations (nine errors, then
  the failed commands).

### Changed
- `templates/ios/.github/workflows/ios-upload.yml` (archive and export steps) and
  `build-ios.yml` (build step): `xcodebuild … 2>&1 | tee <log> || { scripts/xcode-errors.sh
  <log> --annotate; exit 1; }`, under the existing `set -euo pipefail`.
- `01-workflow` verification table, `10-ios` build section, `12-ci` rules: the Release check
  before a commit touching `ios/`, the annotations in CI.

### Upgrade
- `ios-release-check` (safe): copy `scripts/check-ios-release.sh` and `scripts/xcode-errors.sh`
  from `templates/ios/scripts/` (executable), add `"ios:release-check":
  "scripts/check-ios-release.sh"` to `package.json`, and in `.github/workflows/ios-upload.yml`
  (step "Archive", step "Export a signed .ipa") and `build-ios.yml` (step "Build the app and its
  tests") pipe the `xcodebuild` call through `tee` into a log and run
  `scripts/xcode-errors.sh <log> --annotate` on failure, as in the template. Name the Release
  check in the project's pre-commit list (`CLAUDE.md`). Check: `bun run ios:release-check`
  answers "✓ Release compiles"; on a downloaded failed job log, `scripts/xcode-errors.sh
  job.log --annotate` prints `::error file=…,line=…` lines.

## 0.15.0 (2026.11.30)

The orchestrating session prepares each ticket before a child codes it.

### Changed
- `18-design`, board comments rule 8: the parent, on the most capable model, analyses the
  request and the code concerned (read-only) and writes a brief that carries the person's
  words, the need, seen against expected, the files, a lead marked as a hypothesis, the rules
  that apply and what done looks like. It asks the person first when an ambiguity changes the
  work. The child verifies the lead rather than taking it as given.

- `18-design`, rule 8: after every clear, compaction or resume the parent re-arms the board
  watch and reads the open threads once; comments stopped waking it silently otherwise.

### Upgrade
- `orchestrator-prepares-tickets` (review): only a project with reserve sessions. Add the rule
  to the project's workflow (`CLAUDE.md`, `docs/board.md`) with the brief's sections, and the
  "brief is prepared, not gospel" bullet to `docs/reserve-brief.md`.

## 0.14.0 (2026.11.28)

The Sentry autofix moves to the server, at night, and reaches `main` through pull requests.

### Changed
- `routines/sentry-autofix.md`: runtime `server` (was `cloud`), every night at 1:00 (was every
  six hours). Every fix, backend or app, goes on a `claude/sentry-<short-id>` branch and a pull
  request labelled `sentry`; it is merged once every check is green **and** a check builds or tests
  the code it changes (an iOS fix needs `Build / 📱 iOS` on the pull request), then `main` is
  watched to the end of Deploy before the issue is resolved in the next release. Never a direct
  push to `main`. A repository whose pull requests build nothing for the changed code keeps the
  pull request open for the person. State and the Sentry token live in the routine's data
  directory; a lock guards against overlapping nights.
- `16-routines`: the Sentry triage row says so.

### Upgrade
- Nothing to do in a project. On the machine that ran the six-hourly routine: install it on the
  server (fill `{{CODE_DIR}}`, give it a data directory holding `sentry.env` with
  `SENTRY_AUTH_TOKEN`, mode 600, schedule it at 1:00 with Opus), then disable the old task. Check
  with one manual run: its report lists every Sentry project of the organisation, mapped or not.

## 0.13.0 (2026.11.28)

A nightly code audit and a nightly Android catch-up on a server, whose changes reach `main`
through pull requests that run every check.

### New
- `routines/nightly-audit.md` (runtime `server`, every night at 2:00): an Opus session audits one
  slice of the code per night (rotating, state kept between nights), reports its findings, and
  starts at most two Opus coding sessions for the safe ones. Each works in a worktree on a
  `claude/audit-<date>-<slug>` branch, opens a pull request, fixes what CI reports (six rounds at
  most), merges it once every check is green, then watches `main` to the end of its deploy and
  fixes forward or reverts a red. Never a visible UI change, a data migration or a paid call;
  never a direct push to `main`; at most three open audit pull requests.
- `routines/android-catch-up.md` (stack `android`, runtime `server`, every night at 4:00): an
  Opus session ports to Kotlin the iOS commits of `main` since its last pass, one commit per iOS
  commit (`Ports <sha>`), in one `claude/android-<date>` pull request; CI builds, lints and tests
  it (eight rounds at most), it merges once all green and watches `main`. One open catch-up pull
  request at a time.
- Runtime `server`: a Docker host running Claude Code with Remote Control (no Xcode, no Android
  SDK), whose launcher opens a named session in tmux.

### Changed
- `19-android`: Android catches up every night through `android-catch-up` where the project
  runs it, and before every release; feature and fix work still leaves `android/` alone, and the
  release still waits for the person's test on their phone.
- `build-ios` runs on every pull request touching `ios/`, the schema or the workflow, with a
  per-pull-request concurrency group: a pull request runs every check, only `deploy` waits for
  `main` (`12-ci`).

### Upgrade
- `ios-build-on-pull-request` (safe): add the `pull_request` trigger and the concurrency group to
  `.github/workflows/build-ios.yml` as the template has them. Check with the migration's `check`
  command, then the next pull request touching `ios/` shows `Build / 📱 iOS`.
- The two routines need no migration. To run one, install it on the project's server: fill the
  placeholders, give it a data directory (and the audit its launcher), schedule it at night with
  Opus, the catch-up after the audit. Check with one manual run: the audit's report lists a
  slice; the catch-up's lists the iOS commits ported or skipped, with its pull request.

## 0.12.0 (2026.11.25)

Android Lint is part of the verification and of CI.

### New
- `19-android`, **Lint**: `./gradlew :app:lintDebug` runs before every commit touching
  `android/` and in `build-android` and `release-android`; errors are fixed at their cause, no
  baseline file, and a check wrong for the project is disabled alone with its reason.

### Changed
- `templates/android/.github/workflows/release-android.yml`: a `Lint` step before the unit tests.
- `01-workflow`: the verification table has an Android row (lint, unit tests, debug build,
  components check). `12-ci`: `release-android` lists the lint.

### Upgrade
- `android-lint` (review): run `./gradlew :app:lintDebug` in `android/` and fix every error at
  its cause (one check disabled at a time in `app/build.gradle.kts` `lint { disable += "<Id>" }`,
  with a comment, never a baseline); add a `Lint` step (`./gradlew :app:lintDebug`,
  `working-directory: android`) before the unit tests in `.github/workflows/build-android.yml`
  and `release-android.yml`; write `./gradlew :app:lintDebug :app:testDebugUnitTest
  :app:assembleDebug` as the Android check in `CLAUDE.md` and the Android guide. Check with
  `grep -n lintDebug .github/workflows/*android*.yml` (both files), `./gradlew :app:lintDebug`
  green, then the next Build Android run shows its `Lint` step green.

## 0.11.0 (2026.11.25)

One tag releases every app of a project; Android ships to Google Play from it.

### New
- `templates/android/.github/workflows/release-android.yml`: on the release tag, checks the
  version against `CHANGELOG.md`, runs the components check and the unit tests, builds a signed
  App Bundle with R8 and uploads it with its mapping to Play's internal track, the changelogs'
  first section as "What's new" in each language. Play takes drafts until the first release is
  rolled out by hand; the repository variable `PLAY_RELEASE_STATUS` says when it no longer has to.
- `19-android`, **Google Play**: organisation account (a personal one waits on a 14-day closed
  test with 12 testers), Play App Signing with an upload key out of git, the fingerprints for
  sign-in and App Links, Play Billing verified by the server.

### Changed
- `05-release`, `12-ci`, `19-android`, the `appstore` skill: a release is the tag `v<version>`,
  for iOS and Android at once, not `ios-v<version>`. `ios-v*` / `android-v*` rerun one platform.
- `templates/ios` `release-ios.yml` triggers on `v*` and `ios-v*`; `testflight-ios.yml` and
  `templates/backend/scripts/deprecations.ts` recognise either tag of a shipped version. The
  GitHub release is titled with the bare version.

### Upgrade
- `one-release-tag` (review): in `release-ios.yml` trigger on `['v*', 'ios-v*']` and strip both
  prefixes from the tag, the submit job keyed on `github.ref_type == 'tag'`, release title
  `"$MARKETING"`; in `testflight-ios.yml` and `scripts/deprecations.ts` accept `v<version>` or
  `ios-v<version>`; Android projects take the `release-android.yml` template or make theirs
  trigger on `v*`; rewrite the release instructions in `CLAUDE.md`. Check with
  `grep -rn "ios-v" .github/workflows scripts` (only the fallbacks), then tag the next release
  `v<version>` and watch both workflows.

## 0.10.1 (2026.11.19)

iOS builds are made with Xcode 27.

### Fixed
- `templates/ios` workflows (`build-ios.yml`, `ios-upload.yml`) and `generated-ios.yml` ran on
  `macos-26`, whose newest Xcode carries the iOS 26 SDK. App Store Connect warns on every upload
  (ITMS-90725) and refuses such builds from April 2027. They now run on `xcode-27`, the GitHub
  image with Xcode 27; `latest-stable` picks its newest final Xcode.

### Upgrade
- `xcode-27-runner` (safe): in `.github/workflows/build-ios.yml` and `ios-upload.yml`, replace
  `runs-on: macos-26` with `runs-on: xcode-27`. Check with `grep -n "macos-26" .github/workflows/`
  (nothing), then run the iOS build workflow: the "Select the latest final Xcode" step prints
  Xcode 27, and the next upload brings no ITMS-90725 mail.

## 0.10.0 (2026.11.18)

The orchestrating session only orchestrates, on the strongest model; its children code on a
strong model too.

### Changed
- `18-design`, **Comments on the board**, new rule 8: the parent runs on the most capable model
  and never codes, builds or captures. Children run on a strong model (Opus), never the mid-tier
  one: tried on Sonnet for a day, the first screen it drew was not acceptable. One child is
  raised to the most capable model for a hard ticket only and put back at recycling. One ticket
  at a time per child. The parent checks tickets with the cheapest proof first (commits, thread,
  then the last events of the transcript) to keep its own context small. It clears its own
  conversation at every lull and at least once a day, after rewriting a state file it reads back
  first. The reserve brief becomes a file (`docs/reserve-brief.md`) that a one-line message
  points at; one session only relays board comments; a child ends a turn only for a result.

### Upgrade
- `orchestrator-models` (review): in the project's own copy of the board rules (`CLAUDE.md`,
  `docs/board.md`), add the rule. Then set the orchestrating session to the most capable model in
  the app's model menu (a session cannot re-price itself) and each reserve to Opus
  (`set_session_model`). Check with `get_session` on each reserve: `model` is the Opus id.
  Write `docs/reserve-brief.md` from the brief the parent sends today, and create the parent's
  state file outside the repository, indexed where the parent reads it first.

## 0.9.0 (2026.11.17)

The daily health pass also says who uses the app, and checks every scheduled job on its own.

### Changed
- `routines/daily-health.md`: new section 2b, User activity: users and new users (admin metrics
  projection), analytics sessions per day, requests, devices, builds and 5xx per day over 8 days,
  content added in 24 hours and 7 days, and the trend, telling automated runs from users.
- `routines/daily-health.md`: Cloud Scheduler is reviewed job by job (schedule, state, last
  attempt, runs over 8 days with status and latency from the request logs), and the report carries
  a table of every job; a missed run or a doubled latency is a finding.

### Upgrade
- `health-activity-and-cron` (review): the running copy of the routine. Add the
  activity section and the per-job scheduler review to the copy that runs (repository runbook or
  scheduled task prompt), with the app's content collection and date field. Check with
  `grep -c "admin-metrics/current\|Google-Cloud-Scheduler" <running copy>` (2 or more), then run the
  routine once.

## 0.8.0 (2026.11.14)

What a backend wrote several times is written once: external API clients, accent folding, page
sizes, credential vaults, nightly syncs.

### New
- `server/utils/fetch.ts`: `USER_AGENT` (the server's name for free APIs) and `fetchJson`, which
  throws on an answer that is not a success, naming the host and the status.
- `server/utils/slug.ts`: `withoutAccents` (the combining marks dropped, as `slugify` always did)
  and `foldedText` (no accents, case or surrounding space), with `slug.unit.test.ts`, whose table
  pins `slugify`'s output.
- `server/system/secret-box.ts`: `credentialsVault`, a vault for one integration's credentials,
  sealed with its own key, with `openIfReadable` for credentials whose key is gone.
- `server/utils/nightly-pass.ts`: `NIGHTLY_BUDGET_MS` and `syncEveryConnectedReader`, the
  nightly pass over connected accounts with its failure and budget logging.
- `server/domain/shared/graphql/pagination.ts`: `pageSizeOf`, a GraphQL list's page size between
  one and its ceiling.

### Changed
- `10-ios`, **Loading and failures**: a tap navigates at once, with what the list knows and a
  loader for the rest; nothing is awaited before the push.
- `09-backend`, **External APIs and shared helpers**: one client per external API under
  `server/system/<name>/`, its callers keeping their request, parsing and timeout; secrets sealed
  per integration by `credentialsVault`; nightly passes through `nightly-pass.ts`; accents folded
  by `withoutAccents`; page sizes clamped by `pageSizeOf`.
- `18-design`, **Comments on the board**, new rule 6: the parent tracks every ticket it hands to
  a child. After each of the child's turns and each message from the person, it checks the ticket
  against the child's transcript, the thread and the commits. A ticket left untouched is sent
  back to its child. A resolved thread alone proves nothing.
- `18-design`, new section **Keeping the board alive**: the session that created the board is
  never deleted (archiving is fine), its id is written next to the board link, a new board is
  created in a session kept for that purpose, and bulk session deletions skip it.
- `02-commits`, **Several sessions on one project**: only one session changes code in the main
  checkout; a second one moves into its own worktree (carrying only its own files over), and an
  orchestrating session's brief says so. The merge into `main` is part of the person's validation.
  The orchestrator then checks that the worktree and branch are gone and `main` is clean, and
  sweeps stale worktrees on each of the person's messages, removing them without asking once any
  unmerged work is saved as a patch.

### Upgrade
- Tap-to-open (review): find every navigation that awaits a request before pushing
  (`grep -rn "await" ` near `navigationDestination`/`path.append`/`NavigationLink` actions) and
  move the load into the destination page.
- Board creating session: find the session that first published the board (the earliest
  transcript in `~/.claude/projects/<project>/` that names its URL) and write its id next to the
  board link in `project-context.md`, or note that it is already gone. Check with
  `grep -n "creating session" project-context.md`.
- Board-comment workflow: add the parent's ticket check to the project's `CLAUDE.md` (the rule
  on standby sessions) and to `docs/board.md`. Check with
  `grep -n "checks that every ticket" CLAUDE.md docs/board.md`.
- Parallel sessions: replace any "work on main, never in a worktree" in the project's standby
  brief (`CLAUDE.md`, `docs/board.md`) with the one-on-main rule of `02-commits`. Check with
  `grep -n "jamais dans un worktree\|never in a worktree" CLAUDE.md docs/board.md`.
- `shared-clients` (review): copy the new helpers, pin `slugify` with a table of its current
  output before anything else, then replace the hand-written foldings, page-size clamps, vaults,
  nightly loops and duplicated API transports.

## 0.7.0 (2026.11.14)

Repositories read as one family: shared helpers instead of copies, one convention each.

### New
- `server/utils/firestore.ts`: `findDocuments` and `findDocumentsPerRequest` (documents read by
  id, each asked once, nothing read for none, the second memoized per document), `readDocuments`,
  `setInBatches` (400 writes a batch), `deleteAllOwnedBy` (an account deletion) and `compositeId`
  (a document id made of several parts, joined with `~`), with `firestore.int.test.ts`.
- `server/utils/user-documents.ts`: `oneDocumentPerUser` and `oneDocumentPerUserAndKey`, the two
  shapes most private documents take, built once for every repository that stores one; the
  second reads a legacy id as a fallback while a migration moves the documents.

### Changed
- `09-backend`, **Storage**: an absent document is `undefined` through the repositories,
  commands, queries and use cases (`null` only at the GraphQL boundary); repository functions are
  `find…`, `save…`, `remove…` unless the name is a business concept; composite ids are built by
  `compositeId`; the helpers are listed and never copied. **Architecture**: imports go through
  the `~/` alias. The `domain` skill says the same.
- The template's user repository answers `undefined` for a missing profile and reads profiles
  with `findDocuments`.

### Upgrade
- `firestore-helpers` (review): copy the new helpers and replace the hand-written reads by id,
  account deletions and batch loops; fold twin repositories into one implementation.
- `repository-conventions` (review): `undefined` for an absent document, `find`/`save`/`remove`
  names, `~/` imports.
- `composite-ids` (review): build composite ids with `compositeId` and move the stored documents
  with a data migration, reading the legacy id until it has run in production.

## 0.6.0 (2026.11.14)

A bug fix looks for the same cause elsewhere.

### New
- `01-workflow`, **Fixing a bug: look for it elsewhere**: once a bug's cause is found, the same
  mechanism is searched across the other features, through what the feature uses and what uses
  it, and between the two sides of one piece of data (a list and its page, a client and its
  server). Every place found is fixed in the same work, and the report says where it looked.

### Changed
- `19-android`, **Android follows iOS**: `android/` is never edited during feature or fix work,
  not even to port a validated iOS change; all Android code happens at release time. Before the
  tag, the port is installed on the person's own Android phone and the release is cut only after
  they have tested and validated it there.
- `18-design`, **Comments on the board**: reserve sessions are titled `B1`, `B2`… instead of
  `Réserve board 1`, so the task after the dot fits in the sidebar (`B1 · libre`,
  `B1 · <task>`), and the parent keeps at least three of them free.

### Upgrade
- Nothing to do: the rules are synced with the package. Rename running reserves `B1`, `B2`…
  A project that restates the Android rule
  in its own `CLAUDE.md` or `docs/android-guide.md` aligns that text: no Android edit outside a
  release, and a validation on the person's phone before the tag.

## 0.5.0 (2026.11.12)

Board comments go to reserve sessions that are recycled, not archived.

### Changed
- `18-design`, **Comments on the board**: the parent keeps three idle reserve child sessions and
  sends each board comment to one by message, instead of proposing a session the person must
  start (an automated turn cannot start one). A child no longer archives itself on the final
  yes: it tells the parent it is free, and the parent clears its conversation and briefs it
  again as a reserve.

### Upgrade
- Nothing to do: the rule is synced with the package. Start the three reserves at the next
  message in a project with a design board.

## 0.4.0 (2026.11.12)

Guardrails: what the package installs, and what its templates generate, are checked by CI.

### New
- Template `test-unit` workflow and `preflight` script: `bunx stack check` runs after Biome and
  at the end of the preflight (rule `12-ci`, **Stack checks**). A file under `stack/`, the rules
  block of `CLAUDE.md`, a skill or a hook edited by hand, or not synced, fails. Intended effect:
  the Renovate pull request that bumps `@moifort/stack` is red until the upgrade routine has run
  `sync` on its branch, so a bump is never merged unsynced.
- Template `scripts/check-rules.ts`, `bun run rules:check`, in the preflight and the `unit` job:
  the rules a search settles are checked, not re-read. `flat-collections`: no subcollection under
  `server/` (`09-backend`); `warm-instance`: no `min_instance_count` or `minInstances` above
  zero (`11-ops`); `derived-data`: no `-derivedDataPath` under `/tmp` in `scripts/` or
  `package.json` (`15-tooling`). `bun scripts/check-rules.ts <name>` runs one.
- Template `biome.json`: `noConsole` on `server/`, tests excepted (`09-backend`, Observability).
- Skills `ai-calls` (the Gemini billing detail and the dated model table, from `13-ai`),
  `cold-start` (what the template does for a cold start and how to measure one, from `11-ops`)
  and `ios-simulator` (runtime downloads, a download stuck on "Preparing to download", a crash
  at boot, from `15-tooling`).
- The package's CI generates a backend and iOS project when the iOS or base templates, `src/`
  or `bin/` change, and runs its `ios:build`, `ios:test`, `ios:strings` and `ios:components`.

### Changed
- The rules every session loads are lighter (1,770 lines to 1,676): the trap stories and the long
  procedures that serve one task moved, unchanged, to skills read on demand; each rule keeps its
  normative sentence and names the skill. `07-appstore` (captures and panels, listing, first
  subscription) into `appstore`; `10-ios` (scrolling performance, screen patterns) into
  `ios-feature`; `11-ops`, `13-ai` and `15-tooling` into the new skills above. `01-workflow`
  lists every skill the package ships, by stack, and `bun run validate` checks that the
  `stack-install` skill's table of stacks names each skill the catalogue ties to a stack.

### Fixed
- Skill `ios-feature` built screenshots into a new `/tmp` path per topic, which `15-tooling`
  forbids: it now builds into the default or the worktree's fixed derived data.
- Template `scripts/check-strings.ts` compares the catalogue's content, not the order of its
  keys: a freshly generated app failed `ios:strings` because its tagline key, rendered from a
  placeholder, sorts elsewhere than the placeholder did.

### Upgrade
- `bunx stack sync`: the rules shrink and the new skills land in `.claude/skills/` (commit them
  where the project tracks that folder).

In the order `stack migrations` lists them: the checks of `flat-collections` and
`no-warm-instance` run the script that `check-rules-script` copies.

- `check-rules-script` (safe): copy `scripts/check-rules.ts`, add the `rules:check` script,
  call it in `preflight` before `stack:check` and in the `unit` job after `bunx stack check`. A
  failing `derived-data` check is fixed as the 0.2.0 migration `derived-data-reuse` says.
- `flat-collections` (review): a subcollection becomes a top-level collection keyed by `userId`,
  with a data migration. A project built from the template passes as is.
- `no-console-in-server` (review): the `noConsole` override in `biome.json`, then each
  `console.*` under `server/` becomes a `createLogger` call at the level its meaning says.
- `no-warm-instance` (safe): `min_instance_count = 0` in `infra/function.tf`, no `minInstances`
  in `nitro.config.ts`.
- `stack-check-in-ci` (safe): `stack:check` at the end of `preflight`, and `bunx stack check` in
  the `unit` job of `test-unit.yml`, after Biome.
- `scripts/check-strings.ts` (ios): nothing to do; a project's catalogue was put in order by its
  first `ios:strings --write`. Copy the template's file to get the content comparison.

## 0.3.2 (2026.11.12)

An audit of the package against itself: what the rules say and what the package ships.

### Changed
- `bun run validate`, in the package's CI, now refuses what a re-read used to catch late: a link
  or an anchor that does not resolve, a `bun run <script>` no template has, a `stack <command>`
  the CLI lacks (unless the file says "Not shipped yet"), a migration absent from its version's
  section here, sections out of order, a catalogue entry without its file, and a project name in
  anything a project receives, hooks and templates included.

### Fixed
- Routine `stack-upgrade` takes the major dependency pull requests: it listed only the `stack`
  label, so the `major` ones were never found. It works in the task's cloned repositories, as a
  cloud routine does, no longer under the machine's code folder and `/tmp`.
- Rules that described what is not built now say so, with what is done meanwhile: `bootstrap`,
  `teardown` and `infra/org/` (`14-infra`, the `stack-install` skill), the `PolyformsUI` Swift
  package (`10-ios`, which now lists the components the template really seeds), the `pages`
  workflow and `storage.tf` (`12-ci`, `14-infra`), the Android app and its workflows
  (`19-android`).
- Rules that contradicted the templates: the build number is the commit count, not the run
  number (`05-release`, `12-ci`); the iOS unit tests run in `build-ios` before a release, not on
  every push (`10-ios`); `sync` renders the routines into `stack/routines/` (`16-routines`); no
  derived data under `/tmp` to delete after a push (`04-push`); template paths (`12-ci`,
  `14-infra`); `ios-upload` in the workflows table.
- No project name left in the rules, the migrations and the templates; the push hook's comment
  and message are in English; the `stack-install` skill lists the `android` stack and says
  `init` stops on a missing placeholder instead of asking.
- Routine `daily-health` is a desktop task: it reads production through the observer `gcloud`
  configuration, which only the machine holds. It was declared `cloud` (`16-routines`).
- Renovate runs with the `RENOVATE_TOKEN` repository secret, as its workflow always did;
  `14-infra` described a GitHub App.

- The `stack-install` skill says what each stack brings (rules, routines, skills, templates),
  and that `paid`, `admin` and `e2e` select nothing yet; the validation keeps its table in step
  with the catalogue.
- Rule `09-backend` promised a migration from `export namespace` blocks to modules imported
  with `import * as`, and none existed: it ships now.

### Upgrade
- `namespace-to-module-imports` (review, backend): every `export namespace Name { … }` becomes
  bare exports, every importer `import * as Name`, test mocks and dynamic imports included,
  one domain per commit; then Biome's `noNamespace` is turned on.
- `bunx stack sync`, then update the `stack-upgrade` scheduled task from
  `stack/routines/stack-upgrade.md`.
- Machine: `daily-health` runs as a desktop scheduled task; a cloud task created for it is
  deleted.
- `.github/workflows/renovate.yml` and `nitro.config.ts` changed in a comment only: nothing to
  copy.

## 0.3.1 (2026.11.12)

Security fixes merged by Renovate.

### New
- Rule `11-ops`, **Dependencies**: Dependabot alerts on, Dependabot security updates off;
  Renovate opens and merges the security fixes, and its token must read the alerts.
- Template `renovate.json`: `vulnerabilityAlerts` labels its pull requests `security`.

### Changed
- Rule `14-infra`: `infra/org/` turns Dependabot alerts on for the repository.

### Upgrade
- Turn Dependabot alerts on: `gh api -X PUT repos/<owner>/<repo>/vulnerability-alerts`; then
  `gh api -i repos/<owner>/<repo>/vulnerability-alerts` answers `204`. Leave Dependabot
  security updates off: `gh api repos/<owner>/<repo> --jq
  .security_and_analysis.dependabot_security_updates.status` says `disabled`.
- In `renovate.json`, before `lockFileMaintenance`, add
  `"vulnerabilityAlerts": { "labels": ["dependencies", "security"] }`.
- Check that Renovate's token reads the alerts: a classic token with `repo`, a fine-grained
  token or a GitHub App with **Dependabot alerts: read**.

## 0.3.0 (2026.11.12)

Harvested from Shiori: reading a slow screen, and keeping it fast.

### New
- Rule `09-backend`, **Read models**: a screen drawn from a whole library and its shared
  documents is kept as one document per reader, gzipped, with its freshness fields; a per-reader
  stamp, written by a GraphQL plugin after every mutation and by the scheduled writers, says when
  it went stale; the hourly route rewrites the stale ones of active readers.
- Rule `09-backend`, **Observability**: the `operation served` line the GraphQL plugin already
  logs for each operation (duration and Firestore reads), and how to rank operations with it
  before reading code.
- Routine `daily-health`: ranks GraphQL operations by latency and reads, and checks that the
  passes keeping shared documents fresh actually refresh them, not only that they answer 200.
- Template `server/test/fake-firestore.ts`: `select` on a query, returning only the fields named.

### Upgrade
Run `bunx stack sync`. Nothing else to do: the read model is a pattern applied screen by screen,
when the operation log shows one above about a hundred reads or a second at p50. A project whose
`server/test/fake-firestore.ts` diverged from the template adds `select` by hand (the
`FakeQuery` and `FakeCollection` types, the `fields` of the query state, and the projection of
`data()` in `get`).

## 0.2.1 (2026.11.12)

### Fixed
- `sync` writes the hooks executable. They were written without the execute bit, so the
  `PostToolUse` hook it registers failed on every Bash call of a session.
- The `stack-install` skill no longer runs `init` in an existing app, which added the template's
  app skeleton beside the real one: it writes `stack.config.json`, syncs, keeps `.claude/skills`,
  `.claude/hooks` and `.claude/settings.json` tracked, replaces the project's own copy of the
  method, then applies the migrations batch by batch.

### Upgrade
- `bunx stack sync`: it sets the execute bit on `.claude/hooks/*.sh`. Commit `.claude/hooks/`
  if the project tracks it.

## 0.2.0 (2026.11.12)

Harvested from Shiori, three weeks after 0.1.

### New
- Rule `18-design`: the design board kept in sync with the app, the prototyping zone, variants,
  one child session per board comment (resolved once handled, validated in the child), mockups
  (scroll to the change, working variant on top, change only what is asked, 512 KB), concept
  icons picked from numbered library boards.
- Rule `19-android` and the `android` stack: the Android app mirrors iOS file by file and
  catches up before every release; one GraphQL contract; strings from the iOS catalogue.
- Android components follow atomic design, stay pure and carry a `@Preview`, checked by
  `templates/android/scripts/check-android-components.ts` in `build-android`.
- A UI change is validated twice, board then app (`01-workflow`); iteration rounds on one piece
  of UI are one commit (`02-commits`); short labels, no tag for the app's own language
  (`08-copy`); empty states, blur never darken, no `Menu` in a `GlassEffectContainer`, and a
  scrolling performance section (`10-ios`); the cold start measured and cut (`11-ops`).
- Routine `ios-disk-cleanup`: weekly, on the machine.
- Templates: `server/system/boot-marks.ts`, `server/utils/nightly-pass.ts`,
  `scripts/stable-mtimes.py`, `memoizedManyPerRequest` in the request cache.

### Changed
- Deploy calls the three test workflows and waits for them: nothing reaches production on red
  tests. The test workflows no longer run on their own on `main`.
- The iOS app builds at release (`release-ios` calls `build-ios` and stops on its failure), no
  longer on every push; `build-ios` restores warm Swift packages and derived data. Rule `12-ci`
  drops "one build per commit".
- The backend bundles its dependencies (Firebase, gRPC, Sentry excepted), talks REST to
  Firestore, skips Sentry's module loader hook, and serves sixteen requests per instance on 1 GiB.
- Simulators are booted through the Claude app's simulator tool or Simulator.app, never
  `simctl boot` alone, and shut down at the first crash; derived data is never a fresh path per
  build (`15-tooling`, `10-ios`, `01-workflow`).
- Biome 2.6.6, Markdown and YAML left unformatted; `bun test`, `tsc` and Biome skip `build/`
  and `.claude/` (the worktrees of parallel sessions).
- A change to how projects are built goes into this package first, with its Upgrade steps
  (`00-collaboration`).

### Upgrade
Run `bunx stack sync`, then each migration, in this order:
- `local-checks-skip-worktrees` (safe): `bunfig.toml`, `tsconfig.json`, `biome.json`, Biome 2.6.6.
- `derived-data-reuse` (safe, ios): no `-derivedDataPath` under `/tmp` in the scripts.
- `deploy-waits-on-tests` (review, backend): `test-*.yml` become `workflow_call`, `deploy.yml`
  needs them, its concurrency moves onto the job.
- `ios-build-at-release` (review, ios): `build-ios.yml` replaced, `release-ios.yml` gains
  `ios-checks`, `scripts/stable-mtimes.py` added.
- `cold-start` (review, backend): `boot-marks.ts`, the two plugins, `firebase.ts`,
  `nitro.config.ts`, `infra/function.tf`; build and run the bundle locally before pushing.
- `request-cache-scopes` (review, backend): `request-cache.ts` and its test, `nightly-pass.ts`,
  `fake-firestore.ts`.
- `android-components-previewed` (review, android): the components check, a preview surface,
  a `@Preview` in every component file, the check in `build-android.yml`.
- Machine: install the `ios-disk-cleanup` routine (desktop scheduled task, Mondays 10:00).

## 0.1.2 (2026.10.24)

### Fixed
- `bunx @moifort/stack` runs again. The CLI resolved its modules through a path alias only the
  repository's `tsconfig.json` declares, and npm does not ship that file, so every command of
  0.1.1 failed with "Cannot find module '~/config'". A test now runs the CLI from the packed
  package.
- A project generated with the ios stack passes `bun run lint` right after `init`, whatever the
  app is called: `scripts/apollo-codegen.ts` and `scripts/check-strings.ts` no longer spell the
  name inline.
- `bun run ios:build` succeeds on a fresh project: `scripts/apollo-codegen.ts` exports
  `shared/schema.graphql` when it is missing instead of failing on a schema it cannot find.
- The release tag and the GitHub release keep their `### New`, `### Fixed`, `### Upgrade`
  headings: git dropped them as comment lines when it wrote the tag message.

### Upgrade
- Nothing to do. A project generated with 0.1.1 got past these steps with `bun run lint:fix`
  and `bun run generate`, and its committed schema keeps its iOS build working.

## 0.1.1 (2026.10.21)

### Fixed
- `init` writes the project's `.gitignore` again. npm leaves every `.gitignore` out of a
  published package, so 0.1.0 generated projects without one; the template now ships it as
  `gitignore` and `init` renames it.

### Upgrade
- Nothing to do. A project generated with 0.1.0 copies `.gitignore` from the template by hand.

## 0.1.0 (2026.10.21)

### New
- Rules `00` to `17`, harvested from Shiori: collaboration, workflow, commits, review, push,
  release, changelog, App Store, copy, backend, iOS, operations, CI, AI, infrastructure,
  tooling, routines, landing page.
- Routines: Sentry autofix, daily health, upgrades, deprecations.
- Skills: `domain`, `graphql`, `ios-feature`, `appstore`, `stack-install`, `stack-upgrade`.
- Templates: base, backend (Nitro, Firestore, GraphQL, Terraform, workflows), iOS (SwiftUI app
  generated by XcodeGen, workflows, fastlane).
- CLI: `init`, `sync`, `check`, `migrations`, `placeholders`.

### Upgrade
- First version: install with `bunx @moifort/stack init --stacks <stacks>`.
