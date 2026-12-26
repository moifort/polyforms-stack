import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/deploy.yml'
const script = 'scripts/check-bundle-schema.ts'
const BUILD = '          bun run generate:graphql\n          bun run build\n'
const STEP = `
      # The tests run the sources, and nothing below asks the server for a GraphQL answer.
      - name: Check the bundle loads its GraphQL schema
        run: bun run bundle:check
`

export function migrate(root: string, check: boolean) {
  const at = (file: string) => join(root, file)
  // Without the exported schema there is nothing to compare the bundle with.
  if (!existsSync(at(path)) || !existsSync(at('shared/schema.graphql'))) return
  const deploy = readFileSync(at(path), 'utf8')
  const manifest = readFileSync(at('package.json'), 'utf8')
  const { scripts } = JSON.parse(manifest) as { scripts?: Record<string, string> }
  const steps = /^[^#\n]*bun run bundle:check/m.test(deploy)
  const named = scripts?.['bundle:check'] !== undefined
  const present = existsSync(at(script))
  if (steps && named && present) return
  if (check)
    throw Error(`Expected ${path} to run bundle:check after the build, with ${script} in place`)
  if (!steps && deploy.split(BUILD).length !== 2)
    throw Error(`Review ${path} manually: its build step differs from the package's`)
  if (!named && !/^ {2}"scripts": \{\n/m.test(manifest))
    throw Error('Review package.json manually: add the script bundle:check')
  if (!steps)
    writeFileSync(
      at(path),
      deploy.replace(BUILD, () => BUILD + STEP),
    )
  if (!named)
    writeFileSync(
      at('package.json'),
      manifest.replace(
        /^ {2}"scripts": \{\n/m,
        (open) => `${open}    "bundle:check": "bun ${script}",\n`,
      ),
    )
  if (!present)
    writeFileSync(
      at(script),
      readFileSync(join(import.meta.dir, '../../templates/backend', script), 'utf8'),
    )
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
