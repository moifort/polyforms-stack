import { describe, expect, test } from 'bun:test'
import { strandedLinks } from './links'

const from = (path: string, text: string, accepted = {}) =>
  strandedLinks([{ path, text }], accepted)

describe('a link between two files of the package', () => {
  test('is refused when a project can receive the first without the second', () => {
    const [problem, ...others] = from(
      'rules/09-backend.md',
      'See [the calls](13-ai.md#paid-calls), and [again](13-ai.md).',
    )
    expect(problem).toStartWith('rules/09-backend.md (backend) links to rules/13-ai.md (ai)')
    expect(others).toEqual([])
    expect(from('rules/01-workflow.md', '[a](10-ios.md)')).toHaveLength(1)
    expect(from('rules/18-design.md', '[a](10-ios.md)')).toHaveLength(1)
    expect(from('routines/daily-health.md', '[a](../rules/10-ios.md)')).toHaveLength(1)
  })

  test.each([
    ['a file every project receives', 'rules/09-backend.md', '[a](04-push.md#before)'],
    ['a file its own stack brings', 'rules/11-ops.md', '[a](09-backend.md)'],
    ['one of the stacks of the target', 'rules/10-ios.md', '[a](12-ci.md) [b](18-design.md)'],
    ['a routine to a rule of its stack', 'routines/daily-health.md', '[a](../rules/11-ops.md)'],
    ['itself and the web', 'rules/13-ai.md', '[a](#paid) [b](https://a.b/13-ai.md)'],
  ])('is accepted towards %s', (_, path, text) => {
    expect(from(path, text)).toEqual([])
  })

  test('is accepted by its pair alone, and an exception nothing uses is named', () => {
    const accepted = { 'rules/09-backend.md': { 'rules/13-ai.md': 'the AI calls' } }
    expect(from('rules/09-backend.md', '[a](13-ai.md)', accepted)).toEqual([])
    expect(from('rules/09-backend.md', '[a](13-ai.md) [b](10-ios.md)', accepted)).toHaveLength(1)
    expect(from('rules/09-backend.md', 'nothing', accepted)).toEqual([
      'src/links.ts: accepts rules/09-backend.md to rules/13-ai.md, which is no such link any more',
    ])
  })
})
