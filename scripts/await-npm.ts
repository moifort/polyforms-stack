/**
 * Waits until npm serves a version, fifteen minutes at most. `npm publish` answers as soon as the
 * package is received, and npm takes minutes to process it: 1.19.0 had its GitHub release before
 * anyone could install it.
 *
 *   bun scripts/await-npm.ts <version>
 *
 * Reads what an install reads, the document of the package. It never publishes: past the limit it
 * fails and says so, and running the workflow again only waits again.
 */
const REGISTRY = 'https://registry.npmjs.org'
const NAME = '@moifort/stack'

export type Settings = {
  registry?: string
  limitMs?: number
  pauseMs?: number
  say?: (line: string) => void
}

/** Whether the registry served the version before the limit. */
export const awaitVersion = async (
  version: string,
  {
    registry = REGISTRY,
    limitMs = 15 * 60_000,
    pauseMs = 15_000,
    say = console.log,
  }: Settings = {},
): Promise<boolean> => {
  const until = Date.now() + limitMs
  for (;;) {
    const answer = await read(registry, version)
    if (answer === 'served') return true
    if (Date.now() + pauseMs > until) return false
    say(`${NAME}@${version}: ${answer}, asked again in ${pauseMs / 1000} s`)
    await Bun.sleep(pauseMs)
  }
}

const read = async (registry: string, version: string): Promise<string> => {
  try {
    const response = await fetch(`${registry}/${NAME.replace('/', '%2f')}`, {
      headers: { accept: 'application/vnd.npm.install-v1+json', 'cache-control': 'no-cache' },
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) return `npm answers ${response.status}`
    const { versions = {} } = (await response.json()) as { versions?: Record<string, unknown> }
    return version in versions ? 'served' : 'not there yet'
  } catch (error) {
    return `npm not read (${error instanceof Error ? error.message : error})`
  }
}

if (import.meta.main) {
  const [version] = process.argv.slice(2)
  if (!version) throw Error('usage: bun scripts/await-npm.ts <version>')
  if (!(await awaitVersion(version))) {
    console.error(
      `::error::npm took ${NAME}@${version} and does not serve it after fifteen minutes. Nothing was published twice: run this job again once npm shows the version`,
    )
    process.exit(1)
  }
  console.log(`npm serves ${NAME}@${version}`)
}
