import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const project = mkdtempSync(join(tmpdir(), 'stack-upgrade-'))
const cli = resolve('bin/stack.ts')
const previous = (path: string) =>
  execFileSync('git', ['show', 'v0.40.1:templates/backend/' + path], { encoding: 'utf8' })
const run = (...args: string[]) =>
  spawnSync(process.execPath, [cli, 'doctor', ...args], { cwd: project, encoding: 'utf8' })

try {
  const docker = join(project, 'Dockerfile')
  const infra = join(project, 'infra/function.tf')
  const customized = previous('infra/function.tf').replace('"60s"', '"180s"')
  assert.match(customized, /timeout\s*=\s*"180s"/)
  const original = previous('Dockerfile') + '\n# Local customization\n'
  await Bun.write(docker, original)
  await Bun.write(infra, customized)
  const before = run()
  assert.equal(before.status, 1)
  assert.match(before.stderr, /missing --keep-names/)
  assert.match(before.stderr, /idle timeout/)
  assert.equal(await Bun.file(docker).text(), original)

  const expected = original
    .replace('--minify', '--minify --keep-names')
    .replace('IDLE_TIMEOUT=60', 'IDLE_TIMEOUT=180')
  for (let pass = 1; pass <= 2; pass++) {
    const fix = run('--fix')
    assert.equal(fix.status, 0, fix.stderr)
    assert.equal(run().status, 0)
    const actual = await Bun.file(docker).text()
    assert.equal(actual, expected)
    assert.equal(actual.match(/--keep-names/g)?.length, 1)
    assert.equal(await Bun.file(infra).text(), customized)
  }
} finally {
  rmSync(project, { recursive: true, force: true })
}
