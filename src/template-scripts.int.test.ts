import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { chmod, mkdir, mkdtemp, rm, utimes } from 'node:fs/promises'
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

describe('rules:check on swallowed failures', () => {
  const check = async (code: string, path = 'server/domain/scan/index.ts') => {
    await install('backend', 'check-rules.ts')
    await write(path, code)
    return run(['bun', 'scripts/check-rules.ts', 'swallowed-failure'])
  }
  test.each([
    'repository.save(scan).catch(() => {})',
    'await repository\n  .save(scan)\n  .catch((error) => {\n  })',
    'save(scan).catch(async _ => { /* later */ })',
    'save(scan).catch(() => {\n  // nothing to do\n})',
    // The reason of one is not the reason of the next.
    '// ignored: warms a cache\nwarm().catch(() => {})\nsave(scan).catch(() => {})',
  ])('refuses %j', async (code) => {
    const { code: exit, output } = await check(code)
    expect(exit).toBe(1)
    expect(output).toContain('1 line(s) break a rule')
  })
  test.each([
    "save(scan).catch((error) => logger.warn('scan not kept', { error }))",
    "save(scan).catch((error) => {\n  logger.warn('scan not kept', { error })\n})",
    'const found = await read(id).catch(() => undefined)',
    'const found = await read(id).catch(() => ({}))',
    '// ignored: warms a cache, the next request reads for itself\nvoid warm().catch(() => {})',
    'void warm().catch(() => {\n  // ignored: the next request reads for itself\n})',
    '// save(scan).catch(() => {}) is what this replaces',
  ])('accepts %j', async (code) => {
    expect((await check(code)).output).toBe('rules hold\n')
  })
  test('leaves the tests alone', async () => {
    const code = 'save(scan).catch(() => {})'
    expect((await check(code, 'server/domain/scan/index.int.test.ts')).code).toBe(0)
  })
})

describe('the Android symbols', () => {
  const app = 'android/app/src/main/java/app/sample'
  const table = (...names: string[]) =>
    `fun iconOf(name: String) = when (name) {\n${names.join('\n')}\n  else -> Icons.Outlined.Circle\n}\n`
  const check = async (code: string, ...entries: string[]) => {
    await install('android', 'check-android-components.ts')
    if (entries.length > 0) await write(`${app}/shared/Symbols.kt`, table(...entries))
    await write(`${app}/features/home/HomeScreen.kt`, code)
    return run(['bun', 'scripts/check-android-components.ts'])
  }
  const moon = '  "moon",\n  "moon.fill" -> Icons.Filled.DarkMode'

  test.each([
    ['text.alignleft', 'Row("Synopsis", "text.alignleft")'],
    ['book', 'Symbol("book")'],
    ['book', 'Symbol(\n  name = "book",\n)'],
    ['flame', 'Label(text, systemImage = "flame")'],
  ])('names %s and its file when no table has it', async (name, code) => {
    const { code: exit, output } = await check(`// one\n${code}\n`, moon)
    expect(exit).toBe(1)
    expect(output).toMatch(
      new RegExp(`home/HomeScreen\\.kt:[23]: the symbol "${name}" has no Android icon`),
    )
    expect(output).toContain('1 rule(s) broken')
  })
  test('an entry taken out of the table fails, in one of two tables too', async () => {
    const code = 'Symbol("moon")\nRow("Dark", "moon.fill")\nRow("Wine", "wineglass.fill")\n'
    const wine = `val wines = mapOf("wineglass.fill" to Icons.Filled.WineBar)\n`
    await write(`${app}/shared/SampleSymbols.kt`, wine)
    const whole = await check(code, moon)
    expect(whole.output).toContain('3 symbols in 2 table(s), none missing')
    expect(whole.code).toBe(0)
    await rm(join(project, app, 'shared/SampleSymbols.kt'))
    expect((await check(code, moon)).output).toContain('"wineglass.fill" has no Android icon')
  })
  test.each([
    'val store = "amazon.fr"',
    'val file = "strings.json"',
    'val name = "com.android.vending"',
    'val address = "127.0.0.1"',
    'val key = "reader.theme" // not a symbol',
    '// Row("Old", "text.alignleft")',
    'Row(title, "book.$state")',
    'val title = "Moon. Sun."',
  ])('accepts %j', async (code) => {
    const { code: exit, output } = await check(`${code}\n`, moon)
    expect(output).toContain('A name built at run time is not seen')
    expect(exit).toBe(0)
  })
  test('skips a project without a table', async () => {
    const { code, output } = await check('Symbol("book")\n')
    expect(output).toContain('the symbols are not checked')
    expect(code).toBe(0)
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
    'for x: Int in xs {\n  try? await Task.sleep(for: .seconds(x))\n}',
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
    'func open(for item: Item, x: Int) {\n  try? await Task.sleep(for: .seconds(1))\n}',
    'func open(\n  _ x: Int,\n  for item: Item = .first\n) {\n  try? await Task.sleep(for: .seconds(1))\n}',
    'button { try? await Task.sleep(for: .seconds(1)) }\nbutton { try? await Task.sleep(for: .seconds(1)) }',
    'repeat {\n  step()\n} while !done\nbutton { try? await Task.sleep(for: .seconds(1)) }',
  ])('accepts %j', async (loop) => {
    expect((await check(loop)).code).toBe(0)
  })
})

