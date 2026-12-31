import { afterEach, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** The module as a build compiles it: `import.meta.dev` is written in, never read. */
const builtWith = async (dev: boolean): Promise<typeof import('~/system/ai-origin')> => {
  const outdir = mkdtempSync(join(tmpdir(), 'ai-origin-'))
  try {
    const { outputs } = await Bun.build({
      entrypoints: [join(import.meta.dir, 'ai-origin.ts')],
      define: { 'import.meta.dev': String(dev) },
      outdir,
    })
    return await import(outputs[0]?.path ?? '')
  } finally {
    rmSync(outdir, { recursive: true, force: true })
  }
}

afterEach(() => {
  delete process.env.NITRO_AI_SIMULATOR_URL
})

test('in production, the setting changes nothing', async () => {
  const { aiOriginOf, isAiSimulated } = await builtWith(false)
  process.env.NITRO_AI_SIMULATOR_URL = 'http://127.0.0.1:3201'
  expect(isAiSimulated()).toBe(false)
  expect(aiOriginOf('https://models.example')).toBe('https://models.example')
})

test('in a development build, the models are asked at the address of the simulator, when there is one', async () => {
  const { aiOriginOf, isAiSimulated } = await builtWith(true)
  expect(isAiSimulated()).toBe(false)
  expect(aiOriginOf('https://models.example')).toBe('https://models.example')
  process.env.NITRO_AI_SIMULATOR_URL = 'http://127.0.0.1:3201/'
  expect(isAiSimulated()).toBe(true)
  expect(aiOriginOf('https://models.example')).toBe('http://127.0.0.1:3201')
})
