import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { androidWorkflows, filesFor, filesLine, reaches } from '../1.18.0/android-jdk-bound'
import { rulesIn } from '../1.21.0/android-jdk-files'

const bound = (version: number) => `/^${version}(\\.|\\+|$)/`
const DESCRIPTION =
  'Android builds on JDK 25, what jvmToolchain compiles for: a newer one is moved by hand, in the workflows, the Gradle file and rule 19-android together. Every workflow that runs Gradle is named here; the others follow their own JDK'
/** A `java-version:` with its value, the quotes and what follows kept. */
const VERSION = /^([ \t]*(?:- )?java-version:[ \t]*)(["']?)([^"'\s#]*)\2(?=[ \t]*(?:#.*)?$)/gm
/** The scripts that look for a Java of the machine. */
const SCRIPTS = [
  'scripts/e2e.sh',
  'scripts/local/emulators.ts',
  'android/e2e/run.sh',
  'ios/e2e/run.sh',
]

type Change = { path: string; text: string }

const movedRenovate = (source: string, workflows: readonly string[]): string => {
  const pieces = rulesIn(source)
  const own = pieces.filter(
    ({ rule }) =>
      rule.allowedVersions !== undefined &&
      [...(rule.matchPackageNames ?? []), ...(rule.matchDepNames ?? [])].includes('java-jdk') &&
      (!rule.matchFileNames || workflows.some((path) => reaches(rule, path))),
  )
  if (own.some(({ rule }) => ![bound(21), bound(25)].includes(rule.allowedVersions as string)))
    throw Error('Review renovate.json manually: java-jdk has another bound')
  if (own.length === 0) {
    const start = /"packageRules":[ \t]*\[[ \t]*\n/
    if (pieces.length === 0 || !start.test(source))
      throw Error('Review renovate.json manually: its packageRules are written another way')
    const rule = `    {
      "description": ${JSON.stringify(DESCRIPTION)},
      "matchPackageNames": ["java-jdk"],
      "matchFileNames": ${filesLine(filesFor(workflows))},
      "allowedVersions": ${JSON.stringify(bound(25))}
    },\n`
    return source.replace(start, (opening) => opening + rule)
  }
  // From the last one, so that the places of the others stay true.
  return own.toReversed().reduce((text, { start, end }) => {
    const moved = text
      .slice(start, end)
      .replace(JSON.stringify(bound(21)), () => JSON.stringify(bound(25)))
      .replace(/JDK 21\b/g, 'JDK 25')
      .replace(/jvmToolchain\(21\)/g, 'jvmToolchain(25)')
    return text.slice(0, start) + moved + text.slice(end)
  }, source)
}

const movedWorkflow = (path: string, source: string): string => {
  const written = source.match(/^[ \t]*(?:- )?java-version:/gm)?.length ?? 0
  const read = [...source.matchAll(VERSION)]
  if (read.length !== written || read.some(([, , , value]) => !/^2[15]([.+]|$)/.test(value ?? '')))
    throw Error(`Review ${path} manually: its java-version is neither 21 nor 25`)
  return source.replace(VERSION, (line, start: string, quote: string, value: string) =>
    value.startsWith('25') ? line : `${start}${quote}25${quote}`,
  )
}

const movedGradle = (source: string): string =>
  source
    .replace(/\bjvmToolchain\(21\)/g, 'jvmToolchain(25)')
    .replace(/\bJavaVersion\.VERSION_21\b/g, 'JavaVersion.VERSION_25')
    .replace(/\bJvmTarget\.JVM_21\b/g, 'JvmTarget.JVM_25')

const movedScript = (source: string): string =>
  source
    .replace(/\bopenjdk@21\b/g, 'openjdk@25')
    .replace(/\bjre21\b/g, 'jre25')
    .replace(/\bOLDEST_JAVA = 21\b/g, 'OLDEST_JAVA = 25')

export function migrate(root: string, check: boolean) {
  const changes: Change[] = []
  const move = (path: string, moved: (source: string) => string) => {
    if (!existsSync(join(root, path))) return
    const source = readFileSync(join(root, path), 'utf8')
    const text = moved(source)
    if (text !== source) changes.push({ path, text })
  }
  const workflows = androidWorkflows(root)
  if (workflows.length > 0) move('renovate.json', (source) => movedRenovate(source, workflows))
  for (const path of workflows) move(path, (source) => movedWorkflow(path, source))
  if (existsSync(join(root, 'android')))
    for (const path of new Bun.Glob('android/**/*.gradle.kts').scanSync(root))
      if (!/\/(?:build|\.gradle)\//.test(path)) move(path, movedGradle)
  for (const path of SCRIPTS) move(path, movedScript)
  if (check && changes.length > 0)
    throw Error(`Still on JDK 21: ${changes.map(({ path }) => path).join(', ')}`)
  // Written once everything was read: a refusal changes nothing.
  for (const { path, text } of changes) writeFileSync(join(root, path), text)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
