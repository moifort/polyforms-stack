import assert from 'node:assert/strict'
import { migrate } from '../../migrations/1.8.0/image-actions'
import { appliedTwice, shipped, withProject } from './old-project'

const deploy = '.github/workflows/deploy.yml'
const path = '.github/workflows/image-actions.yml'
const old = shipped('v1.6.0', `backend/${deploy}`).replace(
  'build-push-action@v6',
  'build-push-action@v7',
)
withProject({ [deploy]: old }, ({ root, read, write }) => {
  const added = appliedTwice(migrate, root, read, path)
  assert.match(added, /build-push-action@v7/)
  assert.match(added, /push: false/)
  assert.doesNotMatch(added, /secrets\.|cache-to|terraform/)
  assert.equal(read(deploy), old)
  // The two files drift: the check says so, the migration aligns them.
  write(deploy, old.replace('build-push-action@v7', 'build-push-action@v8'))
  assert.match(appliedTwice(migrate, root, read, path), /build-push-action@v8/)
})
withProject({ [deploy]: 'jobs: {}\n' }, ({ root, read }) => {
  migrate(root, false)
  migrate(root, true)
  assert.throws(() => read(path))
})
