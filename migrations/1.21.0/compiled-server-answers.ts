import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const DEPLOY = '.github/workflows/deploy.yml'
const FILES = [
  '.github/workflows/test-server.yml',
  'scripts/check-server-answers.ts',
  'scripts/server-compile.ts',
  'scripts/server-compile.unit.test.ts',
]
const COMMAND = 'bun scripts/check-server-answers.ts'
const TEMPLATES = join(import.meta.dir, '../../templates/backend')
const BUNDLE = /^([ \t]*)run: bun run bundle:check[ \t]*\n/gm
const stepAt = (indent: string) =>
  [
    '# A server that answers 500 to everything still opens its port, which is all Cloud Run asks',
    '# before it moves the traffic.',
    '- name: Check the compiled server answers',
    '  run: bun run server:check',
  ]
    .map((line) => `${indent}${line}\n`)
    .join('')

type Manifest = { scripts?: Record<string, string> }

export function migrate(root: string, check: boolean) {
  const at = (path: string) => join(root, path)
  const read = (path: string) => readFileSync(at(path), 'utf8')
  // The project that ships its server as a binary of Bun, and no other.
  if (!existsSync(at('Dockerfile')) || !existsSync(at('package.json'))) return
  if (!/^RUN\s+bun build\b(?:[^\n]*\\\n)*[^\n]*--compile\b/m.test(read('Dockerfile'))) return

  const changes: { path: string; text: string }[] = []
  for (const path of FILES)
    if (!existsSync(at(path)))
      changes.push({ path, text: readFileSync(join(TEMPLATES, path), 'utf8') })

  const manifest = JSON.parse(read('package.json')) as Manifest
  if (!manifest.scripts?.['bundle:check'])
    throw Error('Review package.json manually: no bundle:check, apply bundle-schema (1.11.0) first')
  if (!manifest.scripts['server:check']) {
    const entries = Object.entries(manifest.scripts).flatMap((entry) =>
      entry[0] === 'bundle:check' ? [entry, ['server:check', COMMAND]] : [entry],
    )
    const scripts = Object.fromEntries(entries) as Record<string, string>
    changes.push({
      path: 'package.json',
      text: `${JSON.stringify({ ...manifest, scripts }, null, 2)}\n`,
    })
  }

  const deploy = existsSync(at(DEPLOY)) ? read(DEPLOY) : undefined
  if (deploy !== undefined && !/bun run server:check/.test(deploy.replace(/^\s*#.*$/gm, ''))) {
    if (deploy.match(BUNDLE)?.length !== 1)
      throw Error(`Review ${DEPLOY} manually: the bundle is checked another way`)
    changes.push({
      path: DEPLOY,
      text: deploy.replace(BUNDLE, (line, indent: string) => `${line}\n${stepAt(indent.slice(2))}`),
    })
  }
  if (check && changes.length > 0)
    throw Error(
      `Nothing starts the compiled server: ${changes.map(({ path }) => path).join(', ')} to settle`,
    )
  for (const { path, text } of changes) {
    mkdirSync(dirname(at(path)), { recursive: true })
    writeFileSync(at(path), text)
  }
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
