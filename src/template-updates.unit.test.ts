import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import {
  type Bounds,
  pinnedIn,
  type Published,
  templateManifests,
  templateUpdates,
} from '../scripts/template-updates'
import { packageDir } from './package'

const published: Record<string, Published> = {
  zod: { latest: '4.6.7', versions: ['4.6.6', '4.6.7'] },
  h3: { latest: '2.1.2', versions: ['1.15.11', '1.15.12', '2.0.0-rc.1', '2.1.2'] },
}
const updatesOf = (dependencies: Record<string, string>, bounds: Bounds = {}) =>
  templateUpdates(
    [{ path: 'templates/a/package.json', text: JSON.stringify({ dependencies }) }],
    bounds,
    async (name) => published[name],
  )
const h3 = { range: '^1', reason: 'nitropack 2 is built on it' }

describe('the updates of the templates', () => {
  test('names a late version without a bound, and nothing when it is up to date', async () => {
    expect(await updatesOf({ zod: '4.6.6' })).toMatchObject({
      updates: ['templates/a/package.json: zod 4.6.6 -> 4.6.7'],
      problems: [],
    })
    expect(await updatesOf({ zod: '4.6.7' })).toMatchObject({ updates: [], problems: [] })
  })
  test('compares a bounded version with the newest its bound allows', async () => {
    const late = await updatesOf({ h3: '1.15.11' }, { h3 })
    expect(late.updates).toEqual(['templates/a/package.json: h3 1.15.11 -> 1.15.12'])
    const { updates, problems, held } = await updatesOf({ h3: '1.15.12' }, { h3 })
    expect({ updates, problems }).toEqual({ updates: [], problems: [] })
    expect(held).toEqual(['h3 1.15.12, held to ^1 (2.1.2 exists): nitropack 2 is built on it'])
  })
  test('refuses a bound without a reason or a range', async () => {
    const { problems } = await updatesOf({ h3: '1.15.12' }, { h3: { range: '^1', reason: ' ' } })
    expect(problems).toEqual(['h3: its bound has no reason'])
    expect((await updatesOf({ h3: '2.1.2' }, { h3: { reason: 'a' } })).problems).toEqual([
      'h3: its bound has no valid range',
    ])
  })
  test('names a bound that no longer holds anything back', async () => {
    const zod = { range: '^4', reason: 'a' }
    expect((await updatesOf({ zod: '4.6.7' }, { zod })).problems).toEqual([
      'zod: bound of no use, ^4 already allows 4.6.7',
    ])
    expect((await updatesOf({ zod: '4.6.7' }, { h3 })).problems).toEqual([
      'h3: bound of no use, no template depends on it',
    ])
  })
  test('leaves out a version the package fills in, and reads the rest of the file', async () => {
    const { updates, tokens, read } = await updatesOf({
      '@moifort/stack': '{{STACK_VERSION}}',
      zod: '4.6.6',
    })
    expect({ updates: updates.length, tokens, read }).toEqual({ updates: 1, tokens: 1, read: 1 })
  })
  test('never takes a silent registry for an up to date package', async () => {
    const { updates, problems } = await updatesOf({ unknown: '1.0.0' })
    expect(updates).toEqual([])
    expect(problems).toEqual(['unknown: not verified, the registry did not answer'])
  })
  test('reads the manifests the package ships, and its bounds are complete', async () => {
    const manifests = await templateManifests(packageDir())
    expect(manifests.map(({ path }) => path)).toContain('templates/backend/package.json')
    const names = pinnedIn(manifests).pinned.map(({ name }) => name)
    const file = Bun.file(join(packageDir(), 'scripts/template-bounds.json'))
    for (const [name, { range, reason }] of Object.entries((await file.json()) as Bounds)) {
      expect(names).toContain(name)
      expect(range && reason?.trim()).toBeTruthy()
    }
  })
})
