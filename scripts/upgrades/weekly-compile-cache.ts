import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.18.0/weekly-compile-cache'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/build-ios.yml'
const old = shipped('v1.16.0', `ios/${path}`).replaceAll(
  'timeout-minutes: 45',
  'timeout-minutes: 50',
)
withProject({ [path]: old }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  // The project's own timeout stays, and the rest is what the package ships.
  assert.equal(upgraded.match(/timeout-minutes: 50/g)?.length, 2)
  const today = readFileSync(`templates/ios/${path}`, 'utf8').replace(/\{\{[A-Z_]+\}\}/g, 'sample')
  assert.equal(upgraded.replaceAll('timeout-minutes: 50', 'timeout-minutes: 45'), today)

  // A key or a save written another way is left to a person.
  for (const custom of [
    old.replace('cas-ios-sim-v1-${xcode}', 'cas-ios-sim-v1-mine-${xcode}'),
    old.replace('"$delta_kb" -gt 5120', '"$delta_kb"  -gt 5120'),
  ]) {
    assert.notEqual(custom, old)
    write(path, custom)
    assert.throws(() => migrate(root, false), /manually/)
    assert.equal(read(path), custom)
  }
  // A project that builds without this cache is not concerned.
  write(path, 'jobs:\n  ios:\n    steps:\n      - run: xcodebuild build\n')
  migrate(root, true)
})
withProject({}, ({ root }) => migrate(root, true))
