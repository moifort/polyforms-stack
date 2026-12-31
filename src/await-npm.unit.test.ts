import { afterEach, expect, test } from 'bun:test'
import { awaitVersion } from '../scripts/await-npm'

let server: ReturnType<typeof Bun.serve> | undefined
afterEach(() => server?.stop(true))

/** A registry that gives each answer in turn, then the last one for good. */
const registry = (...answers: (number | string[])[]) => {
  const asked: string[] = []
  server = Bun.serve({
    port: 0,
    fetch: ({ url }) => {
      asked.push(new URL(url).pathname)
      const answer = answers[Math.min(asked.length, answers.length) - 1] as number | string[]
      return typeof answer === 'number'
        ? new Response('no', { status: answer })
        : Response.json({ versions: Object.fromEntries(answer.map((version) => [version, {}])) })
    },
  })
  return { asked, address: `http://127.0.0.1:${server.port}` }
}
const wait = (address: string, limitMs = 1000) =>
  awaitVersion('1.2.0', { registry: address, limitMs, pauseMs: 5, say: () => {} })

test('waits for a version npm has not processed yet', async () => {
  const { asked, address } = registry(404, 404, ['1.1.0'], 503, ['1.1.0', '1.2.0'])
  expect(await wait(address)).toBe(true)
  expect(asked).toHaveLength(5)
  expect(asked[0]).toBe('/@moifort%2fstack')
})

test('a version already served passes at once', async () => {
  const { asked, address } = registry(['1.2.0'])
  expect(await wait(address)).toBe(true)
  expect(asked).toHaveLength(1)
})

test('gives up at the limit, on a missing version or a registry that does not answer', async () => {
  const { asked, address } = registry(404)
  expect(await wait(address, 40)).toBe(false)
  expect(asked.length).toBeGreaterThan(1)
  server?.stop(true)
  expect(await wait(address, 20)).toBe(false)
})
