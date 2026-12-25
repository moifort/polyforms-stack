import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const deploy = '.github/workflows/deploy.yml'
const path = '.github/workflows/image-actions.yml'
const ACTION = /uses: (docker\/[a-z-]+-action)@(\S+)/g
const versionsIn = (text: string) =>
  new Map([...text.matchAll(ACTION)].map(([, name, version]) => [name, version]))

export function migrate(root: string, check: boolean) {
  const deployed = existsSync(join(root, deploy))
    ? versionsIn(readFileSync(join(root, deploy), 'utf8'))
    : new Map<string, string>()
  // Nothing to prove on a pull request where Deploy builds no image with these actions.
  if (!deployed.has('docker/build-push-action')) return
  const file = join(root, path)
  const source = existsSync(file) ? readFileSync(file, 'utf8') : undefined
  if (source && [...versionsIn(source)].every(([name, version]) => deployed.get(name) === version))
    return
  if (check) throw Error('Expected image-actions.yml, with the versions deploy.yml runs')
  const base =
    source ?? readFileSync(join(import.meta.dir, '../../templates/backend', path), 'utf8')
  for (const name of versionsIn(base).keys())
    if (!deployed.has(name)) throw Error(`Review manually: ${deploy} does not run ${name}`)
  writeFileSync(
    file,
    base.replace(ACTION, (_, name: string) => `uses: ${name}@${deployed.get(name)}`),
  )
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
