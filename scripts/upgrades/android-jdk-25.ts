import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.30.0/android-jdk-25'
import { appliedTwice, shipped, withProject } from './old-project'

const renovate = 'renovate.json'
const release = '.github/workflows/release-android.yml'
const e2e = '.github/workflows/e2e.yml'
const gradle = 'android/app/build.gradle.kts'
const script = 'scripts/e2e.sh'
const template = (path: string) => readFileSync(`templates/${path}`, 'utf8')
type Rule = { matchPackageNames?: string[]; matchFileNames?: string[] }
const jdk = (text: string) =>
  (JSON.parse(text) as { packageRules: Rule[] }).packageRules.filter(({ matchPackageNames }) =>
    matchPackageNames?.includes('java-jdk'),
  )
// What 1.21.0 left in a project: the rule of today, held to 21.
const today = template('base/renovate.json')
const old = today.replace('on JDK 25', 'on JDK 21').replace('"/^25', '"/^21')
assert.notEqual(old, today)
const files = {
  [renovate]: old,
  [release]: shipped('v1.19.0', 'android/.github/workflows/release-android.yml'),
  [e2e]: 'jobs: {} # emulators of the android app\n          java-version: 21\n',
  [gradle]:
    'compileOptions { targetCompatibility = JavaVersion.VERSION_21 }\nkotlin { jvmToolchain(21) }\nval minSdk = 21\n',
  [script]: 'for c in /opt/outils/jre21/bin /opt/homebrew/opt/openjdk@21/bin; do\n',
}

withProject(files, ({ root, read, write }) => {
  assert.throws(() => migrate(root, true), /Still on JDK 21/)
  assert.equal(appliedTwice(migrate, root, read, renovate), today)
  migrate(root, true)
  assert.match(read(release), /java-version: '25'/)
  // No Gradle there: that workflow follows its own JDK.
  assert.equal(read(e2e), files[e2e])
  assert.equal(
    read(gradle),
    'compileOptions { targetCompatibility = JavaVersion.VERSION_25 }\nkotlin { jvmToolchain(25) }\nval minSdk = 21\n',
  )
  assert.equal(read(script), files[script]?.replaceAll('21', '25'))

  // No bound of its own: it receives the one the package ships.
  const [shippedRule] = jdk(today)
  const bare = JSON.parse(today) as { packageRules: Rule[] }
  bare.packageRules = bare.packageRules.filter(
    ({ matchPackageNames }) => !matchPackageNames?.includes('java-jdk'),
  )
  write(renovate, `${JSON.stringify(bare, null, 2)}\n`)
  assert.deepEqual(jdk(appliedTwice(migrate, root, read, renovate)), [shippedRule])

  // Another bound, or another version: a person decides, and nothing is written.
  write(renovate, old.replace(/"allowedVersions": "\/\^21[^\n]*/, '"allowedVersions": "<22"'))
  write(gradle, files[gradle] as string)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(gradle), files[gradle])
  write(renovate, old)
  write(release, (files[release] as string).replace("'21'", '${{ matrix.java }}'))
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(renovate), old)
})
withProject({}, ({ root }) => migrate(root, true))
