import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename } from 'node:path'
import { undeclaredDelays } from '../src/changelog'

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const base = process.argv[2]
if (!base || !/^[0-9a-f]{40}$/.test(base)) throw Error('Provide the full base commit')
const changed = git('diff', '--name-only', '--no-renames', base, 'HEAD').split('\n')
const targets = changed.filter(
  (path) =>
    path.startsWith('templates/') &&
    /\/(?:Dockerfile[^/]*|bunfig\.toml|bun\.lockb?|\.bun-version|\.github\/workflows\/[^/]+\.ya?ml)$/.test(
      path,
    ),
)
const checks = new Set<string>()
const added = git('diff', '-U0', base, 'HEAD', '--', 'CHANGELOG.md')
  .split('\n')
  .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
  .map((line) => line.slice(1))
const routines = undeclaredDelays(git('diff', '-U0', base, 'HEAD', '--', 'routines'), added)
if (routines.length)
  throw Error(
    `A delay or a cadence changed: say it in Upgrade as "- Routine <file>: <before> to <after>" for ${routines.join(', ')}`,
  )
if (targets.length) {
  for (const path of targets) {
    const prefix = '- Upgrade check ' + path + ' — '
    const entry = added
      .find((line) => line.startsWith(prefix))
      ?.slice(prefix.length)
      .trim()
    if (entry?.match(/^none: .{10,}$/)) continue
    if (!entry || !/^[a-z0-9-]+$/.test(entry)) throw Error('Missing upgrade decision for ' + path)
    const migration = changed.find(
      (file) =>
        file.startsWith('migrations/') && basename(file) === entry + '.md' && existsSync(file),
    )
    if (!migration) throw Error('Missing migration for ' + path)
    checks.add(entry)
  }
}
if (
  changed.some((path) =>
    [
      'src/ops.ts',
      'bin/stack.ts',
      'scripts/check-upgrades.ts',
      'scripts/upgrades/compiled-bun.ts',
      '.github/workflows/ci.yml',
    ].includes(path),
  )
)
  checks.add('compiled-bun')
// A migration script that changes is played again, whatever version it belongs to.
for (const path of changed) {
  const id = path.match(/^migrations\/[^/]+\/([a-z0-9-]+)\.ts$/)?.[1]
  if (id && existsSync(path)) checks.add(id)
}
for (const id of checks) {
  console.log('Checking migration ' + id)
  execFileSync(process.execPath, ['scripts/upgrades/' + id + '.ts'], { stdio: 'inherit' })
}
