import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/build-ios.yml'
const BOOT = /^[ \t]*xcrun simctl boot [^\n]*\n/gm

type Workflow = { jobs?: Record<string, { steps?: { run?: string }[] }> }

/** The commands of each job that builds its tests apart, before and after that build. */
const aroundTheBuild = (source: string) =>
  Object.values((Bun.YAML.parse(source) as Workflow).jobs ?? {}).flatMap(({ steps = [] }) => {
    const commands = steps.map(({ run = '' }) => run.replace(/^\s*#.*$/gm, ''))
    const build = commands.findIndex((run) => /\bbuild-for-testing\b/.test(run))
    if (build < 0) return []
    return [
      {
        before: commands.slice(0, build).join('\n'),
        after: commands.slice(build).join('\n'),
      },
    ]
  })

/** Prose the project may have reworded: replaced where it stands, never required. */
const PROSE: [string, string][] = [
  [
    `      # Booted first, so its slow first start overlaps the cache restore and the build.
      # The newest iPhone 17 runtime of the image is taken; the scheme's test pre-action
      # keeps whatever simulator is already booted, so no second one ever boots.
`,
    `      # Chosen here and booted after the build only: a first start takes the runner's three
      # cores and its disk for minutes, and a build beside it took twice as long. The newest
      # iPhone 17 runtime of the image is taken.
`,
  ],
  [
    '      - name: Boot the simulator the tests run on\n',
    '      - name: Choose the simulator the tests run on\n',
  ],
  ['Simulator ready after a further $((', 'Simulator ready in $(('],
]

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!existsSync(file)) return
  const source = readFileSync(file, 'utf8')
  const jobs = aroundTheBuild(source).filter(({ before }) =>
    /\bsimctl boot(?:status)?\b/.test(before),
  )
  if (jobs.length === 0) return
  const found = 'the simulator starts before the build of the tests'
  if (check) throw Error(`${path}: ${found}`)
  const refuse = (why: string): never => {
    throw Error(`Review ${path} manually, ${why}: ${found}`)
  }
  // What else speaks to the simulator before the build needs it booted.
  if (jobs.some(({ before }) => /\bsimctl (?!list\b|boot )/.test(before)))
    refuse('another command uses the simulator before the build')
  if (!jobs.every(({ after }) => /\bsimctl bootstatus [^\n]* -b\b/.test(after)))
    refuse('nothing boots it after the build')
  if (source.match(BOOT)?.length !== jobs.length) refuse('the boot is written another way')
  let upgraded = source.replace(BOOT, '')
  for (const [before, after] of PROSE) upgraded = upgraded.replace(before, () => after)
  writeFileSync(file, upgraded)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
