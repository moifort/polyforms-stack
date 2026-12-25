import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { chmod, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { packageDir } from './package'

// The scripts a project receives, played on a project of a few files.
let project: string
beforeEach(async () => {
  project = await mkdtemp(join(tmpdir(), 'stack-scripts-'))
})
afterEach(() => rm(project, { recursive: true, force: true }))

const write = async (path: string, text: string) => {
  await mkdir(dirname(join(project, path)), { recursive: true })
  await Bun.write(join(project, path), text)
}
const install = async (stack: string, script: string) => {
  const text = await Bun.file(join(packageDir(), 'templates', stack, 'scripts', script)).text()
  await write(`scripts/${script}`, text.replace(/\{\{APP_NAME\}\}/g, 'Sample'))
}
const run = (command: string[], env: Record<string, string> = {}) => {
  const { PATH = '' } = process.env
  const done = Bun.spawnSync(command, { cwd: project, env: { PATH, ...env } })
  return { code: done.exitCode, output: done.stdout.toString() + done.stderr.toString() }
}

describe('rules:check on outgoing calls', () => {
  const check = async (name: string, path: string, code: string) => {
    await install('backend', 'check-rules.ts')
    await write(path, code)
    return run(['bun', 'scripts/check-rules.ts', name])
  }
  test.each([
    'await fetch(url)',
    'await fetch(url, {\n  headers: headersOf(token),\n})',
    'await $fetch<Answer>(url, { retry: 1 })',
    'await fetchJson<{ a: string }>(url)',
    'const session = http2.connect(host)',
  ])('refuses %j, which waits for ever', async (code) => {
    const { code: exit, output } = await check('outbound-deadline', 'server/system/a.ts', code)
    expect(exit).toBe(1)
    expect(output).toContain('outbound-deadline')
  })
  test.each([
    'await fetch(url, { signal: AbortSignal.timeout(5000) })',
    'await $fetch<Answer>(url, { timeout: 5000 })',
    'await fetch(urlOf(id), {\n  headers: headersOf(token),\n  signal,\n})',
    '// deadline: set by the caller, in `init`\nawait fetch(url, init)',
    '// fetch(url) is what this replaces',
    'const session = http2.connect(host)\nsession.setTimeout(15000, () => session.destroy())',
    'await repository.fetch(id)',
  ])('accepts %j', async (code) => {
    expect((await check('outbound-deadline', 'server/system/a.ts', code)).output).toBe(
      'rules hold\n',
    )
  })
  test('keeps a bare fetch out of the domains', async () => {
    const call = 'await fetch(url, { signal })'
    expect((await check('direct-fetch', 'server/domain/author/avatar.ts', call)).code).toBe(1)
    await rm(join(project, 'server/domain'), { recursive: true })
    expect((await check('direct-fetch', 'server/system/store/index.ts', call)).code).toBe(0)
  })
})

describe('ios:components on waiting loops', () => {
  const check = async (loop: string) => {
    await install('ios', 'check-ios-components.ts')
    await write('ios/Sample/Features/Book/Import.swift', `func wait() async {\n${loop}\n}\n`)
    return run(['bun', 'scripts/check-ios-components.ts'])
  }
  test.each([
    'while running {\n  try? await Task.sleep(for: .seconds(1))\n}',
    'for _ in 0..<9 {\n  if done { break }\n  try? await Task.sleep(for: .seconds(1))\n}',
    'while running { // reads Task.isCancelled\n  try? await Task.sleep(for: .seconds(1))\n}',
  ])('refuses %j', async (loop) => {
    const { code, output } = await check(loop)
    expect(code).toBe(1)
    expect(output).toContain('Import.swift:2: waits with try? await Task.sleep')
  })
  test.each([
    'while running, !Task.isCancelled {\n  try? await Task.sleep(for: .seconds(1))\n}',
    'while running {\n  try await Task.sleep(for: .seconds(1))\n}',
    'repeat {\n  try? await Task.sleep(for: .seconds(1))\n} while !Task.isCancelled',
    '// never cancelled: the app-long poll\nwhile true {\n  try? await Task.sleep(for: .seconds(1))\n}',
    'try? await Task.sleep(for: .seconds(1))',
    'button { try? await Task.sleep(for: .seconds(1)) }\nbutton { try? await Task.sleep(for: .seconds(1)) }',
    'repeat {\n  step()\n} while !done\nbutton { try? await Task.sleep(for: .seconds(1)) }',
  ])('accepts %j', async (loop) => {
    expect((await check(loop)).code).toBe(0)
  })
})

describe('the App Store Connect settings', () => {
  const check = async (env: Record<string, string>) => {
    await install('ios', 'testflight.ts')
    return run(['bun', 'scripts/testflight.ts', 'check', '1.0', '12'], env)
  }
  test('names every missing one at once, never a value', async () => {
    const none = await check({})
    expect(none.code).toBe(1)
    expect(none.output).toContain('missing: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8')
    const one = await check({ ASC_ISSUER_ID: 'dummy-issuer' })
    expect(one.output).toContain('missing: ASC_KEY_ID, ASC_KEY_P8')
    expect(one.output).not.toContain('dummy-issuer')
  })
  test('goes on once the three are set', async () => {
    // Stops at the signature, before any request: the key is not one.
    const all = await check({ ASC_KEY_ID: 'a', ASC_ISSUER_ID: 'b', ASC_KEY_P8: 'c' })
    expect(all.code).not.toBe(0)
    expect(all.output).not.toContain('settings missing')
  })
})

describe('check-tests-ran', () => {
  const check = async (summary: object) => {
    await install('ios', 'check-tests-ran.sh')
    await write('bin/xcrun', `#!/bin/sh\necho '${JSON.stringify(summary)}'\n`)
    await chmod(join(project, 'bin/xcrun'), 0o755)
    return run(['bash', 'scripts/check-tests-ran.sh', 'unit.xcresult'], {
      PATH: `${project}/bin:${process.env.PATH}`,
    })
  }
  test('refuses a run without a test', async () => {
    expect((await check({ totalTestCount: 0 })).code).toBe(1)
    expect((await check({})).code).toBe(1)
    expect(await check({ totalTestCount: 12 })).toEqual({ code: 0, output: 'Tests run: 12\n' })
  })
})

describe('board-texts', () => {
  test('lists the texts the app no longer says, and never fails', async () => {
    await install('ios', 'board-texts.ts')
    const value = (text: string) => ({ stringUnit: { state: 'translated', value: text } })
    await write(
      'ios/Sample/Localizable.xcstrings',
      JSON.stringify({
        strings: {
          'Ajouter à la cave': { localizations: { en: value('Add to the cellar') } },
          '%lld bouteilles': {},
          '%@': {},
          "L'historique": {},
        },
      }),
    )
    await write(
      'board/production/add.html',
      `<style>.a{content:"Rien"}</style><h1>Ajouter <b>à la cave</b></h1>
       <p>12 bouteilles</p><p>L’historique</p><p data-sample>Un <i>titre</i> d'exemple</p>
       <button>Choisir une photo</button><!-- Un commentaire -->`,
    )
    await write('board/prototypes/new.html', '<p>Une idée</p>')
    const { code, output } = run([
      'bun',
      'scripts/board-texts.ts',
      'board',
      '--skip',
      'prototypes/**',
    ])
    expect(output).toBe(
      'production/add.html\n  Choisir une photo\n1 text(s) the app does not say, in 1 artboard file(s)\n',
    )
    expect(code).toBe(0)
  })
})
