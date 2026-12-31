import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { packageDir } from './package'

// The list a project keeps when an upgrade merged without some migrations, through the CLI.
let project: string
beforeEach(async () => {
  project = await mkdtemp(join(tmpdir(), 'stack-pending-'))
  const config = { stacks: ['backend'], placeholders: {}, exclude: [] }
  await Bun.write(join(project, 'stack.config.json'), JSON.stringify(config))
})
afterEach(() => rm(project, { recursive: true, force: true }))

const stack = (...args: string[]) => {
  const done = Bun.spawnSync(['bun', join(packageDir(), 'bin/stack.ts'), ...args], { cwd: project })
  return { code: done.exitCode, output: done.stdout.toString() + done.stderr.toString() }
}
const file = () => Bun.file(join(project, 'stack.pending.json'))
const why = 'changes what a reader sees'
// Its check runs `bun test --isolate server/system/logger.unit.test.ts`.
const checked = 'sentry-message-grouping'
const unchecked = 'store-notification-outcome'

test('a migration left behind is listed with its reason, and read again by the next upgrade', () => {
  expect(stack('pending').output).toBe('no migration is pending\n')
  expect(stack('pending', 'add', checked, '--why', why).code).toBe(0)
  expect(stack('pending').output).toBe(`1.18.0  ${checked}: ${why}\n`)

  const next = stack('migrations', '1.19.0', '1.20.0').output.split('\n')
  expect(next[0]).toBe(`1.18.0  review  ${checked}  (pending)`)
  const json = JSON.parse(stack('migrations', '1.17.0', '1.18.0', '--json').output)
  expect(json.filter(({ id }: { id: string }) => id === checked)).toMatchObject([
    { pending: true, why },
  ])
})

test('it leaves the list once its check passes, and the empty list is no file', async () => {
  stack('pending', 'add', checked, '--why', why)
  const refused = stack('pending', 'done', checked)
  expect(refused.code).not.toBe(0)
  expect(refused.output).toContain(`${checked} stays on the list, its check fails`)
  expect((await file().json()).migrations).toHaveLength(1)

  await Bun.write(
    join(project, 'server/system/logger.unit.test.ts'),
    "import { test } from 'bun:test'\ntest('groups', () => {})\n",
  )
  expect(stack('pending', 'done', checked).code).toBe(0)
  expect(await file().exists()).toBe(false)
})

test('one without a check says it was taken on trust', () => {
  stack('pending', 'add', unchecked, '--why', why)
  const { code, output } = stack('pending', 'done', unchecked)
  expect(code).toBe(0)
  expect(output).toContain(`${unchecked}: no check`)
})

test('refuses a name that is no migration of the project, a double and an empty reason', () => {
  stack('pending', 'add', checked, '--why', why)
  const refused = (id: string, reason: string) => {
    const { code, output } = stack('pending', 'add', id, '--why', reason)
    expect(code).not.toBe(0)
    return output
  }
  expect(refused('uitest-keyboard', why)).toContain('is no migration of this project')
  expect(refused(checked, why)).toContain('listed twice')
  refused(unchecked, 'later')
})

test('stack check says what is left at each run, and fails on an entry that names nothing', async () => {
  const names = stack('placeholders', '--stacks', 'backend').output.trim().split('\n')
  const placeholders = Object.fromEntries(names.map((name) => [name, 'sample']))
  const config = { stacks: ['backend'], placeholders, exclude: [] }
  await Bun.write(join(project, 'stack.config.json'), JSON.stringify(config))
  expect(stack('sync').code).toBe(0)
  stack('pending', 'add', checked, '--why', why)
  const { code, output } = stack('check')
  expect(output).toContain(`migration still to apply: ${checked}: ${why}`)
  expect(code).toBe(0)

  await Bun.write(file(), JSON.stringify({ migrations: [{ id: 'gone', why }] }))
  expect(stack('check')).toMatchObject({ code: 1 })
  await Bun.write(file(), '[]')
  expect(stack('check').code).not.toBe(0)
})
