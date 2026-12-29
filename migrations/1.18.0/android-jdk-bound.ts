import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const BOUND = '/^21(\\.|\\+|$)/'
const RULE = `    {
      "description": "Android builds on JDK 21, what jvmToolchain compiles for: a newer one is moved by hand, in the workflows, the Gradle file and rule 19-android together",
      "matchPackageNames": ["java-jdk"],
      "allowedVersions": ${JSON.stringify(BOUND)}
    }`
/** A `java-version:` with its value, the quotes and what follows kept. */
const VERSION = /^([ \t]*(?:- )?java-version:[ \t]*)(["']?)([^"'\s#]*)\2(?=[ \t]*(?:#.*)?$)/gm

type Rule = { matchPackageNames?: string[]; allowedVersions?: string }
type Change = { path: string; text: string }

const boundRenovate = (source: string): string | undefined => {
  const { packageRules = [] } = JSON.parse(source) as { packageRules?: Rule[] }
  const own = packageRules.filter(
    ({ matchPackageNames, allowedVersions }) =>
      allowedVersions !== undefined && matchPackageNames?.includes('java-jdk'),
  )
  if (own.length > 0) {
    if (own.every(({ allowedVersions }) => allowedVersions === BOUND)) return undefined
    throw Error('Review renovate.json manually: java-jdk has another bound')
  }
  const start = /"packageRules":[ \t]*\[[ \t]*\n/
  if (packageRules.length > 0 && start.test(source))
    return source.replace(start, (opening) => `${opening}${RULE},\n`)
  throw Error('Review renovate.json manually: its packageRules are written another way')
}

const boundWorkflow = (path: string, source: string): string => {
  const written = source.match(/^[ \t]*(?:- )?java-version:/gm)?.length ?? 0
  const read = [...source.matchAll(VERSION)]
  if (
    read.length !== written ||
    read.some(([, , , value]) => !/^\d[\w.+-]*$/.test(value as string))
  )
    throw Error(`Review ${path} manually: its java-version is not a plain number`)
  return source.replace(VERSION, (line, start: string, quote: string, value: string) =>
    /^21(\.|\+|$)/.test(value) ? line : `${start}${quote}21${quote}`,
  )
}

export function migrate(root: string, check: boolean) {
  const changes: Change[] = []
  const renovate = join(root, 'renovate.json')
  if (existsSync(renovate)) {
    const text = boundRenovate(readFileSync(renovate, 'utf8'))
    if (text !== undefined) changes.push({ path: 'renovate.json', text })
  }
  const workflows = '.github/workflows'
  const names = existsSync(join(root, workflows)) ? readdirSync(join(root, workflows)) : []
  for (const name of names.filter((file) => /\.ya?ml$/.test(file))) {
    const path = `${workflows}/${name}`
    const source = readFileSync(join(root, path), 'utf8')
    if (!/android/i.test(source)) continue
    const text = boundWorkflow(path, source)
    if (text !== source) changes.push({ path, text })
  }
  if (check && changes.length > 0)
    throw Error(`Not held to JDK 21: ${changes.map(({ path }) => path).join(', ')}`)
  // Written once everything was read: a refusal changes nothing.
  for (const { path, text } of changes) writeFileSync(join(root, path), text)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
