import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrate } from '../../migrations/1.2.0/offline-tests'

const root = mkdtempSync(join(tmpdir(), 'offline-upgrade-'))
const bunfigPath = join(root, 'bunfig.toml')
const old = execFileSync('git', ['show', 'v1.1.0:templates/base/bunfig.toml'], {
  encoding: 'utf8',
}).replace('[test]\n', '[test]\ntimeout = 9000\npreload = ["./server/test/setup.ts"]\n')
const run = (file: string) =>
  spawnSync(process.execPath, ['test', '--isolate', file], { cwd: root, encoding: 'utf8' })
try {
  mkdirSync(join(root, 'server/test'), { recursive: true })
  writeFileSync(bunfigPath, old)
  writeFileSync(join(root, 'server/test/setup.ts'), 'export {}\n')
  writeFileSync(
    join(root, 'swallowed.unit.test.ts'),
    "import { test } from 'bun:test'\ntest('lookup', async () => {\n  await fetch('https://example.invalid/cover?key=secret').catch(() => undefined)\n})\n",
  )
  writeFileSync(
    join(root, 'local.unit.test.ts'),
    "import { expect, test } from 'bun:test'\nimport { request } from 'node:https'\ntest('loopback', async () => {\n  const server = Bun.serve({ port: 0, fetch: () => new Response('ok') })\n  expect(await (await fetch(`http://localhost:${server.port}/`)).text()).toBe('ok')\n  server.stop()\n})\ntest('named import', () => {\n  expect(() => request('https://example.invalid/a')).toThrow(/network call/)\n  expect(() => request('https://example.invalid/a')).toThrow(/network call/)\n})\n",
  )
  assert.throws(() => migrate(root, true))
  migrate(root, false)
  const first = readFileSync(bunfigPath, 'utf8')
  assert.match(first, /timeout = 9000/)
  assert.match(
    first,
    /preload = \["\.\/scripts\/offline-tests\.ts", "\.\/server\/test\/setup\.ts"\]/,
  )
  assert.match(first, /pathIgnorePatterns/)
  migrate(root, false)
  migrate(root, true)
  assert.equal(readFileSync(bunfigPath, 'utf8'), first)

  // A preload commented out, or set for `bun run` alone, protects nothing.
  const inactive = [
    first.replace(/^preload/m, '# preload'),
    `preload = ["./scripts/offline-tests.ts"]\n${first.replace(/^preload.*\n/m, '')}`,
  ]
  for (const bunfig of inactive) {
    writeFileSync(bunfigPath, bunfig)
    assert.throws(() => migrate(root, true))
    migrate(root, false)
    migrate(root, true)
    const repaired = readFileSync(bunfigPath, 'utf8')
    assert.match(repaired, /timeout = 9000/)
    migrate(root, false)
    assert.equal(readFileSync(bunfigPath, 'utf8'), repaired)
  }
  writeFileSync(bunfigPath, first)

  // A lookup the code recovers from still fails its test, at once, without the query string.
  const swallowed = run('swallowed.unit.test.ts')
  const output = swallowed.stdout + swallowed.stderr
  assert.notEqual(swallowed.status, 0)
  assert.match(output, /network call in a test: GET https:\/\/example\.invalid\/cover/)
  assert.doesNotMatch(output, /secret/)
  // Loopback passes; a refused node:https call fails the test that made it.
  const local = run('local.unit.test.ts')
  assert.match(local.stdout + local.stderr, /1 pass/)
  assert.match(local.stdout + local.stderr, /1 fail/)

  // A project's own guard is kept, and a preload that is not a plain list is left to review.
  writeFileSync(join(root, 'scripts/offline-tests.ts'), '// local\n')
  migrate(root, false)
  assert.equal(readFileSync(join(root, 'scripts/offline-tests.ts'), 'utf8'), '// local\n')
  writeFileSync(bunfigPath, '[test]\npreload = "./server/test/setup.ts"\n')
  assert.throws(() => migrate(root, false))
  writeFileSync(bunfigPath, '[install]\nexact = true\n')
  migrate(root, false)
  assert.match(
    readFileSync(bunfigPath, 'utf8'),
    /\[test\]\n# .*\npreload = \["\.\/scripts\/offline-tests\.ts"\]\n$/,
  )
} finally {
  rmSync(root, { recursive: true, force: true })
}
