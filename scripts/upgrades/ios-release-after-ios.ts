import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { join } from 'node:path'
import { migrate } from '../../migrations/1.8.0/ios-release-after-ios'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/build-ios.yml'
const old = shipped('v1.6.0', `ios/${path}`).replaceAll(
  'timeout-minutes: 45',
  'timeout-minutes: 50',
)
withProject({ [path]: old }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  const { jobs } = Bun.YAML.parse(upgraded) as { jobs: Record<string, { if?: string }> }
  assert.match(jobs['ios-release']?.if ?? '', /needs\.ios\.result == 'success'/)
  assert.equal(upgraded.match(/timeout-minutes: 50/g)?.length, 2)
  assert.ok(statSync(join(root, 'scripts/check-tests-ran.sh')).mode & 0o100)
  // A workflow written another way is left as it is, for the session to read.
  const custom = old.replace('name: 📱 iOS Release', 'name: Release build')
  write(path, custom)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(path), custom)
})
withProject({}, ({ root }) => migrate(root, true))
