import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/test-unit.yml'
const PREPARE = /^([ \t]*)- run: bunx nitro prepare\n/gm
const stepAt = (indent: string) =>
  [
    '# The schema check and the apps read this file, never the code: a field removed without',
    '# exporting would pass every check, then leave production.',
    '- name: shared/schema.graphql is the export of the code',
    '  run: |',
    '    bun run generate:graphql',
    '    git diff --exit-code shared/schema.graphql',
  ]
    .map((line) => `${indent}${line}\n`)
    .join('')

export function migrate(root: string, check: boolean) {
  const at = (file: string) => join(root, file)
  if (![path, 'package.json', 'shared/schema.graphql'].every((file) => existsSync(at(file)))) return
  const { scripts = {} } = JSON.parse(readFileSync(at('package.json'), 'utf8')) as {
    scripts?: Record<string, string>
  }
  if (!scripts['generate:graphql']) return
  const source = readFileSync(at(path), 'utf8')
  const code = source.replace(/^\s*#.*$/gm, '')
  if (/generate:graphql[\s\S]*git diff --exit-code[^\n]*shared\/schema\.graphql/.test(code)) return
  const found = 'nothing proves shared/schema.graphql is the export of the code'
  if (check) throw Error(`${path}: ${found}`)
  if (source.match(PREPARE)?.length !== 1)
    throw Error(`Review ${path} manually, nitro is prepared another way: ${found}`)
  writeFileSync(
    at(path),
    source.replace(PREPARE, (line, indent: string) => line + stepAt(indent)),
  )
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
