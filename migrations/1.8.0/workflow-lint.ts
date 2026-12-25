import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const workflows = '.github/workflows'
const files = [`${workflows}/workflow-lint.yml`, '.github/actionlint.yaml']

/** A project that already runs actionlint keeps its own workflow. */
const linted = (root: string) =>
  existsSync(join(root, workflows)) &&
  readdirSync(join(root, workflows)).some(
    (name) =>
      /\.ya?ml$/.test(name) &&
      /^[^#\n]*actionlint/m.test(readFileSync(join(root, workflows, name), 'utf8')),
  )

export function migrate(root: string, check: boolean) {
  if (linted(root)) return
  if (check) throw Error('Expected a workflow that runs actionlint')
  for (const path of files) {
    if (existsSync(join(root, path))) continue
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(
      join(root, path),
      readFileSync(join(import.meta.dir, '../../templates/base', path), 'utf8'),
    )
  }
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
