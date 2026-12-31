import { describe, expect, test } from 'bun:test'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startAi } from './ai'
import { answerTo, PROSE, type Schema, schemaIn } from './ai-answers'
import { buildServer } from './build'
import { keptAt, localDay, pruneOldEntries, serverBuildKey, snapshotKey } from './cache'
import { javaVersionIn } from './emulators'
import { dataFrom, PROJECT_ID, settingsWith } from './project'
import { portsOf } from './space'

const root = join(import.meta.dir, '../..')
const freePort = () => {
  const probe = Bun.listen({ hostname: '127.0.0.1', port: 0, socket: { data() {} } })
  const { port } = probe
  probe.stop(true)
  return port
}
const inFolder = async (play: (dir: string) => Promise<void> | void) => {
  const dir = mkdtempSync(join(tmpdir(), 'local-test-'))
  try {
    await play(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING' },
    kind: { type: 'string', enum: ['red', 'white'] },
    year: { type: ['integer', 'null'] },
    tags: { type: 'ARRAY', items: { type: 'STRING' } },
    sure: { type: 'boolean' },
  },
}

describe('the simulated models', () => {
  test('answer in the shape asked for, however its types are written', () => {
    expect(answerTo(SCHEMA)).toEqual({
      name: PROSE,
      kind: 'red',
      year: 1,
      tags: [PROSE, `${PROSE} (2)`, `${PROSE} (3)`],
      sure: true,
    })
  })

  test('give a field the project knows its own value', () => {
    expect(answerTo(SCHEMA, { year: () => 1999, name: () => null })).toMatchObject({
      name: null,
      year: 1999,
    })
  })

  test('fill a value written as one of several shapes, null among them', () => {
    const orNull = { anyOf: [{ type: 'null' }, { type: 'string', enum: ['red'] }] }
    expect(answerTo({ type: 'object', properties: { kind: orNull } })).toEqual({ kind: 'red' })
  })

  test('read the shape written at the end of a prompt, and nothing in another prompt', () => {
    const schema = { type: 'object', properties: { name: { type: 'string' } } }
    expect(schemaIn(`Look for it.\n${JSON.stringify(schema)}`)).toEqual(schema)
    expect(schemaIn('Look for it.')).toBeUndefined()
    expect(schemaIn('Look for it.\n{"type":"object" and more')).toBeUndefined()
  })

  test('speak as each provider does, and fail as each does', async () => {
    const port = freePort()
    const ai = startAi(port)
    const post = async (path: string, body: unknown) => {
      const response = await fetch(`http://127.0.0.1:${port}${path}`, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      return { status: response.status, body: await response.json() }
    }
    const gemini = () =>
      post('/v1beta/models/any:generateContent', {
        contents: [{ parts: [{ text: 'Read.' }] }],
        generationConfig: { responseSchema: SCHEMA },
      })
    const claude = (more: object) =>
      post('/v1/messages', { messages: [{ role: 'user', content: 'Read.' }], ...more })
    try {
      const { body } = await gemini()
      expect(JSON.parse(body.candidates[0].content.parts[0].text)).toEqual(answerTo(SCHEMA))
      const asText = await claude({ output_config: { format: { schema: SCHEMA } } })
      expect(JSON.parse(asText.body.content[0].text)).toEqual(answerTo(SCHEMA))
      const asTool = await claude({
        tools: [{ name: 'record', input_schema: SCHEMA }],
        tool_choice: { type: 'tool', name: 'record' },
      })
      expect(asTool.body.content[0]).toMatchObject({ name: 'record', input: answerTo(SCHEMA) })

      await fetch(`http://127.0.0.1:${port}/mode/refused`, { method: 'POST' })
      expect((await gemini()).status).toBe(429)
      expect((await claude({})).status).toBe(400)
      await fetch(`http://127.0.0.1:${port}/mode/down`, { method: 'POST' })
      expect((await gemini()).status).toBe(503)
      await fetch(`http://127.0.0.1:${port}/mode/garbled`, { method: 'POST' })
      const garbled = (await gemini()).body.candidates[0].content.parts[0].text
      expect(() => JSON.parse(garbled)).toThrow()
    } finally {
      await ai.stop(true)
    }
  })
})

describe('the accounts', () => {
  const copy = {
    file: '/elsewhere/copy.json.gz',
    load: 'scripts/load-copy.ts',
    account: { letter: 'c', uid: 'e2e-c', email: 'c@sample.test', holds: 'a real one' },
  }

  test('have a letter each', () => {
    const letters = dataFrom(() => false).accounts.map(({ letter }) => letter)
    expect(new Set(letters).size).toBe(letters.length)
  })

  test('begin with the real copy where the machine has it, and do without elsewhere', () => {
    const here = dataFrom(() => true, copy)
    expect(here.accounts[0]).toEqual(copy.account)
    expect(here.steps.at(-1)).toEqual([copy.load, copy.file])
    expect(dataFrom(() => false, copy)).toEqual(dataFrom(() => false, undefined))
  })
})

describe('the spaces', () => {
  test('share no port, with one another nor with the end-to-end suites', () => {
    const ports = Array.from({ length: 9 }, (_, space) => Object.values(portsOf(space + 1))).flat()
    expect(new Set([...ports, 3000, 8080, 9099, 4400, 4500]).size).toBe(ports.length + 5)
  })
})

describe('the server compiled by Bun', () => {
  // Nitro's own bundler is not used: an update of Nitro that breaks this is seen here.
  test(
    'starts and answers',
    () =>
      inFolder(async (dir) => {
        const folder = join(dir, 'server')
        await buildServer(root, folder)
        const port = freePort()
        const server = Bun.spawn(['bun', '--no-env-file', join(folder, 'server/index.mjs')], {
          // Emulators nobody runs: the schema loads and answers without a document.
          env: {
            PATH: process.env.PATH,
            HOME: process.env.HOME,
            PORT: String(port),
            GCLOUD_PROJECT: PROJECT_ID,
            FIRESTORE_EMULATOR_HOST: '127.0.0.1:1',
            FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:1',
            NITRO_DEV_USER_ID: 'e2e-b',
            ...settingsWith('http://127.0.0.1:1'),
          },
          stdio: ['ignore', 'ignore', 'ignore'],
        })
        try {
          const ask = (path: string) =>
            fetch(`http://127.0.0.1:${port}${path}`, {
              headers: { 'apollo-require-preflight': 'true' },
            })
          const answer = async () => (await ask('/app-config').catch(() => undefined))?.status
          let status = await answer()
          for (let tries = 0; status === undefined && tries < 200; tries += 1) {
            await Bun.sleep(50)
            status = await answer()
          }
          expect(status).toBe(200)
          const typename = await ask('/graphql?query=%7B__typename%7D')
          expect(await typename.json()).toMatchObject({ data: { __typename: 'Query' } })
        } finally {
          server.kill()
          await server.exited
        }
      }),
    60_000,
  )

  test('is kept under a key that does not move by itself', () => {
    expect(serverBuildKey(root)).toHaveLength(16)
    expect(serverBuildKey(root)).toBe(serverBuildKey(root))
  })
})

describe('the local caches', () => {
  test('make the data again on another day, for another project and from another file', () =>
    inFolder((dir) => {
      const file = join(dir, 'copy.json')
      writeFileSync(file, 'one')
      const keyOf = (change: object = {}) =>
        snapshotKey({ root, projectId: 'demo-a', files: [], day: '2026-12-30', ...change })
      const keys = [
        keyOf(),
        keyOf({ day: '2026-12-31' }),
        keyOf({ projectId: 'demo-b' }),
        keyOf({ files: ['scripts/e2e-seed.ts'] }),
        keyOf({ files: [file] }),
      ]
      writeFileSync(file, 'another')
      keys.push(keyOf({ files: [file] }))
      expect(new Set(keys).size).toBe(6)
      expect(keyOf()).toBe(keys[0] ?? '')
      expect(localDay(new Date(2026, 11, 30))).toBe('2026-12-30')
    }))

  test('keep what was made whole, and nothing of what failed', () =>
    inFolder(async (dir) => {
      const failed = keptAt(join(dir, 'a'), 2, async (staging) => {
        writeFileSync(join(staging, 'half'), '')
        throw new Error('stopped')
      })
      expect(await failed.catch((error: Error) => error.message)).toBe('stopped')
      expect(readdirSync(dir)).toEqual([])
      const write = async (staging: string) => writeFileSync(join(staging, 'f'), 'whole')
      expect(await keptAt(join(dir, 'a'), 2, write)).toBe(false)
      expect(await keptAt(join(dir, 'a'), 2, write)).toBe(true)
      expect(readFileSync(join(dir, 'a/f'), 'utf8')).toBe('whole')
    }))

  test('let two starts make the same thing at once', () =>
    inFolder(async (dir) => {
      const both = Promise.withResolvers<void>()
      let making = 0
      const make = async (staging: string) => {
        making += 1
        if (making === 2) both.resolve()
        await both.promise
        writeFileSync(join(staging, 'f'), 'whole')
      }
      const start = () => keptAt(join(dir, 'a'), 2, make)
      expect(await Promise.all([start(), start()])).toEqual([false, false])
      expect(readdirSync(dir)).toEqual(['a'])
      expect(readFileSync(join(dir, 'a/f'), 'utf8')).toBe('whole')
    }))

  test('leave what another start is making, and drop what a killed one left', () =>
    inFolder((dir) => {
      for (const name of ['a.tmp-now', 'a.tmp-old']) mkdirSync(join(dir, name))
      utimesSync(join(dir, 'a.tmp-old'), 1_000, 1_000)
      pruneOldEntries(dir, 0)
      expect(readdirSync(dir)).toEqual(['a.tmp-now'])
    }))

  test('drop the oldest, never the one in use', () =>
    inFolder((dir) => {
      for (const [name, sec] of [
        ['old', 1_000],
        ['mid', 2_000],
        ['new', 3_000],
        ['used', 500],
      ] as const) {
        mkdirSync(join(dir, name))
        utimesSync(join(dir, name), sec, sec)
      }
      pruneOldEntries(dir, 2, 'used')
      expect(existsSync(join(dir, 'used'))).toBe(true)
      expect(readdirSync(dir).sort()).toEqual(['mid', 'new', 'used'])
    }))
})

describe('Java', () => {
  test('is told by its major version, as old ones write it too', () => {
    expect(javaVersionIn('openjdk version "21.0.13" 2026-10-20 LTS')).toBe(21)
    expect(javaVersionIn('openjdk version "26" 2026-03-17')).toBe(26)
    expect(javaVersionIn('java version "1.8.0_431"')).toBe(8)
    expect(javaVersionIn('Unable to locate a Java Runtime.')).toBe(0)
  })
})
