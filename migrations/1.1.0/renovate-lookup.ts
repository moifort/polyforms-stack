import { lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/renovate.yml'
const target = readFileSync(join(import.meta.dir, '../../templates/base', path), 'utf8')
const permissions = target.slice(target.indexOf('permissions:'))
// Only replace known stock jobs. Local schedules and project dependency rules remain unchanged.
const stock = new Set([
  '4198543a9df093b8a5f3cff5f17956725ca6dfc981268fba2232b599edd3e338',
  'fbd464416200fd9d68e972a28f12a0b3b429a99335cb866dea0249c0dee282d6',
  '664ffeeb44611e5fe77f4c97d247fdd7d9aed6ba946cfce27a561afead38e9ad',
])
export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!lstatSync(file).isFile()) throw Error('Expected a regular workflow file')
  const source = readFileSync(file, 'utf8')
  const jobs = source.search(/^jobs:/m)
  if (jobs < 0) throw Error('Missing workflow jobs')
  const prefix = source.slice(0, jobs)
  if (source.endsWith(permissions) && !source.includes('secrets.')) return
  if (check) throw Error('Expected the read-only Renovate workflow')
  const hash = new Bun.CryptoHasher('sha256').update(source.slice(jobs)).digest('hex')
  const header = prefix.replace(/permissions:\n  contents: read\n\n$/, '')
  if (!stock.has(hash) || /^permissions:|secrets\.|^env:/m.test(header))
    throw Error('Review customized Renovate workflow manually')
  writeFileSync(file, header + permissions)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
