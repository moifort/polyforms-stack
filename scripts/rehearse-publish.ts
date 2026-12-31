/**
 * Plays the publication without publishing: a tag alone starts publish.yml, so a mistake in it or
 * in package.json would show on the morning of a version. Run by the publish-rehearsal workflow.
 *
 *   bun scripts/rehearse-publish.ts
 *
 * Refuses a rehearsal on another setup-node or another Node than publish.yml, a publish.yml that
 * announces the version before npm serves it, and a package that lost a file. The exchange of identity with npm is not played: nothing here may publish.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

type Step = { uses?: string; run?: string; with?: Record<string, unknown> }
type Workflow = { jobs: Record<string, { steps: Step[] }> }

/** The action that installs Node in a workflow, with its settings. */
export const nodeSetup = (workflow: string) => {
  const { jobs } = Bun.YAML.parse(workflow) as Workflow
  const found = Object.values(jobs)
    .flatMap(({ steps }) => steps)
    .filter(({ uses }) => uses?.startsWith('actions/setup-node@'))
  if (found.length !== 1) throw Error(`expected one setup-node step, found ${found.length}`)
  return { uses: found[0]?.uses, with: found[0]?.with }
}

/** Whether a workflow waits for npm between the publication and the GitHub release. */
export const announcesOnceServed = (workflow: string): boolean => {
  const { jobs } = Bun.YAML.parse(workflow) as Workflow
  return Object.values(jobs).some(({ steps }) => {
    const at = (command: string) => steps.findIndex(({ run }) => run?.includes(command))
    const [published, waited, announced] = [
      at('npm publish'),
      at('scripts/await-npm.ts'),
      at('gh release create'),
    ] as const
    return published >= 0 && published < waited && waited < announced
  })
}

/** What a project cannot do without, whatever `files` says. */
const SHIPPED = [
  ...['bin', 'src', 'rules', 'skills', 'hooks', 'routines', 'templates', 'migrations'],
  'CHANGELOG.md',
]
export const missingFrom = (packed: readonly string[], tracked: readonly string[]): string[] => {
  const held = new Set(packed)
  return tracked.filter((path) => !held.has(path))
}

if (import.meta.main) {
  const run = (command: string, ...args: string[]) =>
    execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
  const setup = (name: string) =>
    JSON.stringify(nodeSetup(readFileSync(`.github/workflows/${name}.yml`, 'utf8')))
  if (setup('publish') !== setup('publish-rehearsal'))
    throw Error(`publish.yml sets Node up with ${setup('publish')}: give the rehearsal the same`)
  if (!announcesOnceServed(readFileSync('.github/workflows/publish.yml', 'utf8')))
    throw Error('publish.yml creates the GitHub release without waiting for npm (await-npm.ts)')

  const manifest = readFileSync('package.json', 'utf8')
  try {
    // A version npm does not have, in the working copy alone: npm refuses one already published.
    writeFileSync('package.json', JSON.stringify({ ...JSON.parse(manifest), version: '999.0.0' }))
    const [{ files }] = JSON.parse(run('npm', 'pack', '--dry-run', '--json')) as [
      { files: { path: string }[] },
    ]
    const tracked = run('git', 'ls-files', '--', ...SHIPPED)
      .split('\n')
      .filter(Boolean)
    const missing = missingFrom(
      files.map(({ path }) => path),
      tracked,
    )
    if (missing.length > 0)
      throw Error(`the package lacks ${missing.length} file(s): ${missing.slice(0, 10).join(', ')}`)
    run('npm', 'publish', '--dry-run', '--access', 'public')
    console.log(`npm ${run('npm', '--version').trim()} would publish ${files.length} files`)
  } finally {
    writeFileSync('package.json', manifest)
  }
}
