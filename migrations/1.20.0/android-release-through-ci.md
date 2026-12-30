---
id: android-release-through-ci
risk: review
stacks: [android]
rule: rules/19-android.md#google-play
check: "test -f scripts/play-release.ts && test -f scripts/play-listing.ts && ! grep -q '{{' scripts/play-release.ts && grep -q 'play-release.ts' .github/workflows/release-android.yml && grep -q 'environment: google-play' .github/workflows/release-android.yml && ! grep -q 'upload-google-play' .github/workflows/release-android.yml"
---

The tag `v<version>` releases both stores. Until now the Android half stopped at the internal track, then
someone promoted it and edited the store page by hand. The action it used also cancelled the review under way
each time it sent a build, a testing one included.

1. **The listing in the repository**, exactly as Play Console shows it today, or the next release overwrites it:
   `infra/play/listings/<locale>/{title,short_description,full_description}.txt`, `infra/play/graphics/icon-512.png`,
   `infra/play/graphics/feature-graphic-<locale>.png` and `infra/play/graphics/<locale>/phone/*.png`. PNG without an
   alpha channel, the icon apart: `play-listing.ts` refuses the others.
2. **`scripts/play-release.ts` and `scripts/play-listing.ts`**: copy the templates, with the app's package name.
   They need `google-auth-library`: `bun add -d google-auth-library` where the project does not have it.
3. **`release-android.yml`**: from the template, `bun install`, the track of a tag (`production`), the choices of a
   manual run (testing tracks alone), « Sign in to Google Play » and « Release on Google Play » in place of the
   upload action. A tag is recognised by the event (`push`), never by the ref: a manual run started from a tag must
   not reach production. A project that signs in through Workload Identity Federation keeps its own sign-in step.
4. **The GitHub environment `google-play`**, before the rights below: whoever runs a workflow with the account's
   key can now release. Create it open to `main` and the tags `v*` and `android-v*` alone (`gh api -X PUT
   repos/<owner>/<repo>/environments/google-play` with `deployment_branch_policy.custom_branch_policies`, then one
   `deployment-branch-policies` entry each). `PLAY_SERVICE_ACCOUNT_JSON` moves into it (`gh secret set --env
   google-play`) and the repository secret is deleted.
5. **The rights of the account**, in Play Console > Users and permissions, on this app alone: release to production,
   manage the store presence. It is an access change: ask the person first.
6. **`PLAY_RELEASE_STATUS`** is `completed` once the app's first release is on sale, and unset before: the workflow
   refuses a tag until then.

Verify with a manual run of Release Android to `internal`, once no review is under way: it has Play check the listing
without changing the store page.
