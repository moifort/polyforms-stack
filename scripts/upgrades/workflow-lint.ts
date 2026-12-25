import assert from 'node:assert/strict'
import { migrate } from '../../migrations/1.8.0/workflow-lint'
import { appliedTwice, withProject } from './old-project'

const path = '.github/workflows/workflow-lint.yml'
const labels = 'self-hosted-runner:\n  labels: [hub]\n'
withProject({ '.github/actionlint.yaml': labels }, ({ root, read }) => {
  assert.match(appliedTwice(migrate, root, read, path), /actionlint:.*@sha256:/)
  assert.equal(read('.github/actionlint.yaml'), labels)
})
const own = 'jobs:\n  lint:\n    steps:\n      - run: actionlint\n'
withProject({ '.github/workflows/checks.yml': own }, ({ root, read }) => {
  migrate(root, false)
  assert.throws(() => read(path))
})
