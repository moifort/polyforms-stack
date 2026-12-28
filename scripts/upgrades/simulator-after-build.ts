import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.16.0/simulator-after-build'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/build-ios.yml'
const old = shipped('v1.10.0', `ios/${path}`).replaceAll(
  'timeout-minutes: 45',
  'timeout-minutes: 50',
)
withProject({ [path]: old }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  assert.equal(upgraded.match(/timeout-minutes: 50/g)?.length, 2)
  // The commands a project ends with are the ones the package ships.
  const commands = (text: string) => text.replace(/^\s*#.*\n/gm, '').replaceAll('50', '45')
  const today = readFileSync(`templates/ios/${path}`, 'utf8').replace(/\{\{[A-Z_]+\}\}/g, 'sample')
  assert.equal(commands(upgraded), commands(today))

  const refused = (custom: string) => {
    write(path, custom)
    assert.throws(() => migrate(root, false), /manually/)
    assert.equal(read(path), custom)
  }
  const boot = '          xcrun simctl boot "$udid"\n'
  // The language set right after the boot would find no simulator to speak to.
  refused(old.replace(boot, `${boot}          xcrun simctl spawn "$udid" defaults write -g A B\n`))
  refused(old.replace('xcrun simctl bootstatus "$SIMULATOR_UDID" -b', 'true'))
  // The same language, set once the simulator is ready, stays.
  const ready = '          xcrun simctl bootstatus "$SIMULATOR_UDID" -b\n'
  const spoken = `${ready}          xcrun simctl spawn "$SIMULATOR_UDID" defaults write -g A B\n`
  write(path, old.replace(ready, spoken))
  migrate(root, false)
  assert.ok(read(path).includes(spoken))
})
withProject({}, ({ root }) => migrate(root, true))
