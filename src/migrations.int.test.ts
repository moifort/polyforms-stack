import { expect, test } from 'bun:test'
import { migrationsBetween, readMigrations } from './migrations'
import { packageDir } from './package'

test('an upgrade from 1.2.0 to 1.3.0 lists the review of the nightly end-to-end run', async () => {
  const all = await readMigrations(packageDir())
  const listed = (stacks: Parameters<typeof migrationsBetween>[3]) =>
    migrationsBetween(all, '1.2.0', '1.3.0', stacks).map(({ id, risk }) => [id, risk])
  expect(listed(['backend', 'ios', 'e2e'])).toEqual([['e2e-runs-nightly', 'review']])
  expect(listed(['backend'])).toEqual([])
})
