import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.19.0/registry-cache-removed'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/deploy.yml'
const old = shipped('v1.16.0', `backend/${path}`).replace(
  'timeout-minutes: 20',
  'timeout-minutes: 25',
)
withProject({ [path]: old }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  // The project's own timeout stays, and the rest is what the package ships.
  const today = readFileSync(`templates/backend/${path}`, 'utf8').replace(
    /\{\{[A-Z_]+\}\}/g,
    'sample',
  )
  assert.equal(upgraded.replace('timeout-minutes: 25', 'timeout-minutes: 20'), today)

  // A cache written another way is left to a person.
  const custom = old.replace('cache-to: type=registry', 'cache-to: mode=max,type=registry')
  assert.notEqual(custom, old)
  write(path, custom)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(path), custom)

  // Another kind of cache is the project's own choice.
  const other = 'jobs:\n  deploy:\n    steps:\n      - with:\n          cache-from: type=gha\n'
  write(path, other)
  migrate(root, false)
  assert.equal(read(path), other)
})
withProject({}, ({ root }) => migrate(root, true))
