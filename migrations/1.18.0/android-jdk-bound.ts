import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const BOUND = '/^21(\\.|\\+|$)/'
const FILES = ['.github/workflows/*android*', '.github/workflows/*apk*']
const ruleFor = (files: readonly string[]) => `    {
      "description": "Android builds on JDK 21, what jvmToolchain compiles for: a newer one is moved by hand, in the workflows, the Gradle file and rule 19-android together. Every workflow that runs Gradle is named here; the others follow their own JDK",
      "matchPackageNames": ["java-jdk"],
      "matchFileNames": ${filesLine(files)},
      "allowedVersions": ${JSON.stringify(BOUND)}
    }`
/** A `java-version:` with its value, the quotes and what follows kept. */
const VERSION = /^([ \t]*(?:- )?java-version:[ \t]*)(["']?)([^"'\s#]*)\2(?=[ \t]*(?:#.*)?$)/gm

export type Rule = {
  matchPackageNames?: string[]
  matchDepNames?: string[]
  matchFileNames?: string[]
  allowedVersions?: string
}
type Change = { path: string; text: string }

const manually = (why: string) => Error(`Review renovate.json manually: ${why}`)

/** The workflows that install a JDK and run Gradle for the app. One that only needs a JVM (the emulators of an
 *  end-to-end suite) follows its own JDK. */
export const androidWorkflows = (root: string): string[] => {
  const folder = '.github/workflows'
  if (!existsSync(join(root, folder))) return []
  return readdirSync(join(root, folder))
    .filter((file) => /\.ya?ml$/.test(file))
    .map((file) => `${folder}/${file}`)
    .filter((path) => {
      const source = readFileSync(join(root, path), 'utf8')
      return /java-version:/.test(source) && /android/i.test(source) && /gradle/i.test(source)
    })
    .sort()
}

/** Whether a Renovate rule reaches a file: one without `matchFileNames` reaches them all. */
export const reaches = ({ matchFileNames }: Rule, path: string): boolean => {
  if (!matchFileNames) return true
  if (matchFileNames.some((pattern) => /^[!/]/.test(pattern)))
    throw manually('a java-jdk rule names its files by a regular expression or an exclusion')
  return matchFileNames.some((pattern) => new Bun.Glob(pattern).match(path))
}

/** The rules that bound `java-jdk` for an Android workflow, all at 21 or refused. */
export const jdkBounds = (rules: readonly Rule[], workflows: readonly string[]): Rule[] => {
  const own = rules.filter(
    (rule) =>
      rule.allowedVersions !== undefined &&
      [...(rule.matchPackageNames ?? []), ...(rule.matchDepNames ?? [])].includes('java-jdk') &&
      (!rule.matchFileNames || workflows.some((path) => reaches(rule, path))),
  )
  if (own.some(({ allowedVersions }) => allowedVersions !== BOUND))
    throw manually('java-jdk has another bound')
  return own
}

/** The names the package ships, and each Android workflow they miss. */
export const filesFor = (workflows: readonly string[]): string[] => [
  ...FILES,
  ...workflows.filter((path) => !reaches({ matchFileNames: FILES }, path)),
]
export const filesLine = (files: readonly string[]) =>
  `[${files.map((file) => JSON.stringify(file)).join(', ')}]`

const boundRenovate = (source: string, workflows: readonly string[]): string | undefined => {
  const { packageRules = [] } = JSON.parse(source) as { packageRules?: Rule[] }
  const own = jdkBounds(packageRules, workflows)
  if (own.length > 0) {
    const missed = workflows.filter((path) => !own.some((rule) => reaches(rule, path)))
    if (missed.length === 0) return undefined
    throw manually(`its java-jdk rule leaves out ${missed.join(', ')}, add it to matchFileNames`)
  }
  const start = /"packageRules":[ \t]*\[[ \t]*\n/
  if (packageRules.length > 0 && start.test(source))
    return source.replace(start, (opening) => `${opening}${ruleFor(filesFor(workflows))},\n`)
  throw manually('its packageRules are written another way')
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
  const workflows = androidWorkflows(root)
  const renovate = join(root, 'renovate.json')
  if (existsSync(renovate)) {
    const text = boundRenovate(readFileSync(renovate, 'utf8'), workflows)
    if (text !== undefined) changes.push({ path: 'renovate.json', text })
  }
  for (const path of workflows) {
    const source = readFileSync(join(root, path), 'utf8')
    const text = boundWorkflow(path, source)
    if (text !== source) changes.push({ path, text })
  }
  if (check && changes.length > 0)
    throw Error(`Not held to JDK 21: ${changes.map(({ path }) => path).join(', ')}`)
  // Written once everything was read: a refusal changes nothing.
  for (const { path, text } of changes) writeFileSync(join(root, path), text)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
