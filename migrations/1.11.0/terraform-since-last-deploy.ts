import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/deploy.yml'
const RUNS = 'actions/workflows/deploy.yml/runs'

const problem = (source: string): string | undefined => {
  const { permissions } = Bun.YAML.parse(source) as { permissions?: Record<string, string> }
  if (/^[^#\n]*github\.event\.before/m.test(source))
    return 'Terraform is decided against the push before'
  if (!new RegExp(`^[^#\\n]*${RUNS}`, 'm').test(source))
    return 'the last successful Deploy is not read'
  if (permissions?.actions !== 'read') return 'no permission to read the runs (actions: read)'
}

/** What the workflow shipped until now says, and what it says today. */
const CHANGES: [string, string][] = [
  [
    '  id-token: write   # required for Workload Identity Federation\n',
    `  id-token: write   # required for Workload Identity Federation
  actions: read     # finds the last successful Deploy, to decide whether Terraform applies
`,
  ],
  [
    '      - name: Decide whether Terraform applies\n',
    `      # Compared with what production holds, the last successful Deploy, not with the push
      # before this one: that one may have been cancelled or have failed, and its index or
      # its variable would never be applied. Any doubt applies.
      - name: Decide whether Terraform applies
`,
  ],
  [
    '          BEFORE: ${{ github.event.before }}\n        run: |\n          set -euo pipefail\n',
    `          GH_TOKEN: \${{ github.token }}
        run: |
          set -euo pipefail
          # The one that started last: a rerun of an older commit is what production holds.
          base=$(gh api "repos/$GITHUB_REPOSITORY/${RUNS}?branch=main&status=success&per_page=50" \\
            --jq '[.workflow_runs[] | select(.event != "pull_request")] | max_by(.run_started_at) | .head_sha // empty') || base=""
          echo "Last successful Deploy: \${base:-none found}"
`,
  ],
  ['[ -z "${BEFORE//0/}" ]', '[ -z "$base" ]'],
  ['git cat-file -e "${BEFORE}^{commit}"', 'git cat-file -e "${base}^{commit}"'],
  [
    `          elif git diff --name-only "$BEFORE" "$GITHUB_SHA" \\
            | grep -qE '^(infra/|firestore\\.(rules|indexes\\.json)$|\\.github/workflows/deploy\\.yml$)'; then
`,
    `          elif ! git diff --quiet "$base" "$GITHUB_SHA" -- \\
            infra firestore.rules firestore.indexes.json .github/workflows/deploy.yml; then
`,
  ],
]

/** Prose the project may have reworded: replaced where it stands, never required. */
const COMMENT: [string, string] = [
  `A push that leaves infra/,
# the Firestore rules and this workflow alone only rolls the new image out; the
# others, a manual run and a staging deploy also apply Terraform.
`,
  `When infra/, the Firestore
# rules and this workflow are those of the last successful Deploy, a push only rolls
# the new image out; the others, a manual run and a staging deploy also apply Terraform.
`,
]

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!existsSync(file)) return
  const source = readFileSync(file, 'utf8')
  // A workflow that applies Terraform on every push has nothing to decide.
  if (!source.includes('need_tf')) return
  const found = problem(source)
  if (!found) return
  if (check) throw Error(`${path}: ${found}`)
  let upgraded = source
  for (const [before, after] of CHANGES) {
    if (upgraded.split(before).length !== 2)
      throw Error(`Review ${path} manually, it differs from the package's: ${found}`)
    upgraded = upgraded.replace(before, () => after)
  }
  const still = problem(upgraded)
  if (still) throw Error(`Review ${path} manually, another step differs: ${still}`)
  writeFileSync(file, upgraded.replace(COMMENT[0], COMMENT[1]))
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
