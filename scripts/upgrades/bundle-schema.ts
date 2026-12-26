import assert from 'node:assert/strict'
import { migrate } from '../../migrations/1.11.0/bundle-schema'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/deploy.yml'
const script = 'scripts/check-bundle-schema.ts'
const files = {
  [path]: shipped('v1.10.0', `backend/${path}`).replace(
    'timeout-minutes: 20',
    'timeout-minutes: 25',
  ),
  'package.json': shipped('v1.10.0', 'backend/package.json').replace(
    '"prepare"',
    '"own": "true",\n    "prepare"',
  ),
  'shared/schema.graphql': 'type Query { ok: Boolean }\n',
  'scripts/deprecations.ts': '',
}
withProject(files, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  const { jobs } = Bun.YAML.parse(upgraded) as {
    jobs: { deploy: { steps: { name?: string; run?: string }[] } }
  }
  const at = (find: (step: { name?: string; run?: string }) => boolean | undefined) =>
    jobs.deploy.steps.findIndex(find)
  const checked = at(({ run }) => run === 'bun run bundle:check')
  assert.equal(checked, at(({ run }) => run?.includes('bun run build')) + 1)
  assert.ok(checked < at(({ name }) => name === 'Build and push the server image'))
  assert.match(upgraded, /timeout-minutes: 25/)
  const { scripts } = JSON.parse(read('package.json')) as { scripts: Record<string, string> }
  assert.equal(scripts['bundle:check'], `bun ${script}`)
  assert.equal(scripts.own, 'true')
  assert.match(read(script), /--load/)
  // Its own version of the script stays: the settings its server asks for are written there.
  write(script, '// adapted\n')
  migrate(root, false)
  assert.equal(read(script), '// adapted\n')
  const custom = (files[path] as string).replace('bun run build\n', 'bun run build:server\n')
  write(path, custom)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(path), custom)
})
withProject({}, ({ root }) => migrate(root, true))
