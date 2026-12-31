import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.21.0/test-job-timeouts'
import { appliedTwice, shipped, withProject } from './old-project'

const at = (name: string) => `.github/workflows/test-${name}.yml`
const names = ['unit', 'int', 'feat']
const own = '      - run: bun scripts/own-check.ts\n'
const second = '  own:\n    name: Own\n    runs-on: ubuntu-latest\n    timeout-minutes: 25\n'
const files = Object.fromEntries(
  names.map((name) => [at(name), shipped('v1.19.0', `backend/${at(name)}`) + own + second]),
)
withProject(files, ({ root, read, write }) => {
  for (const name of names) {
    const upgraded = appliedTwice(migrate, root, read, at(name))
    // The project's step and its own limit stay, the rest is what the package ships.
    assert.equal(upgraded, readFileSync(`templates/backend/${at(name)}`, 'utf8') + own + second)
    for (const other of names) write(at(other), files[at(other)] as string)
  }
  const [path] = names.map(at) as [string]
  const flow = 'jobs: { unit: { runs-on: ubuntu-latest, steps: [] } }\n'
  write(path, flow)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(path), flow)
  // A job that calls a workflow runs on no machine of its own.
  for (const name of names) write(at(name), 'jobs:\n  unit:\n    uses: ./.github/workflows/a.yml\n')
  migrate(root, true)
})
withProject({}, ({ root }) => migrate(root, true))
