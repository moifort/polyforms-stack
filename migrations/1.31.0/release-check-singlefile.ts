import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = '.github/workflows/build-ios.yml'
const SETTINGS = [
  'SWIFT_COMPILATION_MODE=singlefile',
  'SWIFT_OPTIMIZATION_LEVEL=-Onone',
  'GCC_OPTIMIZATION_LEVEL=0',
]
/** The settings of one command, between its configuration and its action. */
const COMMAND = /-configuration Release \\\n(?:[ \t]+.*\\\n)*?[ \t]+build\b.*/g
const ANCHOR = /^([ \t]+)ONLY_ACTIVE_ARCH=YES \\\n/m
const KEY = /cas-ios-rel-v(\d+)-/g

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!existsSync(file)) return
  const source = readFileSync(file, 'utf8')
  // Comments aside: a build only told of is not one.
  const code = source.replace(/^\s*#.*$/gm, '')
  if (!/-configuration[ =]["']?Release/.test(code)) return
  const commands = source.match(COMMAND) ?? []
  const [command] = commands
  const missing = SETTINGS.filter((setting) => !command?.includes(`${setting} \\`))
  if (command && missing.length === 0) return
  const found = 'the Release compile of a pull request still optimises whole modules'
  if (check) throw Error(`${path}: ${found}`)
  const refuse = (why: string) => Error(`Review ${path} manually, ${why}: ${found}`)
  if (!command || commands.length !== 1 || !ANCHOR.test(command))
    throw refuse('its Release compile is written another way')
  // Another value of the same setting was chosen by the project, and would win or lose by its place.
  if (missing.some((setting) => command.includes(`${setting.split('=')[0]}=`)))
    throw refuse('it already sets one of the three settings')
  const keys = code.match(/CAS_KEY=cas-ios-rel-.*/g) ?? []
  if (keys.some((key) => !key.includes('%V') && !key.includes('${week}')))
    throw refuse('its cache key has no week, apply weekly-compile-cache (1.18.0) first')
  const upgraded = command.replace(
    ANCHOR,
    (line, indent: string) => line + missing.map((each) => `${indent}${each} \\\n`).join(''),
  )
  // What the old key holds was compiled by whole modules, and is not written again before next week.
  const next = source
    .replace(command, () => upgraded)
    .replace(KEY, (_, version: string) => `cas-ios-rel-v${Number(version) + 1}-`)
  writeFileSync(file, next)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
