import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { reaches, type Rule } from '../../migrations/1.18.0/android-jdk-bound'
import { migrate } from '../../migrations/1.21.0/android-jdk-files'
import { appliedTwice, shipped, withProject } from './old-project'

const renovate = 'renovate.json'
const build = '.github/workflows/build-android.yml'
const release = '.github/workflows/release-android.yml'
const tester = '.github/workflows/tester-apk.yml'
const e2e = '.github/workflows/e2e.yml'
const gradle = (name: string) => `name: ${name}\non: push\njobs: {} # ./gradlew, java-version: 21\n`
const files = {
  [build]: gradle('Build Android'),
  [release]: gradle('Release Android'),
  [tester]: gradle('Android tester APK'),
  [e2e]: 'name: End-to-end\non: push\njobs: {} # java-version: 25\n',
}

type Rules = { packageRules: Rule[] }
const parsed = (text: string) => (JSON.parse(text) as Rules).packageRules
/** The versions Renovate may offer for the JDK of a workflow: the last rule that says so wins. */
const offered = (text: string, path: string) => {
  const allowed = parsed(text).findLast(
    (rule) =>
      rule.allowedVersions !== undefined &&
      [...(rule.matchPackageNames ?? []), ...(rule.matchDepNames ?? [])].includes('java-jdk') &&
      reaches(rule, path),
  )?.allowedVersions
  const pattern = allowed && new RegExp(allowed.slice(1, -1))
  return ['21.0.10+7', '22.0.1', '25.0.6+9'].filter((version) => !pattern || pattern.test(version))
}
const everywhere = (text: string) => {
  for (const path of [build, release, tester]) assert.deepEqual(offered(text, path), ['21.0.10+7'])
  assert.deepEqual(offered(text, e2e), ['21.0.10+7', '22.0.1', '25.0.6+9'])
}

// What 1.19.0 gave every project, with a rule of its own.
const own = `    {
      "description": "Kept by the project",
      "matchPackageNames": ["graphql"],
      "allowedVersions": "<17"
    },
`
const old = shipped('v1.19.0', 'base/renovate.json').replace(
  '"packageRules": [\n',
  (opening) => opening + own,
)
assert.deepEqual(offered(old, e2e), ['21.0.10+7'])
withProject({ [renovate]: old, ...files }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, renovate)
  everywhere(upgraded)
  assert.ok(upgraded.includes(own))
  // The rest is what the package ships, the sentence of the rule apart.
  const today = parsed(
    readFileSync('templates/base/renovate.json', 'utf8').replace('"/^25', '"/^21'),
  )
  const silent = (rules: Rule[]) => rules.map((rule) => ({ ...rule, description: '' }))
  assert.deepEqual(silent(parsed(upgraded).slice(1)), silent(today))
  execFileSync(process.execPath, ['fmt', '--check', join(root, renovate)], { stdio: 'pipe' })

  // Its own rule already held the Android files: it stays, and the wide one goes.
  const limited = (names: string[]) => `    {
      "description": "Held by the project",
      "matchDepNames": ["java-jdk"],
      "matchFileNames": ${JSON.stringify(names)},
      "allowedVersions": "/^21(\\\\.|\\\\+|$)/"
    },
`
  const twice = (names: string[]) => old.replace(own, limited(names))
  write(renovate, twice([build, release, tester]))
  const once = appliedTwice(migrate, root, read, renovate)
  assert.equal(parsed(once).filter(({ allowedVersions }) => allowedVersions).length, 1)
  assert.ok(once.includes('Held by the project'))
  everywhere(once)
  // It held one of them only: the wide rule is narrowed, and reaches the others.
  write(renovate, twice([build]))
  everywhere(appliedTwice(migrate, root, read, renovate))

  // Another bound, or files named by an expression: a person decides, and nothing is written.
  for (const custom of [
    old.replace(/"allowedVersions": "\/\^21[^\n]*/, '"allowedVersions": "<22"'),
    twice(['/android/']),
  ]) {
    write(renovate, custom)
    assert.throws(() => migrate(root, false), /manually/)
    assert.equal(read(renovate), custom)
  }
})
withProject({}, ({ root }) => migrate(root, true))
