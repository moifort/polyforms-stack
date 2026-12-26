import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.11.0/terraform-since-last-deploy'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/deploy.yml'
const old = shipped('v1.10.0', `backend/${path}`).replace(
  'timeout-minutes: 20',
  'timeout-minutes: 25',
)
const decision = (workflow: string) =>
  workflow.slice(
    workflow.indexOf('      # Compared with what production holds'),
    workflow.indexOf('      - uses: hashicorp/setup-terraform'),
  )
withProject({ [path]: old }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  assert.match(upgraded, /timeout-minutes: 25/)
  // The step a project ends with is the one the package ships, which its own tests play.
  const today = readFileSync(`templates/backend/${path}`, 'utf8').replace(
    /\{\{[A-Z_]+\}\}/g,
    'sample',
  )
  assert.ok(decision(today).includes('need_tf'))
  assert.equal(decision(upgraded), decision(today))
  // A project that watches other paths is left as it is, for the session to read.
  const custom = old.replace("'^(infra/|", "'^(infra/|assets/|")
  write(path, custom)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(path), custom)
  // One that applies on every push has nothing to decide.
  write(path, 'jobs: {}\n')
  migrate(root, true)
})
withProject({}, ({ root }) => migrate(root, true))
