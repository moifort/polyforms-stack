import semver from 'semver'
import type { Migration } from './migrations'

/** The first version whose manual steps all have an entry `stack migrations` lists. */
const LISTED_SINCE = '1.3.0'

/** The bullets of the Upgrade part of each version, a bullet on several lines joined. */
export const upgradeSteps = (changelog: string): { version: string; steps: string[] }[] =>
  changelog
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const upgrade = section.split(/^### Upgrade$/m)[1]?.split(/^### /m)[0] ?? ''
      return {
        version: section.split(' ', 1)[0] as string,
        steps: upgrade
          .split(/^- /m)
          .slice(1)
          .map((step) => step.replace(/\s+/g, ' ').trim()),
      }
    })

/** The steps given a risk that no migration of their version carries: an upgrade reads the list
 *  of migrations, and takes a version without one for safe. */
export const unlistedReviews = (
  changelog: string,
  migrations: readonly Pick<Migration, 'id' | 'version'>[],
): string[] =>
  upgradeSteps(changelog)
    .filter(({ version }) => semver.valid(version) && semver.gte(version, LISTED_SINCE))
    .flatMap(({ version, steps }) => {
      const ids = migrations.filter((m) => m.version === version).map((m) => m.id)
      return steps
        .filter((step) => /\(\*\*(?:safe|review)\*\*/.test(step))
        .filter((step) => !ids.some((id) => step.includes(`\`${id}\``)))
        .map((step) => `CHANGELOG.md: ${version} has a step without a migration: ${step}`)
    })

/** The searches of a project's prose that miss a name written in another case: `HolyClaude` for
 *  `holyclaude`. A search of code keeps its case, which means something there. */
export const caseBoundDocSearches = (text: string): string[] =>
  [...text.matchAll(/\bgrep\s+-[^`]*?(?=`|\n---\n|\n\n|$)/g)]
    .map(([found]) => {
      const command = found.replace(/\s+/g, ' ').trim()
      // The options of what the search is piped into are not its own.
      return command.split(
        / \| (?=(?:grep|sort|uniq|head|tail|wc|awk|sed|cut|xargs) )/,
        1,
      )[0] as string
    })
    .filter((command) => {
      const flags = [...command.matchAll(/ (-[a-zA-Z]+|--[a-z-]+)/g)].map((m) => m[1] as string)
      const has = (short: RegExp, long: string) =>
        flags.some((flag) => (flag.startsWith('--') ? flag === long : short.test(flag)))
      const prose = /(?:^|[\s/])(?:docs\b|[\w-]+\.md\b)|\*\.md\b/.test(command)
      return prose && has(/[rR]/, '--recursive') && !has(/[iy]/, '--ignore-case')
    })

const DELAY = /^[+-](?:cadence:.*|.*\b\d+(?:[.,]\d+)?\s?(?:s|seconds?|min|minutes?|h|hours?)\b.*)$/i
const delaysIn = (line: string) =>
  line.startsWith('+cadence:') || line.startsWith('-cadence:')
    ? [line.slice(1)]
    : [...line.matchAll(/\b\d+(?:[.,]\d+)?\s?(?:s|seconds?|min|minutes?|h|hours?)\b/gi)].map(
        ([delay]) => delay,
      )

/** The routines whose diff takes away a delay or a cadence that existed, and that the added lines of
 *  the changelog do not name: the scheduled task around them keeps the old one. */
export const undeclaredDelays = (diff: string, added: readonly string[]): string[] =>
  diff
    .split(/^diff --git /m)
    .slice(1)
    .flatMap((file) => {
      const path = file.match(/^\+\+\+ b\/(.+)$/m)?.[1]
      if (!path) return []
      const lines = file.split('\n').filter((line) => DELAY.test(line))
      const of = (sign: string) => lines.filter((line) => line.startsWith(sign)).flatMap(delaysIn)
      const kept = of('+')
      const changed = of('-').some((delay) => !kept.includes(delay))
      return changed && !added.some((line) => line.startsWith(`- Routine ${path}:`)) ? [path] : []
    })
