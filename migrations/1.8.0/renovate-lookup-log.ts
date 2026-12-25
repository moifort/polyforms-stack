import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/renovate.yml'
const pin = /(moifort\/polyforms-stack\/\.github\/workflows\/renovate\.yml@)([0-9a-f]{40})\b/
const current = readFileSync(join(import.meta.dir, '../../templates/base', path), 'utf8').match(
  pin,
)?.[2] as string

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  const source = readFileSync(file, 'utf8')
  const used = source.match(pin)?.[2]
  if (!used) throw Error('Review customized Renovate workflow manually')
  if (used === current) return
  if (check) throw Error(`Expected the shared Renovate workflow at ${current}`)
  writeFileSync(file, source.replace(pin, `$1${current}`))
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
