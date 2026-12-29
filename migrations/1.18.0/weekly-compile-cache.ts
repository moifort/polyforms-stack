import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/build-ios.yml'
const WEEK = '-$(date -u +%G-W%V)'
/** The key of a compilation cache, as the package has written it so far. */
const KEY =
  /^([ \t]*echo "CAS_KEY=cas-ios-(?:sim|rel)-)v1(-\$\{xcode\}-\$\{spm_hash\})(" >> "\$GITHUB_ENV")$/gm
const REWRITTEN = 'if [ "$BEFORE_KB" -eq 0 ] || [ "$delta_kb" -gt 5120 ]; then'

/** Prose the project may have reworded: replaced where it stands, never required. */
const PROSE: [string, string][] = [
  [
    'run, branch or checkout serves the next. Saved only when it grew by 5 MB.\n',
    `run, branch or checkout serves the next. Written once a week, by the run that finds
      # none: rewritten by every run, it only grew. Never read from the week before, which
      # would bring that growth back.
`,
  ],
  ...['', 'Release '].flatMap((kind): [string, string][] => [
    [
      `          delta_kb=$((after_kb - BEFORE_KB))
          echo "${kind}CompilationCache: $((after_kb / 1024)) MB (delta +$((delta_kb / 1024)) MB)"
`,
      `          echo "${kind}CompilationCache: $((BEFORE_KB / 1024)) MB restored, $((after_kb / 1024)) MB after the build"
`,
    ],
    [
      `echo "${kind}CompilationCache barely changed — skipping upload"`,
      'echo "Already written this week: not sent again"',
    ],
  ]),
]

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!existsSync(file)) return
  const source = readFileSync(file, 'utf8')
  // Comments aside: a key or a condition only told of is not one.
  const code = source.replace(/^\s*#.*$/gm, '')
  const undated = (code.match(/CAS_KEY=.*/g) ?? []).filter((key) => !key.includes('%V'))
  const rewritten = code.match(/-gt 5120\b/g) ?? []
  if (undated.length === 0 && rewritten.length === 0) return
  const found = 'a compilation cache is rewritten by each run, or its key has no week'
  if (check) throw Error(`${path}: ${found}`)
  const saves = source.split(REWRITTEN).length - 1
  const keys = source.match(KEY)?.length ?? 0
  if (keys === 0 || keys !== undated.length || saves !== rewritten.length || keys !== saves)
    throw Error(`Review ${path} manually, its keys or saves are written another way: ${found}`)
  let upgraded = source
    .replace(
      KEY,
      (_, start: string, middle: string, end: string) => `${start}v2${middle}${WEEK}${end}`,
    )
    .replaceAll(REWRITTEN, () => 'if [ "$BEFORE_KB" -eq 0 ]; then')
  for (const [before, after] of PROSE) upgraded = upgraded.replace(before, () => after)
  writeFileSync(file, upgraded)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
