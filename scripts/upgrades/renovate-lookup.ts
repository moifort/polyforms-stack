import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrate } from '../../migrations/1.1.0/renovate-lookup'
const root = mkdtempSync(join(tmpdir(), 'renovate-upgrade-'))
const path = '.github/workflows/renovate.yml'
const old = execFileSync('git', ['show', 'v1.0.0:templates/base/' + path], {
  encoding: 'utf8',
}).replace('0 20 * * *', '15 21 * * *')
const file = join(root, path)
try {
  mkdirSync(join(root, '.github/workflows'), { recursive: true })
  writeFileSync(file, old)
  assert.throws(() => migrate(root, true))
  migrate(root, false)
  const first = readFileSync(file, 'utf8')
  assert.match(first, /15 21 [*] [*] [*]/)
  assert.match(first, /contents: read/)
  assert.doesNotMatch(first, /secrets\.|RENOVATE_TOKEN/)
  assert.match(first, /renovate\.yml@[a-f0-9]{40}/)
  migrate(root, false)
  migrate(root, true)
  assert.equal(readFileSync(file, 'utf8'), first)
  const local = old + '\n  additional:\n    runs-on: ubuntu-latest\n'
  writeFileSync(file, local)
  assert.throws(() => migrate(root, false))
  assert.equal(readFileSync(file, 'utf8'), local)
} finally {
  rmSync(root, { recursive: true, force: true })
}
