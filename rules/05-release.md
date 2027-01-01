# Release

A release is one git tag, and the tag does everything:

| Tag | Ships |
|---|---|
| `v<version>` | iOS and Android, same version and same notes. What « release » means when nothing more is said |
| `ios-v<version>` | iOS alone |
| `android-v<version>` | Android alone |

The person chooses one platform freely, not only after a run that failed. `v<version>` is refused on Android as
long as the variable `PLAY_RELEASE_STATUS` is not `completed`: until Play has the app on sale, a release is
`ios-v<version>`.

A tag covers build, upload, TestFlight and submission for iOS, the App Bundle and the store listing sent to Google
Play's review for Android. Each store publishes by itself once it accepts: nothing is promoted by hand in a console.

## The order

1. **Deprecations.** `bun run deprecations` lists the schema fields and arguments no build on
   sale for two weeks still asks for, and the build floor to set. One commit removes them and
   raises `MINIMUM_SUPPORTED_BUILD` to the proposed value, which sends older builds to the update
   screen. Never raise the floor by hand. See [11-ops.md](11-ops.md#api-evolution).
2. **Release notes** written in the source language and translated into each served language,
   version headings everywhere, see [06-changelog.md](06-changelog.md).
3. **Approval.** The notes in `{{REVIEW_LANGUAGE}}` are shown in the conversation and approved
   explicitly. Corrections are carried into every language. No push on unapproved notes. The
   release routine the person authorised ([16-routines.md](16-routines.md)) is the one exception: it
   writes and publishes them alone, through a pull request.
4. **Push of `main`**: it deploys the backend, which serves the notes to the app.
5. **Captures and store panels**, only when the person asks for them: regenerated on the
   machine, never in CI (far too slow there), committed to the repository, and uploaded by the
   release workflow from what the repository holds. See [07-appstore.md](07-appstore.md).
6. **Tag**, posted and pushed as soon as the notes are approved. Do not hold it for outside
   conditions (a CI outage, a red run): a missing run is relaunched by hand, an unposted tag
   blocks the chain. The release routine is the exception: it waits for a green `main`. Never tag before the approval of step 3, when it is asked.

## Versioning

The marketing version is manual and explicit: the one in the tag is the one in the notes. The
build number is the commit count of the built commit, never edited by hand, and is the key every
comparison uses (the build floor, the deprecation report), never the marketing version.

## End-to-end gate

A project with the `e2e` stack runs its end-to-end scenarios first, and they condition the rest:
no build nor publication if a user journey is broken. They run on the local stack
([09-backend.md](09-backend.md#end-to-end-tests-run-on-a-local-stack)), never against production, one run at a time, and never in a session on its own initiative
([01-workflow.md](01-workflow.md#no-end-to-end-run-in-a-session)). A red scenario on a posted tag is fixed, then
re-tagged; the gate is never disabled to rescue a release.

## Red pipeline on a posted tag

Fix forward and re-tag: a store that already has the version is left alone. A version Google refused is still
listed there: `android-v<version>` sends it again. When the failure was on the store
side, `gh run rerun --failed` is enough. On iOS it resubmits without rebuilding, on Android it builds again.
