import { createHash } from 'node:crypto'
import { lstat, mkdir, readlink, symlink, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { z } from 'zod'

const index = 'stack/managed.json'
const links = {
  'AGENTS.md': 'CLAUDE.md',
  'GEMINI.md': 'CLAUDE.md',
  '.agents/skills': '../.claude/skills',
}
const hash = (content: string) => createHash('sha256').update(content).digest('hex')
const manifest = (files: Map<string, string>) =>
  JSON.stringify(
    Object.fromEntries(
      [...files].sort(([a], [b]) => (a < b ? -1 : 1)).map(([path, text]) => [path, hash(text)]),
    ),
    null,
    2,
  ) + '\n'

const stat = async (path: string) =>
  lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined
    throw error
  })

/** What the last sync that went to its end wrote, with the hash of each file. */
export const readInventory = async (root: string): Promise<Record<string, string>> => {
  const file = Bun.file(join(root, index))
  return (await file.exists()) ? z.record(z.string(), z.string()).parse(await file.json()) : {}
}

/** Written once every file is: an inventory ahead of the files takes those a sync cut short did
 *  not reach for local changes, and refuses the next one. */
export const writeInventory = async (root: string, files: Map<string, string>) => {
  await Bun.write(join(root, index), manifest(files))
}

export const managed = async (root: string, files: Map<string, string>, apply: boolean) => {
  const problems: string[] = []
  const missing: string[] = []
  const retired: string[] = []
  const file = Bun.file(join(root, index))
  const previous = await readInventory(root)
  if (
    Object.keys(previous).some(
      (path) =>
        path !== 'stack/VERSION' &&
        !/^(stack\/(rules|routines)\/|\.claude\/(skills|hooks)\/)/.test(path),
    )
  )
    throw Error('Invalid managed inventory')
  if (!apply && (!(await file.exists()) || (await file.text()) !== manifest(files)))
    problems.push(index + ': missing or stale')
  for (const [path, target] of Object.entries(links)) {
    const absolute = join(root, path)
    const info = await stat(absolute)
    if (!info) missing.push(path)
    else if (!info.isSymbolicLink() || (await readlink(absolute)) !== target)
      problems.push(path + ': conflicting local entry')
  }
  for (const path of [
    ...Object.keys(previous),
    ...files.keys(),
    index,
    'CLAUDE.md',
    '.claude/settings.json',
    '.agents',
  ]) {
    if (
      path.includes('..') ||
      !(
        files.has(path) ||
        /^(stack\/(rules|routines)\/|\.claude\/(skills|hooks)\/)/.test(path) ||
        [index, 'stack/VERSION', 'CLAUDE.md', '.agents', '.claude/settings.json'].includes(path)
      )
    )
      throw Error('Invalid managed path ' + path)
    const parts = path.split('/')
    for (let i = 1; i <= parts.length; i++) {
      if ((await stat(join(root, ...parts.slice(0, i))))?.isSymbolicLink())
        throw Error('Refusing to write through ' + path)
    }
    if (files.has(path) && apply && previous[path]) {
      const current = Bun.file(join(root, path))
      if (await current.exists()) {
        const text = await current.text()
        if (hash(text) !== previous[path] && text !== files.get(path))
          problems.push(path + ': modified locally')
      }
    }
    if (!previous[path] || files.has(path)) continue
    const old = Bun.file(join(root, path))
    if (!(await old.exists())) continue
    if (!apply || hash(await old.text()) !== previous[path])
      problems.push(path + ': stale managed file')
    else retired.push(path)
  }
  if (!apply) return [...problems, ...missing.map((path) => path + ': missing')]
  if (problems.length) throw Error(problems.join('\n'))
  for (const path of retired) await unlink(join(root, path))
  for (const [path, target] of Object.entries(links)) {
    if (!missing.includes(path)) continue
    await mkdir(dirname(join(root, path)), { recursive: true })
    await symlink(target, join(root, path))
  }
  return []
}
