import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.18.0/schema-export-checked'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/test-unit.yml'
const own = '      - run: bun scripts/own-check.ts\n'
const old = shipped('v1.16.0', `backend/${path}`) + own
const manifest = '{ "scripts": { "generate:graphql": "bun scripts/export-graphql-schema.ts" } }'
const files = { 'package.json': manifest, 'shared/schema.graphql': 'type Query { a: Int }\n' }
withProject({ [path]: old, ...files }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  // The project's own step stays, and the rest is what the package ships.
  assert.equal(upgraded, readFileSync(`templates/backend/${path}`, 'utf8') + own)

  const custom = old.replace('- run: bunx nitro prepare', '- run: bun run prepare')
  write(path, custom)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(path), custom)
  // No export script: nothing to compare with.
  write('package.json', '{}')
  migrate(root, true)
})
withProject({}, ({ root }) => migrate(root, true))
