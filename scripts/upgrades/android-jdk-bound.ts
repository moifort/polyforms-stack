import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.18.0/android-jdk-bound'
import { appliedTwice, shipped, withProject } from './old-project'

const renovate = 'renovate.json'
const build = '.github/workflows/build-android.yml'
const release = '.github/workflows/release-android.yml'
const server = '.github/workflows/server.yml'
const local = `    {
      "description": "Kept by the project",
      "matchPackageNames": ["graphql"],
      "allowedVersions": "<17"
    },
`
const old = shipped('v1.16.0', 'base/renovate.json').replace(
  '"packageRules": [\n',
  (opening) => opening + local,
)
const workflow = (version: string) =>
  `name: Build Android\njobs:\n  build:\n    steps:\n      - uses: actions/setup-java@v5\n        with:\n          distribution: temurin\n          java-version: ${version}\n          cache: gradle\n`
type Rules = { packageRules: { matchPackageNames?: string[]; allowedVersions?: string }[] }
const rules = (text: string) => (JSON.parse(text) as Rules).packageRules
const jdk = ({ matchPackageNames }: Rules['packageRules'][number]) =>
  matchPackageNames?.includes('java-jdk')

withProject(
  {
    [renovate]: old,
    [build]: workflow("'25' # the newest"),
    [release]: shipped('v1.16.0', 'android/.github/workflows/release-android.yml'),
    [server]: 'jobs:\n  a:\n    steps:\n      - with:\n          java-version: 25\n',
  },
  ({ root, read, write }) => {
    const [before, others] = [read(release), read(server)]
    const upgraded = appliedTwice(migrate, root, read, renovate)
    assert.equal(read(build), workflow("'21' # the newest"))
    // Already on 21, and a workflow that builds no Android: untouched.
    assert.equal(read(release), before)
    assert.equal(read(server), others)
    // The project's bound stays, and the new one is the rule the package ships.
    assert.ok(upgraded.includes(local))
    const today = rules(readFileSync('templates/base/renovate.json', 'utf8')).find(jdk)
    assert.deepEqual(rules(upgraded).find(jdk), today)
    assert.deepEqual(
      rules(upgraded).filter((rule) => !jdk(rule)),
      rules(old),
    )
    const allowed = new RegExp((today?.allowedVersions as string).slice(1, -1))
    assert.deepEqual(
      ['21', '21.0.9+10', '22', '210', '25.0.1'].filter((version) => allowed.test(version)),
      ['21', '21.0.9+10'],
    )

    // Another bound, or a version a variable holds: a person decides, and nothing is written.
    const other = upgraded.replace(JSON.stringify(today?.allowedVersions), '"<22"')
    assert.notEqual(other, upgraded)
    write(renovate, other)
    write(build, workflow('25'))
    assert.throws(() => migrate(root, false), /manually/)
    assert.equal(read(build), workflow('25'))
    write(renovate, old)
    write(build, workflow('${{ matrix.java }}'))
    assert.throws(() => migrate(root, false), /manually/)
    assert.equal(read(renovate), old)
  },
)
withProject({}, ({ root }) => migrate(root, true))
