import { describe, expect, test } from 'bun:test'
import { caseBoundDocSearches, undeclaredDelays, unlistedReviews, upgradeSteps } from './changelog'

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

describe('caseBoundDocSearches', () => {
  test.each([
    'drop it (`grep -rnE "holy(a|b)" docs`)',
    '`grep -rnE "push" CLAUDE.md\n  docs --include=\'*.md\'`',
    '`grep -rn "30 minutes" CLAUDE.md docs | grep -i routine`',
    '---\nid: a\ncheck: "! grep -rq \'old name\' docs"\n---\n\nText.',
  ])('refuses %j', (text) => {
    expect(caseBoundDocSearches(text)).toHaveLength(1)
  })
  test.each([
    '`grep -rniE "holy(a|b)" docs`',
    '`grep -r -i "old name" CLAUDE.md docs`',
    '`grep -r --ignore-case "old name" docs`',
    // Code keeps its case, and one file is not a search.
    '`grep -rnE "UIImage" ios --include=*.swift`, then read the docs',
    'check: "! grep -rq \'x\' server"\n---\n\nSee docs/a.md.',
    '`grep -n "x" docs/a.md`',
  ])('accepts %j', (text) => {
    expect(caseBoundDocSearches(text)).toEqual([])
  })
})
