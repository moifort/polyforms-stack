import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const FILES = ['test-unit', 'test-int', 'test-feat'].map((name) => `.github/workflows/${name}.yml`)
type Workflow = { jobs?: Record<string, { 'runs-on'?: unknown; 'timeout-minutes'?: unknown }> }

/** The jobs that run on a machine and set no limit of their own. */
const unlimited = (source: string) =>
  Object.entries((Bun.YAML.parse(source) as Workflow).jobs ?? {})
    .filter(([, job]) => job['runs-on'] !== undefined && job['timeout-minutes'] === undefined)
    .map(([name]) => name)

const limited = (path: string, source: string): string => {
  const text = unlimited(source).reduce(
    (current, job) =>
      current.replace(
        new RegExp(`^(  ${job}:[ \\t]*\\n(?:(?:    .*|[ \\t]*)\\n)*?)(    runs-on:.*\\n)`, 'm'),
        (_, head: string, runsOn: string) =>
          `${head}${runsOn}    # Under a minute as a rule. A lost runner once held Deploy for forty-five minutes.\n    timeout-minutes: 10\n`,
      ),
    source,
  )
  if (unlimited(text).length > 0)
    throw Error(`Review ${path} manually: its jobs are written another way`)
  return text
}

export function migrate(root: string, check: boolean) {
  const changes = FILES.filter((path) => existsSync(join(root, path))).flatMap((path) => {
    const source = readFileSync(join(root, path), 'utf8')
    const jobs = unlimited(source)
    if (check && jobs.length > 0) throw Error(`${path}: no timeout-minutes on ${jobs.join(', ')}`)
    return jobs.length > 0 ? [{ path, text: limited(path, source) }] : []
  })
  for (const { path, text } of changes) writeFileSync(join(root, path), text)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
