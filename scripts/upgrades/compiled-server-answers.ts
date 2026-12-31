import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.21.0/compiled-server-answers'
import { appliedTwice, shipped, withProject } from './old-project'

const deploy = '.github/workflows/deploy.yml'
const flow = '.github/workflows/test-server.yml'
const answers = 'scripts/check-server-answers.ts'
const today = (path: string) =>
  readFileSync(`templates/backend/${path}`, 'utf8').replace(/\{\{[A-Z_]+\}\}/g, 'sample')
const old = shipped('v1.19.0', `backend/${deploy}`).replace(
  'timeout-minutes: 20',
  'timeout-minutes: 25',
)
const files = {
  Dockerfile: shipped('v1.19.0', 'backend/Dockerfile'),
  'package.json': shipped('v1.19.0', 'backend/package.json'),
  [deploy]: old,
}
withProject(files, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, deploy)
  // The project's own timeout stays, and the rest is what the package ships.
  assert.equal(upgraded.replace('timeout-minutes: 25', 'timeout-minutes: 20'), today(deploy))
  assert.equal(read(flow), today(flow))
  const { scripts } = JSON.parse(read('package.json'))
  assert.equal(scripts['server:check'], 'bun scripts/check-server-answers.ts')
  assert.equal(scripts['bundle:check'], 'bun scripts/check-bundle-schema.ts')

  // The doors and the settings of the project are its own.
  write(answers, '// my doors\n')
  write(deploy, old)
  migrate(root, false)
  assert.equal(read(answers), '// my doors\n')

  // Another way to check the bundle, or none: a person decides, and nothing is written.
  const custom = old.replace('run: bun run bundle:check', 'run: bun scripts/check-bundle-schema.ts')
  write(deploy, custom)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(deploy), custom)
  write('package.json', '{ "scripts": {} }')
  assert.throws(() => migrate(root, false), /bundle-schema/)

  // A server that is not compiled is not concerned.
  write('Dockerfile', 'FROM oven/bun\nCMD ["bun", "index.mjs"]\n')
  migrate(root, true)
})
withProject({}, ({ root }) => migrate(root, true))
