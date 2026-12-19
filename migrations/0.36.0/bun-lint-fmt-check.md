---
id: bun-lint-fmt-check
risk: review
stacks: [backend]
rule: rules/15-tooling.md#runtime
check: "test -f .bun-version && ! grep -rq 'bun-version: ' .github/workflows && test ! -f biome.json && grep -q '^\\[lint\\]' bunfig.toml && grep -q '^\\[fmt\\]' bunfig.toml && ! grep -q biome package.json && bun lint --no-script && bun fmt --check -u --no-script && bun check --no-script"
---

**What changes.** Bun 1.5 type checks, lints and formats on its own: `bun check` replaces `tsc`,
`bun lint` and `bun fmt` replace Biome, configured in `bunfig.toml`. Nothing else is installed.
On a 300-file backend, the lint and format pass went from about 190 ms to 55 ms and the type check from
about 550 ms to 170 ms. `bun lint` runs ESLint's and typescript-eslint's recommended rules, which
find what Biome did not: a `.resolves` assertion left without `await`, which Bun 1.5 no longer
waits for, passes whatever the promise does.

It is `review` because the new rules may report code Biome accepted, and the formatter reflows
some lines (GraphQL in template literals, the order of named imports).

**Steps.**

1. `bun upgrade` to Bun 1.5 or later on the machine, and write that version alone in
   `.bun-version` at the root. In `.github/workflows/`, every `oven-sh/setup-bun@v2` step gets
   `with: bun-version-file: .bun-version`, replacing any `bun-version:` pin (one held at 1.4.5
   because Bun 1.5 broke the feature tests is released by step 1b). Renovate's `bun-version`
   manager bumps the file.
1b. Every `bun test` (the `test*` scripts of `package.json`, the three test workflows,
   `scripts/pre-push.sh`) takes `--isolate`: Bun 1.5's `mock.module` otherwise re-evaluates
   domain modules across files and Pothos refuses the second schema (`Duplicate typename`).
2. `bunfig.toml`: append the `[lint]`, `[lint.rules]`, `[[lint.overrides]]`, `[fmt]` and
   `[[fmt.overrides]]` sections of `node_modules/@moifort/stack/templates/base/bunfig.toml`. Carry
   over every exclusion of the project's `biome.json` (`files.includes` entries starting with `!`)
   into both `ignorePatterns`, with a trailing `/` for a folder.
3. Delete `biome.json` (and `.idea/biome.xml` if it is tracked). In `package.json`, remove
   `@biomejs/biome`, set `@types/bun` and `bun-types` to the installed Bun version, and set:
   - `typecheck`: `bunx nitro prepare && bun check --no-script`
   - `lint`: `bun lint --no-script && bun fmt --check -u --no-script`
   - `lint:fix`: `bun lint --no-script --fix && bun fmt -u --no-script`
4. `.github/workflows/test-unit.yml`, job `unit`: replace `bun tsc --noEmit` and
   `bunx biome check` with `bun check --no-script`, `bun lint --no-script` and
   `bun fmt --check -u --no-script`. `scripts/pre-push.sh`: `bunx tsc --noEmit` becomes
   `bun check --no-script`, `bunx biome check` becomes `bun run lint`.
5. Comments: replace each `biome-ignore` with the matching `eslint-disable-next-line` only if
   `bun lint` still reports the line, otherwise delete it. In `server/plugins/00-sentry.ts`,
   replace the `biome-ignore-all assist/source/organizeImports` line with a plain comment (the
   `[[fmt.overrides]]` keeps the import order). In `scripts/check-rules.ts`, the header names
   `bun lint` (`no-console`, in bunfig.toml) instead of Biome.
6. `bun run lint:fix`, then `bun lint --no-script` until it is clean. Fix what it reports rather
   than silencing it: an empty `catch {}` gets a comment saying why, an `any` becomes `never` or
   the real type, an un-awaited `expect(...).resolves` gets its `await`. A project that still
   exports TypeScript namespaces sets `"@typescript-eslint/no-namespace" = "off"` with a comment
   naming the `namespace-to-module-imports` migration, until that migration has run.
7. Docs that name Biome or `tsc --noEmit` (`docs/code-style.md`, a domain checklist) name the
   `bun run lint` and `bun run typecheck` scripts instead.

**Verify.** The `check` line above, then `bun run preflight` and the three test families
separately.
