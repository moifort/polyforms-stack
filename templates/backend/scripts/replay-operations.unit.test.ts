import { describe, expect, test } from 'bun:test'
import * as graphql from 'graphql'
import { differences, type Judge, operationsIn } from './replay-operations'

describe('the operations an app sends', () => {
  test('carry the fragments they reach, wherever they are written, and no other', () => {
    const sent = operationsIn(
      [
        'query Library { books { ...Row } }\nquery Me { me { id } }',
        'fragment Row on Book { title author { ...Name } }',
        'fragment Name on Author { name }\nfragment Unused on Book { id }',
      ],
      graphql,
    )
    expect([...sent.values()]).toEqual(['Library', 'Me'])
    const [library = '', me] = [...sent.keys()]
    expect(library).toContain('fragment Row on Book')
    expect(library).toContain('fragment Name on Author')
    expect(library).not.toContain('Unused')
    expect(me).not.toContain('fragment')
  })

  test('are counted once when two releases send the same', () => {
    const now = operationsIn(['query Me { me { id } }'], graphql)
    const before = operationsIn(['query Me {\n  me {\n    id\n  }\n}\n'], graphql)
    expect([...now.keys()]).toEqual([...before.keys()])
  })
})

describe('what two versions answer', () => {
  const refusing =
    (...names: string[]): Judge =>
    async (query) =>
      names.includes(query) ? 'too much work' : undefined
  const operations = new Map(['a', 'b', 'c'].map((query) => [query, query.toUpperCase()]))

  test('names the operation the new one alone refuses', async () => {
    expect(await differences(operations, refusing('c'), refusing('b', 'c'))).toEqual({
      refused: [{ name: 'B', why: 'too much work' }],
      accepted: [],
      invalid: 1,
    })
  })

  test('an old operation both refuse is no difference', async () => {
    const { refused, accepted } = await differences(operations, refusing('a'), refusing('a'))
    expect([refused, accepted]).toEqual([[], []])
  })
})
