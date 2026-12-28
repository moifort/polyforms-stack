import { describe, expect, test } from 'bun:test'
import { StackConfig } from './config'

describe('stack.config.json', () => {
  test('keeps the keys the CLI does not know, and fills the missing ones', () => {
    expect(StackConfig.parse({ stacks: ['ios'], local: { note: 'kept' } })).toEqual({
      stacks: ['ios'],
      placeholders: {},
      exclude: [],
      local: { note: 'kept' },
    })
  })

  test('refuses an unknown stack and a time that does not exist', () => {
    expect(StackConfig.safeParse({ stacks: ['desktop'] }).success).toBe(false)
    const ops = (time: string) => ({
      ops: { enabled: true, profile: 'production', overrides: { audit: { time } } },
    })
    expect(StackConfig.safeParse(ops('24:00')).success).toBe(false)
    expect(StackConfig.safeParse(ops('23:59')).success).toBe(true)
  })
})
