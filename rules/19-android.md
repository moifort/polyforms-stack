# Android

Applies to a project with an Android app. The Android app is a mirror of the iOS app: iOS is
where a feature is designed, built and validated; Android follows.

## Android follows iOS, and catches up every night and before every release

- `android/` is never where a feature starts, and never edited during feature or fix work: no
  Kotlin port, no string regeneration, even when the iOS change is validated. Android code is
  written by the nightly `android-catch-up` routine (where the project runs one), and at release
  time, nowhere else. Building Android to check that a shared `.graphql` edit still compiles is
  allowed; changing `android/` to make it compile waits for the catch-up or the release.
- The nightly catch-up ports the iOS commits of `main` since its last pass into one pull request,
  lets CI build, lint and test it, and merges it once every check is green. It shortens the
  release port; it does not replace the person's test on their phone.
- When a release is asked for, before tagging `v<version>`: list the iOS commits since the previous
  release (`git log <previous tag>..HEAD -- ios shared`), port each one the catch-up has not to the Kotlin file of the
  same name, regenerate the strings, build and test Android, capture the changed screens on the
  emulator, then install the build on the person's own Android phone and wait for them to test it
  and validate. Only after that yes are both releases cut with the same version, by the one tag
  `v<version>` ([05-release.md](05-release.md)). No release is cut while Android lags or is unvalidated.
- **The store release routine** ([16-routines.md](16-routines.md)) ships both platforms without the test on the person's
  phone, which they lifted for it alone: the port must be complete, its checks and its journeys green. An Android
  that is late holds iOS for three days at most, then follows with `android-v<version>`.
- **While the Play store is not open** (its documents not yet filed), a release is iOS alone,
  tagged `ios-v<version>`: the Android catch-up is still checked complete and its checks green,
  but there is no phone test and no Play upload.
- The project's `docs/android-guide.md` holds the mapping table and the stack versions.

## The mirror

- Every Swift file has a Kotlin file of the same name in the same place
  (`ios/<App>/Features/Book/BookScreen.swift` → `android/…/features/book/BookScreen.kt`). Porting
  a diff is reading the Swift file and editing the Kotlin file of the same name.
- The iOS one rule holds: a composable is pure (renders from values) or connected (the
  `…Screen` that owns its view model).
- A `{Domain}Client` struct of closures becomes an interface with a `live` implementation; an
  `@Observable` view model a class of `mutableStateOf` fields with suspend actions; the data
  change notice a `SharedFlow`.
- Android conventions win only where the platform imposes them: the back gesture, system bars,
  the share sheet, permissions, date pickers.
- **A port is checked on the final state of both files, never on the diff alone**: the order of the
  sections, the labels and the conditions of the Swift screen, then of the Kotlin one. A commit that
  adds a header and swaps two rails otherwise arrives half ported. A difference wanted on Android is
  written in `docs/android-guide.md`, or a later port "corrects" it.
