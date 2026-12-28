import { describe, expect, test } from 'bun:test'
import { missingFrom, nodeSetup } from '../scripts/rehearse-publish'

const workflow = (uses: string, node: number) =>
  `jobs:\n  a:\n    steps:\n      - uses: actions/checkout@v7\n      - uses: ${uses}\n        with:\n          node-version: ${node}\n`

describe('the publish rehearsal', () => {
  test('reads the Node a workflow sets up', () => {
    const setup = nodeSetup(workflow('actions/setup-node@v7', 26))
    expect(setup).toEqual({ uses: 'actions/setup-node@v7', with: { 'node-version': 26 } })
    expect(nodeSetup(workflow('actions/setup-node@v7', 24))).not.toEqual(setup)
    expect(() => nodeSetup(workflow('oven-sh/setup-bun@v2', 26))).toThrow('found 0')
  })
  test('names the files a package lost', () => {
    expect(missingFrom(['a', 'b'], ['a'])).toEqual([])
    expect(missingFrom(['a'], ['a', 'hooks/b.sh'])).toEqual(['hooks/b.sh'])
  })
})
