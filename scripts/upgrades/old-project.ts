import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

/** A file as a past version of the package gave it to a project. */
export const shipped = (tag: string, path: string) =>
  execFileSync('git', ['show', `${tag}:templates/${path}`], { encoding: 'utf8' }).replace(
    /\{\{[A-Z_]+\}\}/g,
    'sample',
  )

/** A project holding `files`, for as long as `play` runs. */
export const withProject = (
  files: Record<string, string>,
  play: (project: {
    root: string
    read: (path: string) => string
    write: (path: string, text: string) => void
  }) => void,
) => {
  const root = mkdtempSync(join(tmpdir(), 'stack-upgrade-'))
  const read = (path: string) => readFileSync(join(root, path), 'utf8')
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  try {
    for (const [path, text] of Object.entries(files)) write(path, text)
    play({ root, read, write })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

type Migrate = (root: string, check: boolean) => void

/** Refused before, applied, then applied again without a change. Answers the file. */
export const appliedTwice = (
  migrate: Migrate,
  root: string,
  read: (path: string) => string,
  path: string,
): string => {
  assert.throws(() => migrate(root, true))
  migrate(root, false)
  migrate(root, true)
  const once = read(path)
  migrate(root, false)
  assert.equal(read(path), once)
  return once
}
