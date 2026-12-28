import { describe, expect, test } from 'bun:test'
import { refusedGhCommands } from './prose'

describe('gh commands an older gh refuses', () => {
  test.each([
    'Read them (`gh pr checks <n> --json name,state`).',
    'gh pr checks 12 -R a/b \\\n  --json name',
  ])('finds %j', (text) => {
    expect(refusedGhCommands(text)).toHaveLength(1)
  })
  test.each([
    '`gh pr checks <n> --watch`',
    '`gh pr view <n> --json statusCheckRollup`',
    '`gh pr checks <n>`, then `gh run view <id> --json jobs`',
    'gh pr checks 12 | tee log; gh pr view 12 --json title',
  ])('leaves %j', (text) => {
    expect(refusedGhCommands(text)).toEqual([])
  })
})
