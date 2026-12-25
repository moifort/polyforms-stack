import { describe, expect, test } from 'bun:test'
import { undeclaredDelays, unlistedReviews, upgradeSteps } from './changelog'

const changelog = `# Changelog

## 1.4.0 (2026.12.24)

### Upgrade
- \`listed\` (**review**): read it.
- Look at the schedule
  (**review**) of the nightly run.
- Run \`bunx stack sync\`.

## 1.2.0 (2026.12.22)

### Upgrade
- An older step (**review**) from before the rule.
`

describe('unlistedReviews', () => {
  test('names a step with a risk and no migration, since the rule exists', () => {
    expect(unlistedReviews(changelog, [{ id: 'listed', version: '1.4.0' }])).toEqual([
      'CHANGELOG.md: 1.4.0 has a step without a migration: Look at the schedule (**review**) of the nightly run.',
    ])
  })
  test('a migration of another version does not carry it', () => {
    expect(unlistedReviews(changelog, [{ id: 'listed', version: '1.3.0' }])).toHaveLength(2)
  })
  test('joins a bullet written on several lines', () => {
    expect(upgradeSteps(changelog)[0]?.steps[1]).toBe(
      'Look at the schedule (**review**) of the nightly run.',
    )
  })
})

describe('undeclaredDelays', () => {
  const diff = (before: string, after: string) =>
    `diff --git a/routines/e2e.md b/routines/e2e.md\n--- a/routines/e2e.md\n+++ b/routines/e2e.md\n@@ -1 +1 @@\n${before ? `-${before}\n` : ''}+${after}\n`
  test('asks for the change of a time limit or of a cadence', () => {
    expect(undeclaredDelays(diff('20 minutes at most', '40 minutes at most'), [])).toEqual([
      'routines/e2e.md',
    ])
    expect(undeclaredDelays(diff('cadence: "0 7 * * *"', 'cadence: "0 5 * * *"'), [])).toHaveLength(
      1,
    )
  })
  test('accepts it once said, a rewording, and a delay that is new', () => {
    const said = ['- Routine routines/e2e.md: 20 to 40 minutes']
    expect(undeclaredDelays(diff('20 minutes at most', '40 minutes at most'), said)).toEqual([])
    expect(undeclaredDelays(diff('at most 20 minutes', '20 minutes at most'), [])).toEqual([])
    expect(undeclaredDelays(diff('', 'wait 5 s'), [])).toEqual([])
  })
})
