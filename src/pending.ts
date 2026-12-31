import { join } from 'node:path'
import { z } from 'zod'
import { applies } from './catalogue'
import type { Stack } from './config'
import type { Migration } from './migrations'

/** The migrations an upgrade merged without, each with its reason. Versioned in the project, beside
 *  `stack.config.json`: the rules `sync` wrote describe code they have not reached yet. */
export const PENDING_FILE = 'stack.pending.json'

const Pending = z.strictObject({
  migrations: z.array(z.strictObject({ id: z.string(), why: z.string().trim().min(10) })),
})
export type Pending = z.infer<typeof Pending>['migrations'][number]

export const readPending = async (root: string): Promise<Pending[]> => {
  const file = Bun.file(join(root, PENDING_FILE))
  if (!(await file.exists())) return []
  const { data, error } = Pending.safeParse(await file.json().catch(() => undefined))
  if (!data) throw Error(`${PENDING_FILE}: unreadable, ${error.issues[0]?.message}`)
  return data.migrations
}

const writePending = async (root: string, migrations: Pending[]) => {
  const file = Bun.file(join(root, PENDING_FILE))
  if (migrations.length > 0) await Bun.write(file, `${JSON.stringify({ migrations }, null, 2)}\n`)
  else if (await file.exists()) await file.delete()
}

const concerns = ({ stacks }: Migration, project: readonly Stack[]) =>
  stacks.includes('any') || applies(stacks as Stack[], project)

/** The migrations of the list, in the package's order; an entry that names none of this project's
 *  is a problem: a list that names nothing hides what is left. */
export const resolvePending = (
  pending: readonly Pending[],
  all: readonly Migration[],
  stacks: readonly Stack[],
): { left: (Migration & { why: string })[]; problems: string[] } => {
  const reasons = new Map(pending.map(({ id, why }) => [id, why]))
  const known = all.filter((migration) => concerns(migration, stacks))
  return {
    left: known.flatMap((migration) => {
      const why = reasons.get(migration.id)
      return why === undefined ? [] : [{ ...migration, why }]
    }),
    problems: [
      ...[...reasons.keys()]
        .filter((id) => !known.some((migration) => migration.id === id))
        .map((id) => `${PENDING_FILE}: ${id} is no migration of this project`),
      ...(reasons.size < pending.length ? [`${PENDING_FILE}: a migration is listed twice`] : []),
    ],
  }
}

type Project = { root: string; stacks: readonly Stack[]; all: readonly Migration[] }

export const addPending = async ({ root, stacks, all }: Project, id: string, why: string) => {
  const pending = [...(await readPending(root)), { id, why }]
  const { problems } = resolvePending(pending, all, stacks)
  if (problems.length > 0) throw Error(problems.join('\n'))
  Pending.parse({ migrations: pending })
  await writePending(root, pending)
}

/** Takes a migration off the list, which its own check alone allows. One without a check is taken
 *  off on the word of whoever verified it. */
export const settlePending = async ({ root, all }: Project, id: string): Promise<string> => {
  const pending = await readPending(root)
  if (!pending.some((entry) => entry.id === id)) throw Error(`${PENDING_FILE} does not list ${id}`)
  const check = all.find((migration) => migration.id === id)?.check
  if (check) {
    const { exitCode } = Bun.spawnSync(['bash', '-c', check], {
      cwd: root,
      stdout: 'inherit',
      stderr: 'inherit',
    })
    if (exitCode !== 0) throw Error(`${id} stays on the list, its check fails: ${check}`)
  }
  await writePending(
    root,
    pending.filter((entry) => entry.id !== id),
  )
  return check
    ? `${id}: its check passes`
    : `${id}: no check, say in the pull request what was read`
}