- What iOS promises on a slow call and at sign-out holds here
  ([10-ios.md](10-ios.md#signing-out-leaves-nothing-of-the-account)): a gesture made during the wait
  stays, and signing out cancels the reminders, the `AlarmManager` alarms and the widgets of the
  account, which a reboot must not bring back.
- **A late answer never writes back the snapshots of the account that left** ([10-ios.md](10-ios.md#snapshots)):
  they are written from a scope that belongs to the account, taken before the request and cancelled before the
  folder is cleared. The write asks whether that scope is still active under the lock the clearing takes.
- **A failed read is unknown, never an absence** ([10-ios.md](10-ios.md#loading-and-failures)): a
  `runCatching { … }.getOrNull()` whose result is kept, or chooses the screen, gives the failure its own state
  and asks again.

- **The first frame reads and decodes no picture from disk** ([10-ios.md](10-ios.md#snapshots)): no
  `BitmapFactory.decode…` nor file read in a composable, a `remember` or the `init` of a view model.
  The port checks it on its own: both apps once had the same fault, copied with the screen.
  `StrictMode` (`detectDiskReads`), on in debug, stays silent when the screen opens.

## Receivers and alerts

- **A `BroadcastReceiver` tests `intent.action` in `onReceive` itself**, which Android Lint asks
  for, and its list names the app's own actions beside the system's: a filter written for Lint once
  dropped the app's alarm without a word. Its unit test sends each system action, each action the
  app emits and an unknown one.
- **An alert repeats its kind and its text in `data`**, beside the link. With the app closed,
  Android draws `notification` itself and hands the activity `data` alone: without them the app
  cannot open on what the alert announced. Nothing the alert does not already show, under FCM's
  4 KB. A server test reads `data.kind` and `data.body`.

- **The FCM token is sent again at each change of account**, not only in `onNewToken`, which a sign-in does
  not call ([10-ios.md](10-ios.md#signing-out-leaves-nothing-of-the-account)).
- **A notification's tag names an object, never a kind**, for the alerts the app draws itself in the
  foreground as for those of the server ([09-backend.md](09-backend.md#scheduled-routes)): Android
  replaces the unread alert that has the same tag.
- **The launch intent is an arrival only when `savedInstanceState` is null.** After a rotation or a
  restored process, `onCreate` receives the same intent again and would reopen the page the person
  left. `onNewIntent` is always an arrival. A flow that carries the route (`replay = 1`) is emptied
  once its value is taken, or it replays it to the next collector: a unit test takes a value, then
  collects again and receives nothing. What must survive the rotation (a shared photo being read)
  lives in a `ViewModel` or a saved state, never in that flow alone.

## Permissions

**A refused permission is asked again, or opens the settings, and a pure function decides which.**
After two refusals Android draws no dialog any more: a button that only asks does nothing. The function
takes the answer to the request, with `shouldShowRequestPermissionRationale` read before and after it:

- never asked: ask. The rationale is false there too, so nothing is concluded without an answer;
- refused, the rationale true after: ask again;
- refused, the rationale true before and false after: refused for good, open the app's settings;
- refused, false both times: a dialog closed without a choice, or a refusal made for good in an earlier
  launch. In doubt, ask again; the same answer a second time in a row opens the settings.

The screen carries the answer out and reads the permission again when it resumes. Three unit tests, run
by `build-android`: never asked asks, refused once asks again, refused for good opens the settings.

## Components

As on iOS ([10-ios.md](10-ios.md)):

- `shared/components/{atoms,molecules,organisms,styles}`, and in each feature
  `components/{molecules,organisms,pages}`, beside the connected `…Screen`, view model and client.
- Everything under a `components/` folder is pure: it never calls the GraphQL client or a
  client's `live`, holds no view model, never listens to or posts change notices, never reads
  the application context or a singleton such as the push registrar.
- Every file declaring a composable ends with a `@Preview`, drawn inside one shared preview
  surface (the theme, a navigator, the grouped background) from the debug fixtures, never from
  the server. A file holding several composables previews them together.
- `scripts/check-android-components.ts` enforces both rules, and the next one; `build-android` runs it
  before Gradle.
- **Every SF Symbol the app names has its Android icon.** The table that translates the names (a
  `*Symbols.kt` file, or several) has a default case, an empty circle or a crash, that neither the
  compiler nor a test sees. The same script reads every table of the project, then the literal names of the
  code, and fails on one that is in no table, with its file. A project without a table is skipped. A
  dotted text that is no symbol says so on its line (`// not a symbol`). **A name built at run time is not
  seen**: its cases are looked at on the screen.
- **A button with an icon alone has a `contentDescription`** on the node, as iOS labels it:
  `onClickLabel` alone names the action and not the button, for TalkBack and for the tests. One that
  already shows a text gets none, or it is read twice.
- **Rows whose labels look alike carry a `testTag`**, on a group with
  `testTagsAsResourceId = true`: without it the tag stays invisible to the end-to-end tests.

## One API contract

- Apollo Kotlin generates from the iOS operation documents (`ios/<App>/**/*.graphql`) and
  `shared/schema.graphql`; only Android-only operations live under `android/app/src/main/graphql/`.
  Moving a fragment between iOS files breaks Android: build Android after any `.graphql` edit.
- **The generated code gets its own Gradle module only when a before and after proves it.** Once generating
  and compiling the Apollo code costs more than 60 s on a pull request that changes one `.kt` file (read in
  `./gradlew --profile`, not guessed from the number of operations), try a `:graphql` module (`kotlin-jvm`,
  same `packageName`) on a branch: it stays in the build cache while `:app` changes. Keep it only if the whole
  of `build-android` loses more than 60 s, and write the result either way, so that it is not measured again:
  Android Lint or the release build may set the duration, and the module then gains nothing. Under 60 s, it is
  one module more for nothing.
- The `/app-config` route carries an Android update floor and store link next to the iOS ones.

## Copy

Strings come from the iOS catalogue: a script writes `assets/strings.json`, looked up by the
source-language key. The few sentences only Android says (Google where iOS says Apple, Play where
it says the App Store) live in a hand-kept file beside it.

**A text iOS shows and Android does not is looked for, whatever the parity table says.** `bun
scripts/port-texts.ts` lists the catalogue keys the Swift code shows and the Kotlin code never names, with
their Swift files. Most differences are wanted: each goes to `android/texts-not-ported.json` with its
reason (`{ "Sign in with Apple": "Google is the only sign-in" }`), and what is left is a port
forgotten. It only reports, and sees neither a drawing nor a behaviour that differs.

## Tooling

- JDK 25 (`JAVA_HOME=$(brew --prefix openjdk@25)/libexec/openjdk.jdk/Contents/Home`), one
  emulator created once and reused, like the iOS simulator. The workflows (`java-version`) and
  `jvmToolchain` say the same number, and `renovate.json` holds `java-jdk` to it: moving to another JDK is
  one change of all of them. The Renovate rule names the workflows that run Gradle (`matchFileNames`), a new
  one included: another workflow, such as the emulators of the end-to-end suite, follows its own JDK.
- Sign-in is Google only on Android; `bun lint` and `bun fmt` stay off `android/`.
- A debug build opens a page from its fixtures through an intent extra, as the iOS harness does
  with a launch argument: screenshots never wait on a sign-in.
- CI: `build-android` on every change under `android/` or to the shared GraphQL documents
  (components check, Android Lint, unit tests, debug build); `release-android` on the release
  tag `v<version>`, to Play's production, runs the same lint and tests first. It refuses a release
  whose Sentry DSN is unset, as iOS does: the app falls back on an empty one and would report nothing
  without a word. It also sends the R8 mapping to the Sentry project `<app>-android`, under an id the
  bundle carries in its manifest (`io.sentry.proguard-uuid`): without it a crash reads as `a.b.c`. The
  variable the workflow passes is the one the Gradle file reads. Debug builds and
  pull requests, which have no secret, are not concerned.
- The `android` stack ships the components check, `play-release.ts` with `play-listing.ts`, and `release-android.yml`. The app, its
  Gradle setup and `build-android` are written in the project. The release workflow expects the
  Gradle file to read `-PversionName` / `-PversionCode`, and the upload key from the environment
  (`UPLOAD_KEYSTORE`, `UPLOAD_KEYSTORE_PASSWORD`, `UPLOAD_KEY_ALIAS`, `UPLOAD_KEY_PASSWORD`).

## Lint

- Android Lint is the Android linter: `./gradlew :app:lintDebug` runs before every commit that
  touches `android/`, beside the unit tests, and in `build-android` and `release-android`. An
  error fails the build (`abortOnError`, the default); a lint error is never discovered from a
  red pipeline, nor left undiscovered because no pipeline runs lint.
- No baseline file: a baseline hides the errors it records, and they are never fixed. An error
  is fixed at its cause.
- A check that is wrong for the project is disabled alone, in `lint { disable += "<Id>" }` of
  `app/build.gradle.kts`, each with a comment saying why. Never `abortOnError = false`, never
  `checkReleaseBuilds = false`, never a blanket `ignoreWarnings`.

## Google Play

- Publish under an **organisation** account (D-U-N-S, free): a personal account created after
  2023-11-13 cannot reach production before a closed test with 12 testers opted in for 14 days
  in a row, and shows its owner's home address once the app sells anything.
- Play App Signing holds the app signing key; the upload key is generated on the machine, kept
  out of git, and reaches CI as base64 in a secret. The SHA-1 and SHA-256 of the debug, upload
  and Play signing keys go to Firebase (Google sign-in) and to the App Links `assetlinks.json`.
- **A release goes through CI alone, as on iOS.** The tag `v<version>` sends the bundle and the store
  listing to production in one Play edit, committed once: both reach the store or neither does. Google
  reviews, then publishes by itself. Play cannot go back to an earlier version, so the test on the
  person's phone comes before the tag. A manual run only reaches a testing track.
- The listing lives in `infra/play/`: `listings/<locale>/{title,short_description,full_description}.txt`,
  `graphics/icon-512.png`, `graphics/feature-graphic-<locale>.png`, `graphics/<locale>/phone/*.png` (2 to 8, in
  the order of their names; PNG without an alpha channel, the icon apart). `scripts/play-release.ts` sends it:
  these texts and images replace what the Console shows. The video, the contact details, the declarations and
  the prices stay in the Console.
- **A release never cancels a review.** By default the Play API drops the review under way when an edit is
  committed, a build for a testing track included: `play-release.ts` commits with `ERROR_IF_IN_REVIEW` and fails
  instead. A `v*` tag sends nothing when Google already has the version, so it can be posted again for the
  other store; `android-v*` ships Android alone, and sends it again after a refusal. `r0adkll/upload-google-play` can do neither: never use it.
- The account of the workflow has, on this app alone, the rights to release to production, to release to
  testing tracks and to manage the store presence. Only a job of the GitHub environment `google-play` signs in
  as it, and that environment is open to `main` and the release tags alone. Whoever can push a `v*` tag can
  release.
- The first release of an app is sent by hand in the Console, and Play takes only drafts until it is on
  sale. The repository variable `PLAY_RELEASE_STATUS` is then set to `completed`; a tag is
  refused before.
- Subscriptions go through Play Billing; the server verifies a purchase token with the Play
  Developer API and records which store sold the entitlement, shared with iOS.
