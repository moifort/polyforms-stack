# @moifort/stack

The package every Polyforms app installs: rules, skills, routines, templates, CLI. The design
is [docs/superpowers/specs/2026-10-21-stack-design.md](docs/superpowers/specs/2026-10-21-stack-design.md).
The rules in `rules/` apply to work on this repository too.

## Commands

| Purpose | Command |
|---|---|
| Preflight (typecheck, lint, unit, int, content validation) | `bun run preflight` |
| Try the CLI on a scratch project | `bun bin/stack.ts init --stacks backend,ios` in an empty folder |
| Witness project (generate, install this checkout, run its preflight) | `bun run witness` |
| Dependencies of the templates behind npm (read only) | `bun run templates:updates` |
| May `origin/main` be published | `bun scripts/publishable.ts` |
| Cut a version | `bun run release <x.y.z>`, then `git push origin main v<x.y.z>` |

## A version

Every change that reaches projects is a version, written in `CHANGELOG.md` first, in
English, with its four parts: **New**, **Changed**, **Fixed**, **Upgrade** (what a project
must do, each migration with its risk, or "nothing to do"). Only the parts with content.

- A rule change that makes existing code non compliant ships a migration in
  `migrations/<version>/<id>.md` and is listed under Upgrade.
- `bun run release` refuses a version without its section or without its Upgrade part, sets
  `package.json`, commits, and creates the annotated tag whose message is the section.
- Pushing the tag publishes through GitHub Actions (npm trusted publishing, no token) and
  creates the GitHub release with the same notes.
- The supervisor's approved-changes task publishes, by the owner's standing permission: every
  morning, once `main` is green, the first section of the changelog above the published version,
  with the unpublished ones below it. A session writes its section and merges, it never cuts the
  version itself. A major version waits for the owner.
- `bun scripts/publishable.ts` says whether `origin/main` may be published: every workflow its push starts
  is green on that commit. One exception: a check cancelled on `main` without a single step run, because no
  runner took it, counts by the green run of a pull request on the same git tree, and the report names both
  runs. Another tree, a step that ran or a missing run still holds the version.
- Semver: patch for a fix or a rewording, minor for a new rule, template or migration, major
  for a change to the CLI, `stack.config.json` or the package layout.

## Checks before a version

- Before every commit: `bun run preflight`, then `bun run witness` (add `--stacks` for the
  stacks a change touches, `--keep` to look inside). The witness installs this checkout packed
  by `bun pm pack`, never `@moifort/stack` from npm: a version cut and not yet pushed is not on
  the registry, and a witness installed from it either fails to resolve the package or checks
  the templates against the published CLI instead of this one (both happened, 0.26.0 to 0.28.0).
  It lives in `build/witness`, outside git, and is deleted once it passes.
- A template changed: also run the witness's `bun run ios:build`, `ios:test`, `ios:strings` and
  `ios:components` for iOS (`bun run witness --keep`, then in `build/witness`).
- `.denylist` stays outside the published files; no project name or identifier in what a
  project receives (`rules/`, `routines/`, `skills/`, `migrations/`, `hooks/`, `templates/`).
- A rule states what exists. `bun run validate` refuses a link or anchor that does not resolve,
  a `bun run <script>` no template has, a `stack <command>` the CLI lacks, a migration absent
  from its version's changelog section, a catalogue entry without its file. Something planned
  and not built says "Not shipped yet" where it is described. A new kind of claim a rule can
  get wrong is a new check in `src/validate-content.ts`, not a re-read.
- A check that reads text, here or in a template: a test that refuses the fault, a test that accepts a
  correct neighbour, and a run over all the content, the complete templates and the witness
  ([rules/12-ci.md](rules/12-ci.md#stack-checks)). `ios:components` is not in the witness's preflight:
  run it there by hand, as CI does.

## Existing project checks

For each Docker, Bun or workflow template changed, add a line in the changelog Upgrade
section using the exact path and migration ID, e.g.
`- Upgrade check templates/backend/Dockerfile — compiled-bun`.
Include the migration and a matching test in scripts/upgrades/<id>.ts that applies the
upgrade twice on an old project and checks local settings. For a creation-only change
replace the ID with `none: <reason>`. CI checks the changed templates against the base SHA.
Run `bun scripts/upgrades/compiled-bun.ts` with the v0.40.1 tag available for the archived
Docker and Terraform sample.
