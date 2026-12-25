import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const guard = 'scripts/offline-tests.ts'
const entry = `./${guard}`
const template = readFileSync(join(import.meta.dir, '../../templates/base', guard), 'utf8')
const comment = `# No test reaches the network: see ${guard}.\n`

/** Whether `bun test` really preloads the guard: read as Bun reads it, so a line commented out
 *  or set outside `[test]` does not count. */
const isPreloaded = (bunfig: string) => {
  const { test } = Bun.TOML.parse(bunfig) as { test?: { preload?: string | string[] } }
  return [test?.preload ?? []].flat().some((path) => path.replace(/^\.\//, '') === guard)
}

/** The bunfig with the guard preloaded, the project's own `[test]` settings kept. */
const withPreload = (bunfig: string) => {
  const section = bunfig.match(/^\[test\][^\n]*\n(?:(?!\[)[^\n]*\n?)*/m)
  if (!section) return `${bunfig.replace(/\n*$/, '\n')}\n[test]\n${comment}preload = ["${entry}"]\n`
  const preload = section[0].match(/^preload\s*=\s*(.*)$/m)
  if (!preload)
    return bunfig.replace(
      section[0],
      section[0].replace(/\n*$/, `\n${comment}preload = ["${entry}"]\n`),
    )
  const list = preload[1].match(/^\[(.*)\]\s*$/)
  if (!list) throw Error('Review the [test] preload of bunfig.toml manually')
  return bunfig.replace(
    preload[0],
    `preload = ["${entry}"${list[1].trim() ? `, ${list[1].trim()}` : ''}]`,
  )
}

export function migrate(root: string, check: boolean) {
  const file = join(root, guard)
  const bunfigPath = join(root, 'bunfig.toml')
  const bunfig = existsSync(bunfigPath) ? readFileSync(bunfigPath, 'utf8') : ''
  // A guard the project already adapted (an allowed host of its own) is kept as it is.
  const preloaded = isPreloaded(bunfig)
  if (existsSync(file) && preloaded) return
  if (check) throw Error('Expected the offline guard preloaded by bun test')
  if (!existsSync(file)) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, template)
  }
  if (!preloaded) writeFileSync(bunfigPath, withPreload(bunfig))
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
