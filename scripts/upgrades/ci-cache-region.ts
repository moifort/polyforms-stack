import assert from 'node:assert/strict'
import { migrate } from '../../migrations/1.8.0/ci-cache-region'
import { appliedTwice, shipped, withProject } from './old-project'

const path = 'infra/ci-cache.tf'
const other =
  '\nresource "google_storage_bucket" "covers" {\n  location = local.bucket_location\n}\n'
const old = shipped('v1.6.0', `backend/${path}`).replace('age = 14', 'age = 7') + other
withProject({ [path]: old }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  assert.match(upgraded, /ci_cache" \{[\s\S]*?location\s+= var\.region/)
  assert.match(upgraded, /age = 7/)
  assert.ok(upgraded.endsWith(other))
  write(path, old.replace('local.bucket_location', '"US"'))
  assert.throws(() => migrate(root, false))
})
withProject({}, ({ root }) => migrate(root, true))
