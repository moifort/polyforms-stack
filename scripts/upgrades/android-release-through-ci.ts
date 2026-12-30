import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { shipped, withProject } from './old-project'

// The migration is done by hand, the listing being copied from Play Console first: what is played
// here is its check, refused on an old project and passed on what the package ships.
const migration = readFileSync('migrations/1.20.0/android-release-through-ci.md', 'utf8')
const { check } = Bun.YAML.parse(migration.split('---\n')[1] as string) as { check: string }
const today = (path: string) =>
  readFileSync(`templates/android/${path}`, 'utf8').replace(/\{\{[A-Z_]+\}\}/g, 'sample')

const path = '.github/workflows/release-android.yml'
const scripts = ['scripts/play-release.ts', 'scripts/play-listing.ts'] as const
const old = shipped('v1.19.0', `android/${path}`)
const done = {
  [path]: today(path),
  [scripts[0]]: today(scripts[0]),
  [scripts[1]]: today(scripts[1]),
}
const passes = (files: Record<string, string>) => {
  let status: number | null = null
  withProject(files, ({ root }) => {
    status = spawnSync('bash', ['-c', check], { cwd: root }).status
  })
  return status === 0
}

assert.ok(passes(done))
assert.ok(!passes({ [path]: old }))
assert.ok(!passes({ ...done, [path]: old }))
for (const script of scripts) {
  const { [script]: _, ...without } = done
  assert.ok(!passes(without))
}
// The package's name left to fill, and the account's key open to every branch.
assert.ok(!passes({ ...done, [scripts[0]]: '{{BUNDLE_ID}}' }))
assert.ok(!passes({ ...done, [path]: today(path).replace('    environment: google-play\n', '') }))
