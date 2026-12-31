import { expect, test } from 'bun:test'
import { expectedOnMain, type Run, startsOnMain, verdictOn } from '../scripts/publishable'

const workflow = 'generated-ios.yml'
const sameTree = { id: 7, sha: 'a'.repeat(40) }
const ended = (conclusion: string, ...steps: number[]): Run => ({
  id: 9,
  status: 'completed',
  conclusion,
  jobs: steps.map((count) => ({ conclusion: 'cancelled', steps: count })),
})

test('a check no runner took counts by the green run of the same tree, and names both', () => {
  for (const conclusion of ['cancelled', 'failure']) {
    const { ok, says } = verdictOn({ workflow, onMain: ended(conclusion, 0), sameTree })
    expect(ok).toBe(true)
    expect(says).toContain('run 9')
    expect(says).toContain('run 7')
  }
})

test('without a green run on the same tree, it holds the version', () => {
  expect(verdictOn({ workflow, onMain: ended('cancelled', 0) }).ok).toBe(false)
})

test('a check that ran a step and did not succeed holds the version, whatever the tree', () => {
  const failed = { ...ended('failure'), jobs: [{ conclusion: 'failure', steps: 4 }] }
  const refusedAtOnce = { ...ended('failure'), jobs: [{ conclusion: 'failure', steps: 0 }] }
  for (const onMain of [ended('cancelled', 3), ended('failure', 0, 3), failed, refusedAtOnce])
    expect(verdictOn({ workflow, onMain, sameTree }).ok).toBe(false)
})

test('a check missing or pending holds the version, a green one does not', () => {
  expect(verdictOn({ workflow, sameTree }).ok).toBe(false)
  expect(verdictOn({ workflow, onMain: ended('failure'), sameTree }).ok).toBe(false)
  const running = { id: 9, status: 'in_progress', conclusion: null, jobs: [] }
  expect(verdictOn({ workflow, onMain: running, sameTree }).ok).toBe(false)
  expect(verdictOn({ workflow, onMain: ended('success') }).ok).toBe(true)
})

test('the checks expected of a push are those its files start', () => {
  const on = (push: string) => `name: x\non:\n  ${push}\n`
  const filtered = on("push: { branches: [main], paths: ['templates/ios/**'] }")
  expect(startsOnMain(filtered, ['templates/ios/scripts/a.ts'])).toBe(true)
  expect(startsOnMain(filtered, ['rules/09-backend.md'])).toBe(false)
  expect(startsOnMain(on('push: { branches: [main] }'), ['README.md'])).toBe(true)
  expect(startsOnMain(on("push: { tags: ['v*'] }"), ['README.md'])).toBe(false)
  expect(startsOnMain(on('workflow_dispatch:'), ['README.md'])).toBe(false)
})

test('a push of several commits answers for the workflows of all of them', () => {
  const sources = {
    'ci.yml': 'on:\n  push: { branches: [main] }\n',
    'generated-ios.yml': "on:\n  push: { branches: [main], paths: ['templates/ios/**'] }\n",
    'publish.yml': "on:\n  push: { tags: ['v*'] }\n",
  }
  const lastCommit = ['rules/07-appstore.md']
  const path = '.github/workflows/generated-ios.yml'
  expect(expectedOnMain(sources, lastCommit, [])).toEqual(['ci.yml'])
  // Its own files start it: a run that is missing still shows.
  expect(expectedOnMain(sources, ['templates/ios/a.ts'], [])).toEqual([
    'ci.yml',
    'generated-ios.yml',
  ])
  // A workflow of the same name from elsewhere is not ours.
  const foreign = [{ path: 'org/repo/.github/workflows/publish.yml@refs/heads/main' }]
  expect(expectedOnMain(sources, lastCommit, foreign)).toEqual(['ci.yml'])
  expect(expectedOnMain(sources, lastCommit, [{ path }])).toEqual(['ci.yml', 'generated-ios.yml'])
  expect(expectedOnMain(sources, lastCommit, [{ path: `${path}@refs/heads/main` }])).toEqual([
    'ci.yml',
    'generated-ios.yml',
  ])
})
