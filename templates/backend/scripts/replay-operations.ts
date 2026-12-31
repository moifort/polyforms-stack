// Asks two versions of the GraphQL server, main's and this branch's, whether they accept every
// operation the apps send: those of main and of every release tag.
//
//   git fetch --tags && bun install && bun run graphql:replay [base]     # base: origin/main
//
// Run it on the branch that moves `graphql` or `@apollo/server`. A minor version may add a limit that
// refuses an operation an installed build sends, and no test of the server sends those. Only a
// difference counts: an old operation the schema of today refuses is refused by both. Nothing is
// resolved, no data is read; the packages of the base are installed in a temporary folder.
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DefinitionNode, DocumentNode } from 'graphql'

/** What `server/system/graphql-server.ts` gives Apollo that changes what it refuses
 *  (`validationOptions`, `maxRecursiveSelections`); copied here when the project sets one. */
const SERVER_OPTIONS = {}

const PACKAGES = ['@apollo/server', 'graphql'] as const
const SCHEMA = 'shared/schema.graphql'
const RELEASES = ['v*', 'ios-v*', 'android-v*']
/** The errors of an operation refused before it runs. */
const REFUSALS = new Set(['GRAPHQL_PARSE_FAILED', 'GRAPHQL_VALIDATION_FAILED'])

type GraphQL = Pick<typeof import('graphql'), 'buildSchema' | 'parse' | 'print' | 'visit'>
type Refusal = string | undefined
export type Judge = (query: string) => Promise<Refusal>

/** Each operation of an app as it is sent, with the fragments it reaches in any file. */
export const operationsIn = (
  documents: readonly string[],
  { parse, print, visit }: GraphQL,
): Map<string, string> => {
  const definitions = documents.flatMap((text) => parse(text, { noLocation: true }).definitions)
  const fragments = new Map<string, DefinitionNode>()
  for (const definition of definitions)
    if (definition.kind === 'FragmentDefinition') fragments.set(definition.name.value, definition)
  const reached = (from: DefinitionNode, found: Set<string>): Set<string> => {
    visit(from, {
      FragmentSpread: ({ name: { value } }) => {
        const fragment = fragments.get(value)
        if (!fragment || found.has(value)) return
        found.add(value)
        reached(fragment, found)
      },
    })
    return found
  }
  const sent = new Map<string, string>()
  for (const definition of definitions) {
    if (definition.kind !== 'OperationDefinition') continue
    const used = [...reached(definition, new Set())].sort()
    const document = {
      kind: 'Document',
      definitions: [definition, ...used.map((name) => fragments.get(name) as DefinitionNode)],
    } as DocumentNode
    sent.set(print(document), definition.name?.value ?? 'anonymous')
  }
  return sent
}

/** The operations one of the two servers refuses and the other accepts. */
export const differences = async (
  operations: ReadonlyMap<string, string>,
  before: Judge,
  after: Judge,
) => {
  const refused: { name: string; why: string }[] = []
  const accepted: string[] = []
  let invalid = 0
  for (const [query, name] of operations) {
    const [then, now] = [await before(query), await after(query)]
    if (then === undefined && now !== undefined) refused.push({ name, why: now })
    else if (then !== undefined && now === undefined) accepted.push(name)
    else if (then !== undefined) invalid += 1
  }
  return { refused, accepted, invalid }
}

const run = (command: string[], cwd = '.') => {
  const { exitCode, stdout, stderr } = Bun.spawnSync(command, { cwd })
  if (exitCode !== 0) throw Error(`${command.join(' ')}: ${stderr.toString().trim()}`)
  return stdout.toString()
}
const lines = (text: string) => text.split('\n').filter(Boolean)

const documentsAt = (ref: string) =>
  lines(run(['git', 'ls-tree', '-r', '--name-only', ref, '--', 'ios', 'android']))
    .filter((path) => path.endsWith('.graphql'))
    .map((path) => run(['git', 'show', `${ref}:${path}`]))

/** The server of the packages installed in `folder`, on today's schema and without a resolver. */
const serverIn = async (folder: string) => {
  const load = (name: string) => import(Bun.resolveSync(name, folder))
  const graphql = (await load('graphql')) as GraphQL
  const { ApolloServer } = (await load('@apollo/server')) as typeof import('@apollo/server')
  const server = new ApolloServer({
    ...SERVER_OPTIONS,
    schema: graphql.buildSchema(await Bun.file(SCHEMA).text()),
    logger: { debug() {}, info() {}, warn() {}, error() {} },
  })
  const judge: Judge = async (query) => {
    const { body } = await server.executeOperation({ query })
    const errors = body.kind === 'single' ? (body.singleResult.errors ?? []) : []
    return errors.find(({ extensions }) => REFUSALS.has(String(extensions?.code)))?.message
  }
  return { graphql, judge }
}

const versionsAt = (manifest: string) => {
  const { dependencies = {} } = JSON.parse(manifest) as { dependencies?: Record<string, string> }
  return PACKAGES.map((name) => {
    if (!dependencies[name]) throw Error(`package.json does not depend on ${name}`)
    return `${name}@${dependencies[name]}`
  })
}

const check = async (base: string): Promise<number> => {
  const old = versionsAt(run(['git', 'show', `${base}:package.json`]))
  const now = versionsAt(await Bun.file('package.json').text())
  if (old.join() === now.join()) {
    console.log(`Nothing to compare: ${base} has ${old.join(' and ')} too`)
    return 0
  }
  const work = await mkdtemp(join(tmpdir(), 'replay-operations-'))
  try {
    await Bun.write(join(work, 'package.json'), '{ "private": true }')
    run([process.execPath, 'add', '--exact', '--ignore-scripts', ...old], work)
    const before = await serverIn(work)
    const after = await serverIn(process.cwd())

    const releases = lines(run(['git', 'tag', '--list', ...RELEASES]))
    const operations = new Map<string, string>()
    for (const ref of [base, ...releases])
      for (const [query, name] of operationsIn(documentsAt(ref), before.graphql))
        operations.set(query, name)
    if (operations.size === 0) throw Error(`no operation of an app found at ${base}`)

    const { refused, accepted, invalid } = await differences(operations, before.judge, after.judge)
    console.log(`${old.join(' and ')}, then ${now.join(' and ')}`)
    console.log(
      `${operations.size} operations, of ${base} and ${releases.length} release(s): ${refused.length} newly refused, ${accepted.length} newly accepted, ${invalid} refused by both`,
    )
    for (const name of accepted) console.log(`newly accepted: ${name}`)
    for (const { name, why } of refused) console.error(`::error::newly refused: ${name}: ${why}`)
    return refused.length === 0 ? 0 : 1
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

if (import.meta.main) process.exit(await check(process.argv[2] ?? 'origin/main'))
