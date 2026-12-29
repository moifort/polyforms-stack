#!/usr/bin/env bun
/**
 * Lists the dependencies of the templates that are behind the npm registry. Renovate leaves
 * `templates/` out on purpose: nothing else names them.
 *
 *   bun run templates:updates
 *
 * Reads only: installs nothing, writes nothing. A version held back on purpose has its bound and its
 * reason in scripts/template-bounds.json, and is compared with the newest version the bound allows.
 * Exits 1 on an update without a bound, a bound without a reason or no longer useful, and on a
 * package the registry did not answer for, which is said "not verified" and never up to date.
 * Never part of a pull request's CI: a third party's release would turn unrelated work red.
 */
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import semver from 'semver'

export type Manifest = { path: string; text: string }
export type Bounds = Record<string, { range?: string; reason?: string }>
export type Published = { latest: string; versions: string[] }
/** What the registry says of a package; undefined when it did not answer. */
export type Registry = (name: string) => Promise<Published | undefined>

type Dependencies = Record<string, string>
type Package = { dependencies?: Dependencies; devDependencies?: Dependencies }

/** The versions the manifests pin; those a token fills in (the package's own) are counted apart. */
export const pinnedIn = (manifests: readonly Manifest[]) => {
  const all = manifests.flatMap(({ path, text }) => {
    const { dependencies = {}, devDependencies = {} } = JSON.parse(text) as Package
    return Object.entries({ ...dependencies, ...devDependencies }).map(([name, version]) => ({
      path,
      name,
      version,
    }))
  })
  const pinned = all.filter(({ version }) => !version.includes('{{'))
  return { pinned, tokens: all.length - pinned.length }
}

export const templateUpdates = async (
  manifests: readonly Manifest[],
  bounds: Bounds,
  registry: Registry,
) => {
  const { pinned, tokens } = pinnedIn(manifests)
  const names = [...new Set(pinned.map(({ name }) => name))]
  const answers = new Map(
    await Promise.all(names.map(async (name) => [name, await registry(name)] as const)),
  )
  const updates: string[] = []
  const held: string[] = []
  const problems: string[] = []

  for (const [name, { range, reason }] of Object.entries(bounds)) {
    if (!range || !semver.validRange(range)) problems.push(`${name}: its bound has no valid range`)
    if (!reason?.trim()) problems.push(`${name}: its bound has no reason`)
    if (!names.includes(name)) problems.push(`${name}: bound of no use, no template depends on it`)
    const latest = answers.get(name)?.latest
    if (range && latest && semver.satisfies(latest, range))
      problems.push(`${name}: bound of no use, ${range} already allows ${latest}`)
  }
  for (const name of names)
    if (!answers.get(name)) problems.push(`${name}: not verified, the registry did not answer`)

  for (const { path, name, version } of pinned) {
    const answer = answers.get(name)
    if (!answer) continue
    if (!semver.valid(version)) {
      problems.push(`${path}: ${name} ${version} is not an exact version`)
      continue
    }
    const { latest, versions } = answer
    const range = bounds[name]?.range
    const newest = range ? semver.maxSatisfying(versions, range) : latest
    if (newest && semver.gt(newest, version))
      updates.push(`${path}: ${name} ${version} -> ${newest}`)
    if (range && semver.gt(latest, version) && !semver.satisfies(latest, range))
      held.push(`${name} ${version}, held to ${range} (${latest} exists): ${bounds[name]?.reason}`)
  }
  return { updates, held, problems, tokens, read: pinned.length }
}

const npm: Registry = async (name) => {
  try {
    const response = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2F')}`, {
      headers: { accept: 'application/vnd.npm.install-v1+json' },
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) return undefined
    const answer = (await response.json()) as {
      'dist-tags'?: { latest?: string }
      versions?: Record<string, unknown>
    }
    const latest = answer['dist-tags']?.latest
    return latest ? { latest, versions: Object.keys(answer.versions ?? {}) } : undefined
  } catch {
    return undefined
  }
}

/** Every package.json and package.merge.json of the templates. */
export const templateManifests = async (root: string): Promise<Manifest[]> => {
  const files = await readdir(join(root, 'templates'), { recursive: true })
  const paths = files.filter((file) => /(?:^|\/)package(?:\.merge)?\.json$/.test(file)).sort()
  return Promise.all(
    paths.map(async (path) => ({
      path: `templates/${path}`,
      text: await Bun.file(join(root, 'templates', path)).text(),
    })),
  )
}

if (import.meta.main) {
  const root = join(import.meta.dir, '..')
  const bounds = (await Bun.file(join(root, 'scripts/template-bounds.json')).json()) as Bounds
  const found = await templateUpdates(await templateManifests(root), bounds, npm)
  const { updates, held, problems, tokens, read } = found
  const list = (title: string, lines: readonly string[]) => {
    if (lines.length > 0) console.log(`${title}\n${lines.map((line) => `  ${line}`).join('\n')}\n`)
  }
  list('To update, or to bound with a reason in scripts/template-bounds.json:', updates)
  list('To settle:', problems)
  list('Held back:', held)
  console.log(`${read} versions read, ${tokens} left out (filled in by the package)`)
  process.exit(updates.length + problems.length > 0 ? 1 : 0)
}