describe('Deploy deciding whether Terraform applies', () => {
  const git = (...args: string[]) => {
    const { code, output } = run(['git', '-c', 'user.name=t', '-c', 'user.email=t@t', ...args])
    if (code !== 0) throw Error(output)
    return output.trim()
  }
  const commit = async (path: string) => {
    await write(path, crypto.randomUUID())
    git('add', path)
    git('commit', '-qm', path)
    return git('rev-parse', 'HEAD')
  }
  type Run = { event?: string; head_sha: string; run_started_at: string }
  /** The step as the workflow holds it, with GitHub answering `runs` and the service there. */
  const decide = async (runs: Run[] | 'refused', event = 'push') => {
    const deploy = Bun.file(join(packageDir(), 'templates/backend/.github/workflows/deploy.yml'))
    const workflow = Bun.YAML.parse((await deploy.text()).replaceAll('{{APP_SLUG}}', 'sample')) as {
      jobs: { deploy: { steps: { id?: string; run?: string }[] } }
    }
    const step = workflow.jobs.deploy.steps.find(({ id }) => id === 'plan-mode')?.run as string
    await write('runs.json', JSON.stringify({ workflow_runs: runs }))
    // `gh api <path> --jq <filter>`
    const gh = runs === 'refused' ? 'exit 1' : 'exec jq -r "$4" runs.json'
    await write('bin/gh', `#!/bin/sh\n${gh}\n`)
    await write('bin/gcloud', '#!/bin/sh\nexit 0\n')
    for (const name of ['gh', 'gcloud']) await chmod(join(project, 'bin', name), 0o755)
    await rm(join(project, 'output'), { force: true })
    const { code, output } = run(['bash', '-c', step], {
      PATH: `${project}/bin:${process.env.PATH}`,
      GITHUB_EVENT_NAME: event,
      GITHUB_REPOSITORY: 'a/b',
      GITHUB_SHA: git('rev-parse', 'HEAD'),
      GITHUB_OUTPUT: join(project, 'output'),
      PROJECT_ID: 'sample',
    })
    expect({ code, output }).toMatchObject({ code: 0 })
    return (await Bun.file(join(project, 'output')).text()).trim()
  }
  const at = (head_sha: string, hour: number, event = 'push'): Run => ({
    event,
    head_sha,
    run_started_at: `2026-12-26T${String(hour).padStart(2, '0')}:00:00Z`,
  })
  let deployed: string
  beforeEach(async () => {
    git('init', '-q')
    deployed = await commit('infra/main.tf')
  })

  test('a push of code alone after a deploy only rolls the image out', async () => {
    await commit('server/a.ts')
    expect(await decide([at(deployed, 8)])).toBe('need_tf=false')
    expect(await decide([at(deployed, 8)], 'workflow_dispatch')).toBe('need_tf=true')
  })
  test.each(['infra/index.tf', 'firestore.indexes.json', '.github/workflows/deploy.yml'])(
    'applies what a cancelled push left behind in %s',
    async (path) => {
      await commit(path)
      await commit('server/a.ts')
      expect(await decide([at(deployed, 8)])).toBe('need_tf=true')
    },
  )
  test('sees a file that left infra/', async () => {
    git('mv', 'infra/main.tf', 'server.tf')
    git('commit', '-qm', 'move')
    expect(await decide([at(deployed, 8)])).toBe('need_tf=true')
  })
  test('applies when no deploy succeeded, or none can be read', async () => {
    await commit('server/a.ts')
    expect(await decide([])).toBe('need_tf=true')
    expect(await decide('refused')).toBe('need_tf=true')
    expect(await decide([at('0'.repeat(40), 8)])).toBe('need_tf=true')
  })
  test('compares with the run that started last, staging apart', async () => {
    const newer = await commit('infra/index.tf')
    await commit('server/a.ts')
    expect(await decide([at(newer, 9), at(deployed, 8)])).toBe('need_tf=false')
    // The older commit was deployed again: production lacks the index.
    expect(await decide([at(newer, 9), at(deployed, 10)])).toBe('need_tf=true')
    expect(await decide([at(newer, 10, 'pull_request'), at(deployed, 8)])).toBe('need_tf=true')
  })
})

