# @moifort/stack

How Polyforms apps are built, as one versioned package: the rules Claude follows on every
project, the skills and routines it runs, and the templates a new app starts from. A Firebase
backend in TypeScript, a SwiftUI app, Terraform, GitHub Actions, Sentry.

## Start an app

1. `mkdir <app> && cd <app> && git init`
2. `bunx @moifort/stack init --stacks backend,ios`
3. `bun install && bun run preflight`
4. With the ios stack: `bun run ios:build` (it exports the GraphQL schema the first time)

## Keep an app up to date

Renovate produces a nightly [read-only inventory](rules/12-ci.md#renovate-inventory).
Upgrade agents review it, open a pull request, sync the package and apply migrations from
[CHANGELOG.md](CHANGELOG.md).

## What is inside

| Folder | What |
|---|---|
| `rules/` | The rules, imported by each project's `CLAUDE.md` through `stack/rules/` |
| `skills/` | The long forms, copied into `.claude/skills/` |
| `routines/` | The scheduled Claude tasks |
| `templates/` | What `init` writes into a new project, per stack |
| `migrations/` | What to change in a project when a version changes a rule |

## Adopt and upgrade

On an existing project, install the exact package as a development dependency, configure
the applicable stacks and placeholders, then use `bunx stack sync`. Commit the generated
inventory and the AGENTS.md, GEMINI.md and .agents/skills links with their targets. Keep
product constraints outside the shared block. Verify a clean checkout with `bunx stack check`.
`bunx stack doctor` checks the compiled image, the local service timeout and, in an iOS project, the
`ios:strings` command. Review the
diff after `bunx stack doctor --fix`. Review all intermediate release notes and migrations.

An installation operated by a private supervisor opts in via `bunx stack ops register production`
(or development or maintenance). This also disables immediate Renovate merges for version
updates that need analysis. New projects start in development. Only an authorised owner can
enable scheduling on a host. Set ops.enabled to false to opt out. Task overrides use the
task name with enabled or a local 24-hour time. No provider credentials belong in this file.
