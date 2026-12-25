import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const path = '.github/workflows/build-ios.yml'
const script = 'scripts/check-tests-ran.sh'

type Job = { needs?: string | string[]; if?: string }
type Workflow = {
  on?: { workflow_dispatch?: { inputs?: Record<string, unknown> } | null }
  jobs?: Record<string, Job>
}

const problem = (root: string): string | undefined => {
  const source = readFileSync(join(root, path), 'utf8')
  const { on, jobs } = Bun.YAML.parse(source) as Workflow
  if (![jobs?.['ios-release']?.needs ?? []].flat().includes('ios'))
    return 'the ios-release job does not wait for ios'
  if (!on?.workflow_dispatch?.inputs?.release_only) return 'no release_only input on a manual run'
  if (!new RegExp(`^[^#\\n]*${script}`, 'm').test(source) || !existsSync(join(root, script)))
    return `the unit tests are not counted by ${script}`
}

/** What the workflow shipped until now says, and what it says today. */
const CHANGES: [string, string][] = [
  [
    '  workflow_dispatch:\n  pull_request:\n',
    `  workflow_dispatch:
    inputs:
      release_only:
        description: 'Only compile Release: the proof a pull request without an iOS file lacks'
        type: boolean
        default: false
  pull_request:
`,
  ],
  [
    '    name: 🔍 iOS static checks\n',
    '    name: 🔍 iOS static checks\n    if: ${{ !inputs.release_only }}\n',
  ],
  [
    '    name: 📱 iOS\n    runs-on',
    '    name: 📱 iOS\n    if: ${{ !inputs.release_only }}\n    runs-on',
  ],
  [
    `    name: 📱 iOS Release\n    if: github.event_name == 'pull_request'\n`,
    `    name: 📱 iOS Release
    needs: ios
    if: >-
      !cancelled() && (inputs.release_only ||
      (github.event_name == 'pull_request' && needs.ios.result == 'success'))
`,
  ],
  [
    `            CODE_SIGNING_ALLOWED=NO \\\n            test-without-building\n`,
    `            -resultBundlePath "$RUNNER_TEMP/unit.xcresult" \\
            CODE_SIGNING_ALLOWED=NO \\
            test-without-building
          # A scheme that lost its test target succeeds without running one.
          ${script} "$RUNNER_TEMP/unit.xcresult"
`,
  ],
]

/** Prose the project may have reworded: replaced where it stands, never required. */
const COMMENT: [string, string] = [
  `a pull request also compiles Release, beside
  # the Debug build rather than after it. arm64 only and without dSYMs, which the
  # archive alone needs; its own compilation cache.
`,
  `a pull request also compiles Release, after the
  # Debug build. Side by side, the two jobs wait for two of the few xcode-27 runners, and
  # GitHub cancels the one it cannot place within fifteen minutes. arm64 only and without
  # dSYMs, which the archive alone needs; its own compilation cache.
`,
]

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!existsSync(file)) return
  const found = problem(root)
  if (!found) return
  if (check) throw Error(`${path}: ${found}`)
  let source = readFileSync(file, 'utf8')
  for (const [before, after] of CHANGES) {
    if (source.includes(after)) continue
    if (source.split(before).length !== 2)
      throw Error(`Review ${path} manually, it differs from the package's: ${found}`)
    source = source.replace(before, () => after)
  }
  writeFileSync(file, source.replace(COMMENT[0], COMMENT[1]))
  if (!existsSync(join(root, script))) {
    mkdirSync(dirname(join(root, script)), { recursive: true })
    writeFileSync(
      join(root, script),
      readFileSync(join(import.meta.dir, '../../templates/ios', script), 'utf8'),
    )
    chmodSync(join(root, script), 0o755)
  }
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