describe('build-ios saving its compilation cache', () => {
  type Steps = { jobs: Record<string, { steps: { name?: string; run?: string }[] }> }
  const save = async (job: string, beforeKb: string) => {
    const file = Bun.file(join(packageDir(), 'templates/ios/.github/workflows/build-ios.yml'))
    const text = (await file.text()).replace(/\{\{[A-Z_]+\}\}/g, 'Sample')
    const { steps } = (Bun.YAML.parse(text) as Steps).jobs[job] as Steps['jobs'][string]
    const step = steps.find(({ name }) => /^Save .*compilation cache$/.test(name ?? ''))
    await write('scripts/ci-cache.sh', '#!/bin/sh\necho "sent $1 $3"\n')
    await chmod(join(project, 'scripts/ci-cache.sh'), 0o755)
    await write('CompilationCache/unit', 'a'.repeat(9_000_000))
    const { code, output } = run(['bash', '-c', step?.run as string], {
      RUNNER_TEMP: project,
      CI_CACHE_BUCKET: 'sample',
      CAS_KEY: 'cas',
      BEFORE_KB: beforeKb,
    })
    expect({ code, output }).toMatchObject({ code: 0 })
    return output.includes('sent save cas')
  }
  test.each(['ios', 'ios-release'])('%s writes it only when none was restored', async (job) => {
    expect(await save(job, '0')).toBe(true)
    // Grown by more than 5 MB, which used to send it again.
    expect(await save(job, '1024')).toBe(false)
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

describe('board-index', () => {
  const frame = (x: number, more = {}) => ({ x, y: 0, w: 400, h: 800, ...more })
  const check = async (index: object, files: Record<string, string>, ...args: string[]) => {
    await install('ios', 'board-index.ts')
    await write('board/canvas.json', JSON.stringify(index))
    for (const [name, html] of Object.entries(files)) await write(`board/${name}.dc.html`, html)
    return run(['bun', 'scripts/board-index.ts', 'board', ...args])
  }

  test('lists the artboards without a place or a rank, and never fails', async () => {
    const index = {
      boards: { 'Home.dc.html': frame(0), 'Popular.dc.html': frame(480) },
      order: ['Home.dc.html'],
    }
    const { code, output } = await check(index, {
      Home: '<dc-import class="bar" name="Tab-bar"></dc-import>',
      Popular: '',
      'Shelf-menu': '',
      'Tab-bar': '',
      'Proto-idea': '',
    })
    expect(output).toBe(
      'Popular.dc.html: no rank\nProto-idea.dc.html: no place, no rank\n' +
        'Shelf-menu.dc.html: no place, no rank\n' +
        '3 artboard(s) the index forgot, 0 overlap(s), in 5 file(s)\n',
    )
    expect(code).toBe(0)
  })

  test('lists the frames that cover each other on one page, the zone left out', async () => {
    const names = ['A', 'B', 'Elsewhere', 'Touching', 'Zone']
    const index = {
      boards: {
        'A.dc.html': frame(0),
        'B.dc.html': frame(399, { page: 'page-1' }),
        'Elsewhere.dc.html': frame(0, { page: 'variants' }),
        'Touching.dc.html': frame(799),
        'Zone.dc.html': { x: -100, y: -100, w: 5000, h: 5000 },
      },
      order: names.map((name) => `${name}.dc.html`),
    }
    const files = Object.fromEntries(names.map((name) => [name, '']))
    const { code, output } = await check(index, files, '--skip', 'Zone*')
    expect(output).toBe(
      'A.dc.html and B.dc.html: one covers the other\n' +
        '0 artboard(s) the index forgot, 1 overlap(s), in 5 file(s)\n',
    )
    expect(code).toBe(0)
  })

  test('a folder without the index is no clean board', async () => {
    await install('ios', 'board-index.ts')
    await write('board/Home.dc.html', '')
    expect(run(['bun', 'scripts/board-index.ts', 'board']).code).toBe(2)
  })
})

describe('board-drawings', () => {
  const git = (...args: string[]) => {
    const { code, output } = run(['git', '-c', 'user.name=t', '-c', 'user.email=t@t', ...args])
    if (code !== 0) throw Error(output)
    return output.trim()
  }
  const commit = async (path: string, text: string) => {
    await write(path, text)
    git('add', path)
    git('commit', '-qm', path)
    return git('rev-parse', 'HEAD')
  }
  const avatars = `struct Avatars: View {
    let people: [String]
    var fullWidth: Bool = false
    var compact = false
    var isEmpty: Bool { people.isEmpty }
    var body: some View {
        Text("decade")
            .font(.system(size: 15, weight: .semibold))
            .background(LinearGradient(colors: [Color(hex: 0xB97182), Color(hex: 0x842A50)]))
    }
}

#Preview { Avatars(people: []).background(Color(hex: 0x123456)) }
`
  const component = 'ios/Sample/Shared/Components/Avatars.swift'
  const check = (since: string) =>
    run(['bun', 'scripts/board-drawings.ts', 'board', '--since', since])
  let before: string
  beforeEach(async () => {
    git('init', '-q')
    await install('ios', 'board-drawings.ts')
    before = await commit('ios/Sample/Shared/Components/Old.swift', '// Color(hex: 0x000000)')
    await commit('ios/Sample/Features/Book/Row.swift', 'struct Row {}')
  })

  test('lists what the board draws otherwise, element by element, and never fails', async () => {
    await commit(component, avatars)
    await write(
      'board/Old-sheet.html',
      `<style>.dot{background:#8a6f7a;font:600 13px/1 system-ui}.other{color:#111111}</style>
       <p style="color:#222222">Outside</p>
       <div data-component="Avatars" data-variant="wide"><i class="dot">CR</i><img src="a.png"></div>
       <p class="other">After</p>`,
    )
    await write(
      'board/Right-sheet.html',
      `<div data-component="Avatars" data-variant="fullWidth compact" style="font-size:15px">
       <i style="background:linear-gradient(#b97182,#842a50ff)">CR</i></div>`,
    )
    const { code, output } = check(before)
    expect(output).toBe(
      'Avatars: colour, code #B97182 #842A50, board #8A6F7A, Old-sheet.html\n' +
        'Avatars: font size, code 15, board 13, Old-sheet.html\n' +
        'Avatars: variant, code fullWidth compact, board wide, Old-sheet.html\n' +
        `3 gap(s), 0 shared component(s) not found, 0 of the features that no artboard names, of 1 changed since ${before.slice(0, 8)}\n`,
    )
    expect(code).toBe(0)
  })

  test('names a variant no artboard shows, and a component none names', async () => {
    await commit(component, avatars)
    await commit('ios/Sample/Shared/Components/Badge.swift', 'struct Badge: View {}')
    await write('board/a.html', '<div data-component="Avatars" data-variant="compact"></div>')
    const { code, output } = check(before)
    expect(output).toBe(
      'Avatars: variant, code fullWidth, board none, no artboard shows it\n' +
        'Badge: artboards not found\n' +
        `1 gap(s), 1 shared component(s) not found, 0 of the features that no artboard names, of 2 changed since ${before.slice(0, 8)}\n`,
    )
    expect(code).toBe(0)
  })

  test('reads the components of the features, and only counts those no artboard names', async () => {
    const path = 'ios/Sample/Features/Book/components/molecules/Avatars.swift'
    await commit(path, avatars)
    await commit('ios/Sample/Features/Book/components/pages/BookPage.swift', 'struct BookPage {}')
    await commit('ios/Sample/Features/Book/BookScreen.swift', 'struct BookScreen {}')
    const drawn = (ground: string) =>
      `<div data-component="Avatars" data-variant="fullWidth compact" style="${ground}">CR</div>`
    const end = `0 shared component(s) not found, 1 of the features that no artboard names, of 2 changed since ${before.slice(0, 8)}\n`
    await write('board/a.html', drawn('background:#8A6F7A'))
    expect(check(before)).toEqual({
      code: 0,
      output: `Avatars: colour, code #B97182 #842A50, board #8A6F7A, a.html\n1 gap(s), ${end}`,
    })
    await write('board/a.html', drawn('background:linear-gradient(#B97182,#842A50)'))
    expect(check(before)).toEqual({ code: 0, output: `0 gap(s), ${end}` })
  })

  test('stops at once when no component changed, and refuses an unknown commit', async () => {
    const { code, output } = check(before)
    expect(output).toBe(`No component changed since ${before.slice(0, 8)}\n`)
    expect(code).toBe(0)
    expect(check('f00dfeed').code).toBe(2)
  })
})

describe('port-texts', () => {
  const swift = 'ios/Sample/Features/Book/BookScreen.swift'
  const kotlin = 'android/app/src/main/java/app/features/book/BookScreen.kt'
  const catalogue = (...keys: string[]) =>
    write(
      'ios/Sample/Localizable.xcstrings',
      JSON.stringify({ strings: Object.fromEntries(keys.map((key) => [key, {}])) }),
    )
  const check = async () => {
    await install('android', 'port-texts.ts')
    return run(['bun', 'scripts/port-texts.ts'])
  }

  test('names a text the Kotlin lost and the Swift file that shows it, and never fails', async () => {
    await catalogue('Premium', 'Fermer', '%lld bouteilles', 'Jamais affiché', '%@')
    await write(swift, 'Text("Premium"); Button("Fermer") {}; Text("\\(count) bouteilles")')
    await write(kotlin, 'Text(L("Premium")); Text(L("%lld bouteilles", count))')
    const found = '"Fermer": Features/Book/BookScreen.swift\n'
    const end = (listed: number, accepted: number) =>
      `${listed} text(s) iOS shows and Android does not, ${accepted} accepted with a reason, of 4 in the catalogue\n`
    expect(await check()).toEqual({ code: 0, output: found + end(1, 0) })

    const exceptions = 'android/texts-not-ported.json'
    await write(exceptions, '{ "Fermer": "the back gesture closes the page" }')
    expect(await check()).toEqual({ code: 0, output: end(0, 1) })
    await write(exceptions, '{ "Fermer": " ", "Premium": "no subscription there" }')
    expect((await check()).output).toBe(
      `${found}${exceptions}: no reason for "Fermer"\n${exceptions}: no longer needed, "Premium"\n${end(1, 0)}`,
    )
  })

  test.each([
    ['a comment', '// Text("Fermer")\n/* "Fermer" /* nested */ "Fermer" */'],
    ['a preview', '#Preview("Fermer") { Page { Text("Fermer") } }'],
    ['a debug build', '#if DEBUG\nText("Fermer")\n#endif'],
    ['another sentence', 'Text("Fermer la page")'],
  ])('asks nothing for a text iOS only has in %s', async (_, code) => {
    await catalogue('Fermer')
    await write(swift, code)
    await write('ios/Sample/Shared/BookFixtures.swift', 'let label = "Fermer"')
    await write(kotlin, '')
    expect((await check()).output).toStartWith('0 text(s)')
  })

  test.each([
    ['a preview', '@Preview\n@Composable\nprivate fun P() { Page { Text("Fermer") } }'],
    [
      'a preview without a block',
      '@Preview\n@Composable\nprivate fun P() = Page("Fermer")\nfun a() {}',
    ],
    ['a comment', '// Text("Fermer")'],
  ])('does not take %s for a port', async (_, code) => {
    await catalogue('Fermer')
    await write(swift, 'Text("🍷 a"); Text("Fermer")\n#if DEBUG\n#else\nText("Fermer")\n#endif')
    await write(kotlin, code)
    expect((await check()).output).toStartWith('"Fermer": ')
  })

  test.each([
    ['cut in two', 'val quote = \'"\'\nText("Le compte sera " +\n    "supprimé.")'],
    [
      'after a preview',
      '@Preview\nfun P() { A() }\n\nfun b() { Text("Le compte sera supprimé.") }',
    ],
    ['inside an interpolation', 'Text("${if (a) "Le compte sera supprimé." else ""}")'],
  ])('finds a ported text %s', async (_, code) => {
    await catalogue('Le compte sera supprimé.')
    await write(swift, 'Text(#"Le compte sera supprimé."#)')
    await write(kotlin, code)
    expect((await check()).output).toStartWith('0 text(s)')
  })

  test('stops when there is nothing to compare', async () => {
    await catalogue('Fermer')
    await write(swift, 'Text("Fermer")')
    expect((await check()).code).toBe(2)
  })
})

describe('check-strings', () => {
  const unit = (value: string) => ({ stringUnit: { state: 'translated', value } })
  const close = { localizations: { en: unit('Close'), fr: unit('Fermer') } }
  const path = 'ios/Sample/Localizable.xcstrings'
  type Settings = { leftOut?: string; languages?: string; flags?: string[] }
  /** Checks a catalogue against what the code says, one file per string. */
  const check = async (
    strings: Record<string, object>,
    said: Record<string, string>,
    { leftOut = '', languages = "['en']", flags = [] }: Settings = {},
  ) => {
    await install('ios', 'check-strings.ts')
    const script = join(project, 'scripts/check-strings.ts')
    const text = await Bun.file(script).text()
    await Bun.write(
      script,
      text
        .replace("  // 'DebugMenu.swift': 'debug builds only',", leftOut)
        .replace("LANGUAGES = ['en']", `LANGUAGES = ${languages}`),
    )
    // `xcrun xcstringstool sync <catalogue> --stringsdata <files>`: each file holds one key, and
    // a key none holds becomes stale.
    await write(
      'bin/xcrun',
      `#!/usr/bin/env bun
const [, , path, , ...files] = process.argv.slice(2)
const catalogue = await Bun.file(path).json()
const said = await Promise.all(files.map(async (file) => (await Bun.file(file).text()).trim()))
for (const key of said) catalogue.strings[key] ??= {}
for (const [key, entry] of Object.entries(catalogue.strings))
  if (!said.includes(key)) entry.extractionState = 'stale'
await Bun.write(path, JSON.stringify(catalogue))`,
    )
    await chmod(join(project, 'bin/xcrun'), 0o755)
    await write(path, JSON.stringify({ sourceLanguage: 'fr', strings, version: '1.0' }))
    await rm(join(project, 'derived'), { recursive: true, force: true })
    for (const [file, key] of Object.entries(said))
      await write(`derived/Debug-iphonesimulator/Sample.build/Objects/${file}.stringsdata`, key)
    return run(['bun', script, 'derived', ...flags], {
      PATH: `${project}/bin:${process.env.PATH}`,
    })
  }

  test('names a sentence without its English, a debug screen left out with its reason', async () => {
    const said = { Page: 'Fermer', DebugMenu: 'Vider le cache' }
    const { code, output } = await check({ Fermer: close }, said)
    expect(code).toBe(1)
    expect(output).toContain('Sample: "Vider le cache": en')
    expect(output).toContain('Sample: "Vider le cache": not in the catalogue')
    expect(output).not.toContain('"Fermer"')
    const leftOut = "'DebugMenu.swift': 'debug builds only',"
    expect(await check({ Fermer: close }, said, { leftOut })).toEqual({
      code: 0,
      output: 'Every string has its French and its en (1).\n',
    })
  })
  test('asks for every language served, and names the ones a string lacks', async () => {
    const languages = "['en', 'de', 'ja']"
    const german = { localizations: { ...close.localizations, de: unit('Schließen') } }
    const { code, output } = await check({ Fermer: german }, { Page: 'Fermer' }, { languages })
    expect(code).toBe(1)
    expect(output).toContain('Sample: "Fermer": ja\n')
  })
  test('asks nothing of a string marked shouldTranslate false, and names it', async () => {
    const strings = { Fermer: close, '%lld / %lld': { shouldTranslate: false } }
    const { code, output } = await check(strings, { Page: 'Fermer', Count: '%lld / %lld' })
    expect(output).toContain('left as they are (1):\n  Sample: "%lld / %lld"')
    expect(code).toBe(0)
  })
  test('names a string the code no longer says, and whether Android does', async () => {
    await write('android/app/src/main/java/app/Home.kt', 'Text(tr("Ouvrir"))')
    const strings = { Fermer: close, Ouvrir: close, Perdu: close }
    const { code, output } = await check(strings, { Page: 'Fermer' })
    expect(code).toBe(1)
    expect(output).toContain('Sample: "Ouvrir": the code no longer says it (Android says it')
    expect(output).toContain('Sample: "Perdu": the code no longer says it\n')
  })
  test('--write settles the catalogue, and still names what lacks a translation', async () => {
    const said = { Page: 'Fermer', New: 'Ouvrir' }
    const { code, output } = await check({ Fermer: close, Perdu: close }, said, {
      flags: ['--write'],
    })
    expect(code).toBe(1)
    expect(output).toContain('Sample: "Ouvrir": en')
    const { strings } = await Bun.file(join(project, path)).json()
    expect(Object.keys(strings)).toEqual(['Fermer', 'Ouvrir'])
    expect(strings.Ouvrir.localizations.fr.stringUnit.value).toBe('Ouvrir')
    // Settled: nothing is out of date any more, the translation alone is missing.
    const again = await check(strings, said)
    expect(again.output).not.toContain('out of date')
    expect(again.code).toBe(1)
  })
})

describe('the Android release without a Sentry DSN', () => {
  const refuse = async (dsn: string) => {
    const path = 'templates/android/.github/workflows/release-android.yml'
    const text = await Bun.file(join(packageDir(), path)).text()
    const { jobs } = Bun.YAML.parse(text) as {
      jobs: { release: { steps: { env?: Record<string, string>; run: string }[] } }
    }
    const [first] = jobs.release.steps
    expect(first?.env).toEqual({ SENTRY_DSN: '${{ secrets.ANDROID_SENTRY_DSN }}' })
    return run(['bash', '-e', '-c', first?.run as string], { SENTRY_DSN: dsn })
  }
  test('stops first of all and names the secret, never its value', async () => {
    const { code, output } = await refuse('')
    expect(code).toBe(1)
    expect(output).toContain('ANDROID_SENTRY_DSN is unset')
    expect(await refuse('https://key@host.test/1')).toEqual({ code: 0, output: '' })
  })
})

describe('stack doctor on the iOS strings', () => {
  const doctor = async (stacks: string[], scripts: Record<string, string>) => {
    await write('stack.config.json', JSON.stringify({ stacks }))
    await write('package.json', JSON.stringify({ scripts }))
    return run(['bun', join(packageDir(), 'bin/stack.ts'), 'doctor'])
  }
  test('names the command an iOS project lacks, and asks nothing of the others', async () => {
    const { code, output } = await doctor(['backend', 'ios'], { 'ios:build': 'xcodebuild' })
    expect(code).toBe(1)
    expect(output).toContain('no ios:strings command')
    expect((await doctor(['ios'], { 'ios:strings': 'bun scripts/check-strings.ts' })).code).toBe(0)
    expect((await doctor(['backend'], {})).code).toBe(0)
  })
})

// The two commands of rules/04-push.md, with a `gh` that answers what each case says.
describe('the commands of the push rule', () => {
  const blockOf = async (name: string) => {
    const rule = await Bun.file(join(packageDir(), 'rules/04-push.md')).text()
    const block = rule.match(new RegExp(`\`\`\`bash\\n(# ${name}:[\\s\\S]*?)\`\`\``))?.[1]
    if (!block) throw Error(`no ${name} block`)
    return block
  }
  const play = async (name: string, gh: string, env: Record<string, string> = {}) => {
    await write('bin/gh', `#!/bin/bash\necho "\${*//$'\\n'/ }" >> calls\n${gh}\n`)
    await chmod(join(project, 'bin/gh'), 0o755)
    await rm(join(project, 'calls'), { force: true })
    const answer = run(['bash', '-c', await blockOf(name)], {
      PATH: `${project}/bin:${process.env.PATH}`,
      TMPDIR: project,
      pr: '12',
      repo: 'a/b',
      pause: '0',
      ...env,
    })
    return { ...answer, calls: (await Bun.file(join(project, 'calls')).text()).trim().split('\n') }
  }
  /** Answers one list of checks per call, the last one for ever, through the block's own filter. */
  const checks = (...lists: object[][]) =>
    `n=$(wc -l < calls); [ "$n" -gt ${lists.length} ] && n=${lists.length}
${lists.map((list, i) => `[ "$n" -eq ${i + 1} ] && echo '${JSON.stringify({ statusCheckRollup: list })}' > answer`).join('\n')}
while [ "$1" != --jq ]; do shift; done; exec jq -r "$2" answer`
  const done = { status: 'COMPLETED', conclusion: 'SUCCESS' }
  const running = { status: 'IN_PROGRESS', conclusion: '' }

  test('the wait stops on a gh that fails, with its message', async () => {
    const { code, output, calls } = await play('checks', 'echo "unknown flag: --json" >&2; exit 1')
    expect({ code, output }).toEqual({ code: 2, output: 'gh failed: unknown flag: --json\n' })
    expect(calls).toHaveLength(3)
    // Two network failures, then an answer.
    const flaky = `[ "$(wc -l < calls)" -lt 3 ] && exit 1\n${checks([done])}`
    expect((await play('checks', flaky)).output).toBe('green\n')
  })
  test('the wait goes on while a check runs or none is there, and ends on a verdict', async () => {
    const green = await play('checks', checks([], [done, running], [done, { state: 'SUCCESS' }]))
    expect(green).toMatchObject({ code: 0, output: 'green\n' })
    expect(green.calls).toHaveLength(3)
    const failed = { status: 'COMPLETED', conclusion: 'FAILURE' }
    expect(await play('checks', checks([running], [done, failed]))).toMatchObject({ code: 1 })
    const cancelled = { status: 'COMPLETED', conclusion: 'CANCELLED' }
    expect((await play('checks', checks([done, cancelled]))).output).toBe('red\n')
    expect(await play('checks', checks([]), { limit: '1' })).toMatchObject({ code: 2 })
  })
  test('a description that could not be read, or is empty, is never sent', async () => {
    const refused = await play('body', 'echo "no pull requests found" >&2; exit 1')
    expect(refused.code).not.toBe(0)
    expect(refused.calls).toEqual(['pr view 12 -R a/b --json body --jq .body'])
    expect((await play('body', 'exit 0')).calls).toHaveLength(1)
    const sent = await play('body', 'echo "The body"')
    expect(sent.code).toBe(0)
    expect(sent.calls[1]).toStartWith('api -X PATCH repos/a/b/pulls/12 -F body=@')
  })
})

describe('orchestrator-sweep', () => {
  const git = (...args: string[]) => {
    const { code, output } = run(['git', '-c', 'user.name=t', '-c', 'user.email=t@t', ...args])
    if (code !== 0) throw Error(output)
    return output.trim()
  }
  const sweep = () =>
    run(['bash', 'scripts/orchestrator-sweep.sh', '--local'], { HOME: project }).output.split('\n')
  const aged = async (path: string, minutes: number) => {
    await write(path, 'changed')
    const at = new Date(Date.now() - minutes * 60_000 - 5_000)
    await utimes(join(project, path), at, at)
  }
  beforeEach(async () => {
    git('init', '-q', '-b', 'main')
    await install('ios', 'orchestrator-sweep.sh')
    await write('.gitignore', 'build/\n')
    await write('a b.swift', '')
    await write('c.swift', '')
    git('add', '.')
    git('commit', '-qm', 'feat: start')
    git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  })

  test('gives the age of the oldest file left uncommitted on main', async () => {
    expect(sweep()).toContain('main: 0 commit(s) ahead of origin/main')
    await aged('c.swift', 6)
    const line = '! main: 0 commit(s) ahead of origin/main'
    expect(sweep()).toContain(`${line}, 1 tracked file(s) uncommitted, oldest change 6 min ago`)
    await aged('a b.swift', 18 * 60)
    expect(sweep()).toContain(`${line}, 2 tracked file(s) uncommitted, oldest change 18 h ago`)
    git('checkout', '-q', '--', '.')
    await rm(join(project, 'c.swift'))
    expect(sweep()).toContain(`${line}, 1 tracked file(s) uncommitted`)
  })

  test('names who holds a slot, or says that nothing does', async () => {
    git('worktree', 'add', '-q', '-b', 'claude/new-shelf', 'build/wt-1')
    git('worktree', 'add', '-q', '--detach', 'build/wt-2')
    git('worktree', 'add', '-q', '-b', 'wt-3', 'build/wt-3')
    await aged('build/wt-1/c.swift', 3 * 24 * 60)
    const lines = sweep()
    expect(lines).toContain(
      'slot build/wt-1: claude/new-shelf, 1 uncommitted, oldest change 3 days ago, held by new-shelf',
    )
    expect(lines).toContain('slot build/wt-2: detached, holder unknown')
    expect(lines).toContain('slot build/wt-3: wt-3, holder unknown')
  })

  // The commands of rules/02-commits.md, for work of a stopped session nobody validated.
  test('the patch the rule asks for is proven before the files are freed', async () => {
    const rule = await Bun.file(join(packageDir(), 'rules/02-commits.md')).text()
    const block = rule.match(/```bash\n([\s\S]*?git diff --binary HEAD[\s\S]*?)```/)?.[1] as string
    expect(block).toBeDefined()
    await write('c.swift', 'unfinished')
    git('add', 'c.swift')
    await write('a b.swift', 'unfinished too')
    const { code, output } = run(['bash', '-ec', block])
    expect({ code, output }).toMatchObject({ code: 0 })
    expect(git('status', '--porcelain')).not.toBe('')
    const [patch] = [...new Bun.Glob('build/stale-worktrees/*.patch').scanSync(project)]
    git('checkout', '-q', 'HEAD', '--', '.')
    git('apply', '--check', patch as string)
    git('apply', patch as string)
    expect(await Bun.file(join(project, 'c.swift')).text()).toBe('unfinished')
    expect(await Bun.file(join(project, 'a b.swift')).text()).toBe('unfinished too')
  })
})

describe('push', () => {
  const git = (...args: string[]) => run(['git', ...args])
  const commit = async (path: string) => {
    await write(path, path)
    git('add', path)
    git('commit', '-qm', `feat: ${path}`)
  }
  const pushed = () => git('ls-remote', 'origin', 'refs/heads/main').output.slice(0, 40)
  const sha = (name: string) => git('rev-parse', name).output.trim()
  // The checks of the sample: they note the commit found on disk, then do what the test asks.
  const checks = async (then = 'exit 0') => {
    await write(
      'scripts/pre-push.sh',
      `#!/bin/sh\ngit rev-parse HEAD >>"$RUNS"\necho verdict\n${then}\n`,
    )
    git('add', 'scripts/pre-push.sh')
    git('commit', '-qm', 'test: checks')
  }
  const env = () => ({ RUNS: join(project, 'build/runs'), HOME: project })
  const checked = async () => {
    const runs = Bun.file(env().RUNS)
    return (await runs.exists()) ? (await runs.text()).trim().split('\n') : []
  }
  const script = (from: string) => ['bash', join(project, from, 'scripts/push.sh')]
  const push = (from = '.', more: Record<string, string> = {}) =>
    run(script(from), { ...env(), ...more })
  const start = (from: string) => {
    const { PATH = '' } = process.env
    return Bun.spawn(script(from), { env: { PATH, ...env() }, stdout: 'pipe' })
  }
  const worktree = (...args: string[]) => git('worktree', 'add', '-q', ...args)

  beforeEach(async () => {
    git('init', '-q', '-b', 'main')
    for (const [key, value] of [
      ['user.name', 'Sample'],
      ['user.email', 'sample@example.com'],
      ['commit.gpgsign', 'false'],
    ])
      git('config', key, value)
    git('init', '-q', '--bare', 'build/origin.git')
    git('remote', 'add', 'origin', join(project, 'build/origin.git'))
    await install('base', 'push.sh')
    await write('.gitignore', 'build/\n')
    git('add', '.gitignore', 'scripts')
    await checks()
    git('push', '-q', 'origin', 'main')
  })

  test('takes every commit that waits, checked once, then has nothing left', async () => {
    await commit('server/a.ts')
    await commit('ios/B.swift')
    const { code, output } = push()
    expect(output).toContain('✓ push: 2 commit(s) pushed')
    expect(output).toContain('feat: server/a.ts')
    expect(output).toContain('one install on the phone')
    expect(code).toBe(0)
    expect(pushed()).toBe(sha('main'))
    const again = push()
    expect(again.output).toContain('✓ push: nothing waits')
    expect(again.code).toBe(0)
    expect(await checked()).toEqual([sha('main')])
  })

  test('asks for no install when the app did not change', async () => {
    await commit('server/a.ts')
    expect(push().output).toContain('nothing to install')
  })

  test('pushes nothing on a red check, and names the commits', async () => {
    const before = pushed()
    await checks('exit 1')
    const { code, output } = push()
    expect(code).toBe(1)
    expect(output).toContain('verdict')
    expect(output).toContain('test: checks')
    expect(pushed()).toBe(before)
  })

  test('runs the preflight in a project without its own checks', async () => {
    git('rm', '-q', 'scripts/pre-push.sh')
    git('commit', '-qm', 'chore: no checks')
    const before = pushed()
    await write('package.json', '{ "scripts": { "preflight": "exit 1" } }')
    git('add', 'package.json')
    git('commit', '-qm', 'chore: red')
    expect(push().code).toBe(1)
    expect(pushed()).toBe(before)
    await write('package.json', '{ "scripts": { "preflight": "exit 0" } }')
    git('commit', '-qam', 'chore: green')
    expect(push().code).toBe(0)
    expect(pushed()).toBe(sha('main'))
  })

  test('checks with the packages main asks for, and stops when they do not install', async () => {
    await write('build/bin/bun', '#!/bin/sh\necho "$@" >>build/bun.log\nexit "$BUN_EXIT"\n')
    await chmod(join(project, 'build/bin/bun'), 0o755)
    await commit('bun.lock')
    const PATH = `${project}/build/bin:${process.env.PATH}`
    expect(push('.', { PATH, BUN_EXIT: '1' })).toMatchObject({ code: 1 })
    expect(await checked()).toEqual([])
    expect(push('.', { PATH, BUN_EXIT: '0' }).code).toBe(0)
    expect(await Bun.file(join(project, 'build/bun.log')).text()).toContain('--frozen-lockfile')
  })

  test('two sessions at once make one push, whatever the checks leave running', async () => {
    await checks('sleep 1\nsleep 20 >/dev/null 2>&1 &\nexit 0')
    worktree('--detach', 'build/wt-1', 'main')
    const before = Date.now()
    const both = ['.', 'build/wt-1'].map(start)
    const outputs = await Promise.all(both.map(({ stdout }) => new Response(stdout).text()))
    expect(await Promise.all(both.map(({ exited }) => exited))).toEqual([0, 0])
    expect(outputs.filter((output) => output.includes('1 commit(s) pushed'))).toHaveLength(1)
    expect(outputs.filter((output) => output.includes('nothing waits'))).toHaveLength(1)
    expect(await checked()).toHaveLength(1)
    expect(Date.now() - before).toBeLessThan(15_000)
  })

  test('a push cancelled during its checks pushes nothing', async () => {
    await checks('sleep 2')
    const before = pushed()
    const cancelled = start('.')
    while ((await checked()).length === 0) await Bun.sleep(50)
    cancelled.kill()
    await new Response(cancelled.stdout).text()
    expect(pushed()).toBe(before)
  })

  test("leaves another session's files alone, and checks main from a worktree", async () => {
    worktree('--detach', 'build/wt-1', 'main')
    await commit('server/a.ts')
    await write('server/b.ts', 'untracked')
    expect(push()).toMatchObject({ code: 1 })
    await write('server/a.ts', 'unfinished')
    expect(push().output).toContain('uncommitted or untracked files here')
    expect(await checked()).toEqual([])
    expect(push('build/wt-1').code).toBe(0)
    expect(await checked()).toEqual([sha('main')])
    expect(pushed()).toBe(sha('main'))
    expect(await Bun.file(join(project, 'server/a.ts')).text()).toBe('unfinished')
  })

  test('refuses a worktree whose commits are not on main, even when nothing else waits', async () => {
    worktree('-b', 'other', 'build/wt-1', 'main')
    git('-C', 'build/wt-1', 'commit', '-q', '--allow-empty', '-m', 'feat: unmerged')
    const { code, output } = push('build/wt-1')
    expect(output).toContain('this checkout has commits main lacks')
    expect(code).toBe(1)
  })

  test('refuses a main that lacks a commit of origin', async () => {
    worktree('-b', 'other', 'build/wt-1', 'main')
    git('-C', 'build/wt-1', 'commit', '-q', '--allow-empty', '-m', 'feat: routine')
    git('push', '-q', 'origin', 'other:main')
    expect(push().output).toContain(`origin/main is at ${sha('other').slice(0, 7)}`)
    await commit('server/a.ts')
    const { code, output } = push()
    expect(output).toContain('origin/main has commits main lacks')
    expect(code).toBe(1)
  })

  test('goes through SSH when the token may not push a workflow', async () => {
    const real = Bun.which('git')
    // GitHub, played: HTTPS refuses the workflow, SSH takes the push.
    await write(
      'build/bin/git',
      `#!/bin/sh
if [ "$1 $2 $3" = "remote get-url --push" ]; then echo https://me@github.com/sample/app.git; exit; fi
if [ "$1 $2" = "push origin" ]; then
  echo "refusing to allow an OAuth App to update workflow without \`workflow\` scope" >&2; exit 1
fi
if [ "$1 $2" = "push git@github.com:sample/app.git" ]; then exec ${real} push build/origin.git "$3"; fi
exec ${real} "$@"
`.replaceAll('`workflow`', '\\`workflow\\`'),
    )
    await chmod(join(project, 'build/bin/git'), 0o755)
    await commit('.github/workflows/deploy.yml')
    const { code, output } = push('.', { PATH: `${project}/build/bin:${process.env.PATH}` })
    expect(output).toContain('✓ push: 1 commit(s) pushed')
    expect(code).toBe(0)
    expect(pushed()).toBe(sha('main'))
    expect(sha('origin/main')).toBe(sha('main'))
  })

  test('pushes the commit it checked, and leaves what was merged meanwhile', async () => {
    worktree('--detach', 'build/wt-1', 'main')
    await checks(`git -C "${project}" commit -q --allow-empty -m "feat: meanwhile"`)
    const before = sha('main')
    const { code, output } = push('build/wt-1')
    expect(output).toContain('1 more landed on main during the checks')
    expect(code).toBe(0)
    expect(pushed()).toBe(before)
  })

  test('pushes nothing when the files under the checks changed', async () => {
    const before = pushed()
    await checks('git commit -q --allow-empty -m "feat: meanwhile"')
    expect(push().output).toContain('files changed here during the checks')
    expect(pushed()).toBe(before)
  })
})

describe('the local end-to-end stack', () => {
  const inner = async (env: Record<string, string>) => {
    await install('e2e', 'e2e.sh')
    // A JDK that answers, so that the script goes on to what is tested.
    await write('bin/java', '#!/bin/sh\nexit 0\n')
    await chmod(join(project, 'bin/java'), 0o755)
    return run(['bash', 'scripts/e2e.sh', '--inner'], {
      PATH: `${join(project, 'bin')}:${process.env.PATH}`,
      E2E_COMMAND: 'true',
      ...env,
    })
  }
  test.each([
    ['FIRESTORE_EMULATOR_HOST', { FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099' }],
    ['FIREBASE_AUTH_EMULATOR_HOST', { FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' }],
  ] as [string, Record<string, string>][])(
    'never starts a server without %s',
    async (name, env) => {
      const { code, output } = await inner(env)
      expect(code).not.toBe(0)
      expect(output).toContain(`${name} is unset`)
    },
  )

  const seeded = async (flow: string) => {
    await install('e2e', 'e2e-seed.unit.test.ts')
    await write('scripts/e2e-seed.ts', "const title = 'The Announced Volume'\n")
    await write('android/e2e/flows/10-news.yaml', flow)
    return run(['bun', 'test', 'scripts/e2e-seed.unit.test.ts'])
  }
  test('a journey and the seed name the same thing', async () => {
    const flow = '# seed: The Announced Volume\nappId: a\n---\n- tapOn: "The Announced Volume.*"\n'
    expect((await seeded(flow)).code).toBe(0)
  })
  test.each([
    ['the seed lacks', '# seed: Another Volume\nappId: a\n---\n- tapOn: "Another Volume"\n'],
    ['no step looks for', '# seed: The Announced Volume\nappId: a\n---\n- tapOn: "Accueil"\n'],
  ])('refuses a text %s', async (_, flow) => {
    expect((await seeded(flow)).code).toBe(1)
  })
})

describe('the types of a worktree kept under the main checkout', () => {
  test('come from its own packages, never from those of the folder above', async () => {
    const text = await Bun.file(join(packageDir(), 'templates/backend/tsconfig.json')).text()
    const { compilerOptions } = Bun.JSONC.parse(text) as {
      compilerOptions: { typeRoots?: string[]; types: string[] }
    }
    // The main checkout still holds @types/bun, and an older bun-types beside it.
    await write('node_modules/@types/bun/index.d.ts', '/// <reference types="bun-types" />\n')
    await write(
      'node_modules/bun-types/index.d.ts',
      'declare module "bun" {\n  export const version: 1\n}\n',
    )
    const wt = 'build/wt'
    await write(`${wt}/node_modules/nitropack/index.d.ts`, 'declare const nitro: 1\n')
    await write(
      `${wt}/node_modules/bun-types/index.d.ts`,
      'declare module "bun" {\n  export const version: 2\n}\n',
    )
    await write(
      `${wt}/a.ts`,
      'import { version } from "bun"\nexport const now: 2 = version\nexport const seen = nitro\n',
    )
    const check = async (typeRoots?: string[]) => {
      const { types } = compilerOptions
      await write(
        `${wt}/tsconfig.json`,
        JSON.stringify({ compilerOptions: { typeRoots, types, strict: true }, include: ['a.ts'] }),
      )
      return run(['bun', 'check', '--no-script', '--cwd', wt, '--listFiles']).output
    }
    const above = `${project}/node_modules/bun-types/`
    expect(await check()).toContain(above)
    const held = await check(compilerOptions.typeRoots)
    expect(held).toContain('build/wt/node_modules/bun-types/index.d.ts')
    expect(held).toContain('build/wt/node_modules/nitropack/index.d.ts')
    expect(held).not.toContain(above)
  })
})
