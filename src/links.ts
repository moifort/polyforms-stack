import { dirname, join } from 'node:path'
import { ROUTINE_STACKS, RULE_STACKS } from './catalogue'
import type { Stack } from './config'

/** The links to a file some projects do not receive, accepted one pair at a time with the reason:
 *  what the target says there is of no use to a project without its stack. */
export const OPTIONAL_LINKS: Record<string, Record<string, string>> = {
  'rules/01-workflow.md': {
    'rules/09-backend.md': 'the local stack of the end-to-end suites runs the server',
    'rules/10-ios.md': 'the line on the app is for a project with one',
    'rules/11-ops.md': 'the line on the API contract is for a project with a server',
    'rules/12-ci.md': 'the template workflows come with a server or an app',
    'rules/13-ai.md': 'a paid AI call exists in a project with AI alone',
    'rules/18-design.md': 'the design board draws an app',
    'rules/19-android.md': 'the line on Android is for a project with the app',
  },
  'rules/04-push.md': { 'rules/10-ios.md': 'the install on the phone needs an app' },
  'rules/05-release.md': {
    'rules/07-appstore.md': 'the App Store sells an iOS app',
    'rules/09-backend.md': 'the local stack of the end-to-end suites runs the server',
    'rules/11-ops.md': 'an API to keep compatible is a server',
  },
  'rules/08-copy.md': { 'rules/17-landing.md': 'the landing page is the site' },
  'rules/12-ci.md': {
    'rules/09-backend.md': 'the checks on server code are for a project with a server',
    'rules/10-ios.md': 'the checks on the app are for a project with one',
    'rules/11-ops.md': 'the checks on the infrastructure are for a project with a server',
  },
  'rules/13-ai.md': { 'rules/09-backend.md': 'the AI calls leave from the server' },
  'rules/15-tooling.md': { 'rules/14-infra.md': 'the observer account reads a server' },
  'rules/16-routines.md': {
    'rules/11-ops.md': 'the Sentry triage it points to is a server matter',
  },
  'rules/17-landing.md': { 'rules/07-appstore.md': 'the store badge is for an iOS app' },
  'rules/18-design.md': { 'rules/10-ios.md': 'the Swift components are for an iOS app' },
  'rules/19-android.md': {
    'rules/09-backend.md': 'the tag of a notification is also set by the server, if there is one',
    'rules/10-ios.md': 'Android mirrors the iOS app',
  },
  'routines/daily-health.md': {
    'routines/e2e-nightly.md': 'the test account exists with the end-to-end suites alone',
  },
  'routines/dependency-upgrade.md': { 'rules/11-ops.md': 'the detail of the security reading' },
  'routines/e2e-nightly.md': { 'rules/09-backend.md': 'the local stack runs the server' },
}

const stacksOf = (path: string): readonly Stack[] | undefined => {
  const [dir, name = ''] = path.split('/')
  return (dir === 'rules' ? RULE_STACKS : ROUTINE_STACKS)[name]
}
const said = (stacks: readonly Stack[] | undefined) => stacks?.join(' or ') ?? 'every project'

/** The rules and routines a file links to, relative to the package, each once. */
export const linkedFrom = (path: string, text: string): string[] => [
  ...new Set(
    [...text.matchAll(/\]\(([^)\s#]+\.md)(?:#[^)\s]*)?\)/g)]
      .map(([, link]) => link as string)
      .filter((link) => !/^[a-z]+:/.test(link))
      .map((link) => join(dirname(path), link))
      .filter((target) => /^(rules|routines)\//.test(target) && target !== path),
  ),
]

/** The links of a rule or a routine that lead nowhere in a project holding one and not the other. */
export const strandedLinks = (
  files: readonly { path: string; text: string }[],
  accepted: typeof OPTIONAL_LINKS = OPTIONAL_LINKS,
): string[] => {
  const used = new Set<string>()
  const problems = files.flatMap(({ path, text }) =>
    linkedFrom(path, text).flatMap((target) => {
      const [from, to] = [stacksOf(path), stacksOf(target)]
      // The target is there whatever brought the file in.
      if (!to || from?.every((stack) => to.includes(stack))) return []
      if (accepted[path]?.[target]) {
        used.add(`${path} ${target}`)
        return []
      }
      return [
        `${path} (${said(from)}) links to ${target} (${said(to)}): a project can receive the first without the second. Move what it says, or accept the pair in src/links.ts with its reason`,
      ]
    }),
  )
  const unused = Object.entries(accepted).flatMap(([path, targets]) =>
    Object.keys(targets)
      .filter((target) => !used.has(`${path} ${target}`))
      .map(
        (target) => `src/links.ts: accepts ${path} to ${target}, which is no such link any more`,
      ),
  )
  return [...problems, ...unused]
}
