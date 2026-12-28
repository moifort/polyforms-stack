import assert from 'node:assert/strict'
import { migrate } from '../../migrations/1.16.0/renovate-lookup-node24'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/renovate.yml'
const old = shipped('v1.10.0', `base/${path}`).replace('0 20 * * *', '15 21 * * *')
withProject({ [path]: old }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  // The pin alone moved: the project's own schedule stays.
  const unpinned = (text: string) => text.replace(/@[0-9a-f]{40}/, '')
  assert.equal(unpinned(upgraded), unpinned(old))
  write(path, 'jobs:\n  lookup:\n    runs-on: ubuntu-latest\n')
  assert.throws(() => migrate(root, false))
})
