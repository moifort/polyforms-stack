import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/deploy.yml'
/** The two lines as the package has written them, whatever the names in the address. */
const CACHE = /^[ \t]*cache-(?:from|to): type=registry,ref=.*gcf-artifacts\/.*-cache:.*\n/gm
const PROSE = `      # Production runs the Bun the tests ran on. node_modules sits in its own layer,
      # cached in the registry, so a routine deploy pushes only the bundle.
`
const TODAY = `      # Production runs the Bun the tests ran on. No layer cache: the bundle and its
      # compilation are new at each deploy, so a cache in the registry would only send the
      # base layers back to the runner, and that traffic out of the region is billed.
`

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!existsSync(file)) return
  const source = readFileSync(file, 'utf8')
  // Comments aside: a cache only told of is not one.
  const cached = (text: string) => /type=registry/.test(text.replace(/^\s*#.*$/gm, ''))
  if (!cached(source)) return
  const found = 'the image build still reads or writes a layer cache in the registry'
  if (check) throw Error(`${path}: ${found}`)
  const upgraded = source.replace(CACHE, '').replace(PROSE, () => TODAY)
  if (cached(upgraded)) throw Error(`Review ${path} manually, written another way: ${found}`)
  writeFileSync(file, upgraded)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
