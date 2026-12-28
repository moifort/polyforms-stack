import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { migrate } from '../../migrations/1.16.0/android-release-dsn'
import { appliedTwice, shipped, withProject } from './old-project'

const path = '.github/workflows/release-android.yml'
const gradle = 'android/app/build.gradle.kts'
const reads = (name: string) => `val dsn = System.getenv("${name}") ?: ""\n`
const old = shipped('v1.10.0', `android/${path}`).replace(
  'timeout-minutes: 45',
  'timeout-minutes: 50',
)
const today = readFileSync(`templates/android/${path}`, 'utf8').replace(
  /\{\{[A-Z_]+\}\}/g,
  'sample',
)
withProject({ [path]: old, [gradle]: reads('SENTRY_DSN') }, ({ root, read }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  assert.equal(upgraded, today.replace('timeout-minutes: 45', 'timeout-minutes: 50'))
})
// The Gradle file reads another name: the build is given that one, from the same secret.
withProject({ [path]: old, [gradle]: reads('ANDROID_SENTRY_DSN') }, ({ root, read, write }) => {
  const upgraded = appliedTwice(migrate, root, read, path)
  assert.match(upgraded, /^ {10}ANDROID_SENTRY_DSN: \$\{\{ secrets\.ANDROID_SENTRY_DSN \}\}$/m)
  assert.match(upgraded, /if \[ -z "\$SENTRY_DSN" \]/)
  // A guard already there does not hide a variable the build is not given.
  write(path, today)
  assert.throws(() => migrate(root, true), /not given ANDROID_SENTRY_DSN/)
  const custom = old.replace(/^.*secrets\.ANDROID_SENTRY_DSN.*\n/m, '')
  write(path, custom)
  assert.throws(() => migrate(root, false), /manually/)
  assert.equal(read(path), custom)
})
withProject({}, ({ root }) => migrate(root, true))
