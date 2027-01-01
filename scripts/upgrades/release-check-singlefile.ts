import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.31.0/release-check-singlefile'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/build-ios.yml'
const old = shipped('v1.19.0', `ios/${path}`).replaceAll(
  'timeout-minutes: 45',
  'timeout-minutes: 50',
)
withProject({ [path]: old }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  // The project's own timeout stays, and the commands are the ones the package ships.
  assert.equal(upgraded.match(/timeout-minutes: 50/g)?.length, 2)
  const commands = (text: string) => text.replace(/^\s*#.*\n/gm, '').replaceAll('50', '45')
  const today = readFileSync(`templates/ios/${path}`, 'utf8').replace(/\{\{[A-Z_]+\}\}/g, 'sample')
  assert.equal(commands(upgraded), commands(today))
  // The Debug build of the same file is not touched.
  assert.equal(upgraded.match(/SWIFT_COMPILATION_MODE/g)?.length, 1)
  assert.ok(upgraded.includes('cas-ios-sim-v2-'))

  const anchor = 'ONLY_ACTIVE_ARCH=YES \\\n'
  for (const custom of [
    old.replace(anchor, ''),
    old.replace(anchor, `${anchor}            SWIFT_OPTIMIZATION_LEVEL=-Osize \\\n`),
    old.replace(/(cas-ios-rel-v2.*)-\$\(date -u \+%G-W%V\)/, '$1'),
  ]) {
    assert.notEqual(custom, old)
    write(path, custom)
    assert.throws(() => migrate(root, false), /manually/)
    assert.equal(read(path), custom)
  }
  // A project that compiles no Release on its pull requests is not concerned.
  write(path, 'jobs:\n  ios:\n    steps:\n      - run: xcodebuild build\n')
  migrate(root, true)
})
withProject({}, ({ root }) => migrate(root, true))
