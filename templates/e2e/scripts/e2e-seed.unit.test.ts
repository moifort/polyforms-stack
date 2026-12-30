import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// A journey looks for what the seed wrote by its name, once a night, on a screen. It says so in its
// header, `# seed: <text>`, so that a name changed on one side only is found here instead.

const root = join(import.meta.dir, '..')
const seed = readFileSync(join(import.meta.dir, 'e2e-seed.ts'), 'utf8')

const flows = ['ios/e2e/flows', 'android/e2e/flows'].flatMap((folder) =>
  existsSync(join(root, folder))
    ? readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.yaml'))
        .map((file) => join(folder, file))
    : [],
)

const namedIn = (flow: string) =>
  [...readFileSync(join(root, flow), 'utf8').matchAll(/^# seed: (.+)$/gm)].map(([, text]) =>
    String(text).trim(),
  )

describe('the seed of the local stack', () => {
  test('holds every text a journey says it looks for', () => {
    const missing = flows.flatMap((flow) =>
      namedIn(flow)
        .filter((text) => !seed.includes(text))
        .map((text) => `${flow}: ${text}`),
    )
    expect(missing).toEqual([])
  })

  test('no journey names a text it does not look for', () => {
    const idle = flows.flatMap((flow) => {
      const steps = readFileSync(join(root, flow), 'utf8').replace(/^\s*#.*$/gm, '')
      return namedIn(flow)
        .filter((text) => !steps.includes(text))
        .map((text) => `${flow}: ${text}`)
    })
    expect(idle).toEqual([])
  })
})
