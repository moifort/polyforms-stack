import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { chmod, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { packageDir } from './package'

// The step the shared workflow runs, played with a `docker` that answers a prepared log.
type Workflow = { jobs: { lookup: { steps: { run?: string }[] } } }
const workflow = Bun.YAML.parse(
  await Bun.file(join(packageDir(), '.github/workflows/renovate.yml')).text(),
) as Workflow
const script = workflow.jobs.lookup.steps.find((step) => step.run?.includes('renovate'))
  ?.run as string

let work: string
beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'renovate-step-'))
})
afterEach(() => rm(work, { recursive: true, force: true }))

const lookup = async (rows: unknown[], exit = 0) => {
  await Bun.write(join(work, 'log'), rows.map((row) => JSON.stringify(row)).join('\n'))
  await Bun.write(join(work, 'docker'), `#!/bin/sh\ncat "${work}/log"\nexit ${exit}\n`)
  await chmod(join(work, 'docker'), 0o755)
  const run = Bun.spawnSync(['bash', '-c', script], {
    env: {
      PATH: `${work}:${process.env.PATH}`,
      RUNNER_TEMP: work,
      GITHUB_WORKSPACE: work,
      GITHUB_SHA: 'a'.repeat(40),
    },
  })
  return { code: run.exitCode, output: run.stdout.toString() + run.stderr.toString() }
}
const inventory = {
  level: 20,
  msg: 'packageFiles with updates',
  config: {
    bun: [
      {
        packageFile: 'package.json',
        deps: [{ depName: 'zod', currentValue: '4.0.0', updates: [{ newValue: '4.1.0' }] }],
      },
    ],
  },
}
const invalid = {
  level: 40,
  msg: 'Config needs fixing',
  err: { message: 'refused https://user:hidden@host.test/a?signature=hidden', headers: 'hidden' },
}

describe('the shared Renovate lookup', () => {
  test('writes the inventory and says nothing more on a healthy repository', async () => {
    const { code, output } = await lookup([invalid, inventory])
    expect(code).toBe(0)
    expect(output).toBe('Found 1 available updates\n')
    expect((await Bun.file(join(work, 'lookup.json')).json()).updates).toEqual([
      ['bun', 'package.json', 'zod', '4.0.0', '4.1.0'],
    ])
  })

  test('names what Renovate said when the inventory is missing, without its addresses', async () => {
    const { code, output } = await lookup([{ level: 20, msg: 'debug detail' }, invalid, invalid])
    expect(code).toBe(1)
    expect(output.match(/Config needs fixing/g)).toHaveLength(1)
    expect(output).toContain('Renovate: Config needs fixing: refused https://host.test/a')
    expect(output).toContain('::error::Missing Renovate dependency inventory')
    expect(output).not.toMatch(/hidden|debug detail/)
  })

  test('fails and explains when the container itself fails', async () => {
    const { code, output } = await lookup([inventory, { level: 60, msg: 'Fatal' }], 1)
    expect(code).toBe(1)
    expect(output).toContain('Renovate: Fatal')
    expect(output).toContain('::error::Renovate lookup failed')
  })
})
