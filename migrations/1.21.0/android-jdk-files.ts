import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  androidWorkflows,
  filesFor,
  filesLine,
  jdkBounds,
  reaches,
  type Rule,
} from '../1.18.0/android-jdk-bound'

export type Piece = { start: number; end: number; rule: Rule }

/** Where each rule of `packageRules` stands in the text, which keeps the layout of the others. */
export const rulesIn = (source: string): Piece[] => {
  const opening = /"packageRules":\s*\[/.exec(source)
  const pieces: Piece[] = []
  if (!opening) return pieces
  let depth = 0
  let start = 0
  for (let i = opening.index + opening[0].length; i < source.length; i++) {
    const char = source[i]
    if (char === '"') {
      i++
      while (source[i] !== '"') i += source[i] === '\\' ? 2 : 1
    } else if (char === '{' || char === '[') {
      if (depth++ === 0) start = i
    } else if (char === '}' || char === ']') {
      if (depth === 0) break
      if (--depth === 0)
        pieces.push({ start, end: i + 1, rule: JSON.parse(source.slice(start, i + 1)) as Rule })
    }
  }
  return pieces
}

const withoutPiece = (source: string, { start, end }: Piece) => {
  const after = /^\s*,\s*/.exec(source.slice(end))
  if (after) return source.slice(0, start) + source.slice(end + after[0].length)
  return source.slice(0, start).replace(/,\s*$/, '') + source.slice(end)
}

const narrowed = (source: string, workflows: readonly string[]): string => {
  const pieces = rulesIn(source)
  const own = jdkBounds(
    pieces.map(({ rule }) => rule),
    workflows,
  )
  const wide = pieces.filter(({ rule }) => own.includes(rule) && !rule.matchFileNames)
  const [first] = wide
  if (!first) return source
  if (wide.length > 1) throw Error('Review renovate.json manually: java-jdk is bound twice')
  // The project had already held its own files: the wide rule repeats it.
  const limited = own.filter((rule) => rule !== first.rule)
  if (
    workflows.length > 0 &&
    workflows.every((path) => limited.some((rule) => reaches(rule, path)))
  )
    return withoutPiece(source, first)
  const text = source.slice(first.start, first.end)
  const bound = /^([ \t]*)"allowedVersions"/m
  if (!bound.test(text))
    throw Error('Review renovate.json manually: its java-jdk rule is written another way')
  const files = filesLine(filesFor(workflows))
  return (
    source.slice(0, first.start) +
    text.replace(bound, (line, indent: string) => `${indent}"matchFileNames": ${files},\n${line}`) +
    source.slice(first.end)
  )
}

export function migrate(root: string, check: boolean) {
  const path = join(root, 'renovate.json')
  if (!existsSync(path)) return
  const source = readFileSync(path, 'utf8')
  const text = narrowed(source, androidWorkflows(root))
  if (text === source) return
  if (check) throw Error('renovate.json: JDK 21 is asked of every workflow, not of Android alone')
  JSON.parse(text)
  writeFileSync(path, text)
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
