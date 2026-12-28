import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/release-android.yml'
const GRADLE = ['android/app/build.gradle.kts', 'android/app/build.gradle']
/** The variable the build is given, and the secret it comes from. */
const PASSED = /^([ \t]+)(\w*SENTRY_DSN): \$\{\{ secrets\.(\w*SENTRY_DSN) \}\}[ \t]*$/gm
const STEPS = /^ {4}steps:\n/gm
const NAME = 'Refuse a release that could not report to Sentry'

type Step = { name?: string; run?: string; env?: Record<string, string> }
type Workflow = { jobs?: Record<string, { steps?: Step[] }> }

/** The variable the Gradle file reads, when it names a single one. */
const readByGradle = (root: string): string | undefined => {
  const source = GRADLE.map((file) => join(root, file))
    .filter((file) => existsSync(file))
    .map((file) => readFileSync(file, 'utf8').replace(/\/\/.*$/gm, ''))
    .join('\n')
  const names = new Set(
    [...source.matchAll(/(?:getenv|environmentVariable)\(\s*"(\w*SENTRY_DSN)"/g)].map(
      (match) => match[1] as string,
    ),
  )
  return names.size === 1 ? [...names][0] : undefined
}

const problem = (root: string, source: string): string | undefined => {
  const { jobs = {} } = Bun.YAML.parse(source) as Workflow
  const wanted = readByGradle(root)
  for (const { steps = [] } of Object.values(jobs)) {
    const build = steps.findIndex(({ run = '' }) => /\b(?:bundle|assemble)Release\b/.test(run))
    if (build < 0) continue
    const guard = steps.findIndex(
      ({ run = '', env = {} }) =>
        /-z "\$\{?\w*SENTRY_DSN/.test(run) &&
        /\bexit 1\b/.test(run) &&
        Object.values(env).some((value) => /secrets\.\w*SENTRY_DSN\b/.test(value)),
    )
    if (guard < 0 || guard > build) return 'a release without its Sentry DSN is not refused'
    if (wanted && !new RegExp(`^[ \\t]+${wanted}: \\$\\{\\{ secrets\\.`, 'm').test(source))
      return `the build is not given ${wanted}, which the Gradle file reads`
  }
}

const guardFor = (
  secret: string,
) => `      # Without its DSN the app never starts Sentry: the build would report no crash and no
      # error, and nothing on the way would say so. Refused before anything is built.
      - name: ${NAME}
        env:
          SENTRY_DSN: \${{ secrets.${secret} }}
        run: |
          if [ -z "$SENTRY_DSN" ]; then
            echo "::error::${secret} is unset: this release could not report anything to Sentry"
            exit 1
          fi

`

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!existsSync(file)) return
  const source = readFileSync(file, 'utf8')
  const found = problem(root, source)
  if (!found) return
  if (check) throw Error(`${path}: ${found}`)
  const refuse = (): never => {
    throw Error(`Review ${path} manually, it differs from the package's: ${found}`)
  }
  const passed = [...source.matchAll(PASSED)]
  const [, , , secret] = passed[0] ?? []
  if (passed.length !== 1 || !secret || source.match(STEPS)?.length !== 1) return refuse()
  const variable = readByGradle(root)
  const upgraded = source
    .replace(PASSED, (line, indent, name) =>
      variable ? line.replace(`${indent}${name}:`, `${indent}${variable}:`) : line,
    )
    .replace(STEPS, (line) => line + guardFor(secret))
  if (problem(root, upgraded)) refuse()
  writeFileSync(file, upgraded)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
