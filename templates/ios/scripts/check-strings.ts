#!/usr/bin/env bun
/**
 * Keeps the iOS string catalogues whole: every string the app shows has its
 * French and every other language the app serves.
 *
 * The strings are written in French in the Swift code, and the catalogues say
 * so (`sourceLanguage: fr`). English is the app's development language all the
 * same, so that a user whose iPhone speaks neither gets English, as the
 * server answers them. The price of that: a string missing from the French
 * table falls back to the English one. So each string carries an explicit
 * French entry, copied from its key, which this script writes; a string that
 * lacks a served language is named with it, and fails the run. A name or a format
 * that reads the same everywhere ("Cognac", "%lld / %lld") carries
 * `"shouldTranslate" : false`: it needs none, and each run names it.
 *
 * Reads what the compiler extracted from the last build (`.stringsdata`, under
 * the derived data given), so a string added to the code and absent from the
 * catalogue is caught too, by its name, and so is one the code no longer says.
 *
 *   bun scripts/check-strings.ts <derived-data>           # check, as CI does
 *   bun scripts/check-strings.ts <derived-data> --write   # sync the catalogues in place
 */
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { $, Glob } from 'bun'

const app = '{{APP_NAME}}'
const ios = join(import.meta.dir, '../ios')

/** Each catalogue, and the build products its strings come from. */
const CATALOGUES = [{ path: join(ios, `${app}/Localizable.xcstrings`), product: `${app}.build` }]

/** The languages the app serves beside French, the source: every string has each of them. */
const LANGUAGES = ['en']

/** The Swift files whose strings no reader sees (a debug screen), each with why. */
const LEFT_OUT: Record<string, string> = {
  // 'DebugMenu.swift': 'debug builds only',
}

type Unit = { stringUnit?: { state: string; value: string }; variations?: unknown }
type Entry = {
  extractionState?: string
  shouldTranslate?: boolean
  localizations?: Record<string, Unit>
}
type Catalogue = { sourceLanguage: string; strings: Record<string, Entry>; version: string }

const [derivedData, ...flags] = process.argv.slice(2)
if (!derivedData) throw new Error('Usage: bun scripts/check-strings.ts <derived-data> [--write]')
const write = flags.includes('--write')

/** Xcode's own layout: two spaces, ` : ` between a key and its value. */
const serialize = (catalogue: Catalogue) =>
  `${JSON.stringify(catalogue, Object.keys(flatten(catalogue)).sort(), 2).replaceAll('": ', '" : ')}\n`

/** Every key at any depth, for `JSON.stringify` to write them sorted. */
function flatten(value: unknown, keys: Record<string, true> = {}): Record<string, true> {
  if (value && typeof value === 'object')
    for (const [key, inner] of Object.entries(value)) {
      keys[key] = true
      flatten(inner, keys)
    }
  return keys
}

/** The keys the Android app names as they are: it reads the same catalogue. */
const kotlin = (
  await Promise.all(
    [
      ...new Glob('android/app/src/main/**/*.kt').scanSync({
        cwd: join(ios, '..'),
        absolute: true,
      }),
    ].map((file) => readFile(file, 'utf8')),
  )
).join('\n')
const inAndroid = (key: string) =>
  kotlin.includes(JSON.stringify(key)) ? ' (Android says it: keep it for Android first)' : ''

const work = await mkdtemp(join(tmpdir(), '{{APP_SLUG}}-strings-'))
const untranslated: string[] = []
const outOfDate: string[] = []
const exempt: string[] = []
let count = 0

for (const { path, product } of CATALOGUES) {
  const named = (key: string) => `${basename(product, '.build')}: ${JSON.stringify(key)}`
  // Under the configuration's folder: the project's own folder is named
  // {{APP_NAME}}.build too, and holds the extension's strings.
  const extracted = (
    await Array.fromAsync(
      new Glob(`**/*-iphone*/${product}/**/*.stringsdata`).scan({
        cwd: derivedData,
        absolute: true,
      }),
    )
  ).filter((path) => !LEFT_OUT[`${basename(path, '.stringsdata')}.swift`])
  if (extracted.length === 0)
    throw new Error(`No ${product} strings under ${derivedData}: build the app first`)

  // The sync runs on a copy: a check must not touch the working tree. The copy
  // keeps the catalogue's name, which is the table its strings are filed under.
  const synced = join(work, basename(product, '.build'), basename(path))
  await mkdir(dirname(synced), { recursive: true })
  await copyFile(path, synced)
  await $`xcrun xcstringstool sync ${synced} --stringsdata ${extracted}`.quiet()

  const before = await readFile(path, 'utf8')
  const held = (JSON.parse(before) as Catalogue).strings
  const changes: string[] = []
  const catalogue: Catalogue = JSON.parse(await readFile(synced, 'utf8'))
  for (const [key, entry] of Object.entries(catalogue.strings)) {
    if (entry.extractionState === 'stale') {
      delete catalogue.strings[key]
      changes.push(`${named(key)}: the code no longer says it${inAndroid(key)}`)
      continue
    }
    count += 1
    if (!held[key]) changes.push(`${named(key)}: not in the catalogue`)
    if (entry.shouldTranslate === false) {
      exempt.push(named(key))
      continue
    }
    entry.localizations ??= {}
    const localizations = entry.localizations
    if (held[key] && !localizations.fr) changes.push(`${named(key)}: without its French entry`)
    localizations.fr ??= { stringUnit: { state: 'translated', value: key } }
    const absent = LANGUAGES.filter((language) => !localizations[language])
    if (absent.length > 0) untranslated.push(`${named(key)}: ${absent.join(', ')}`)
  }

  // Compared in Xcode's order, so a key that only sits elsewhere (a template
  // placeholder rendered into a key that sorts differently) is not a difference.
  const after = serialize(catalogue)
  if (serialize(JSON.parse(before)) === after) continue
  if (changes.length === 0) changes.push(`${basename(product, '.build')}: written another way`)
  if (write) {
    await writeFile(path, after)
    console.log(`Catalogue synced:\n${changes.map((line) => `  ${line}`).join('\n')}`)
  } else outOfDate.push(...changes)
}
await rm(work, { recursive: true, force: true })

const report = (title: string, lines: string[], say = console.error) => {
  if (lines.length > 0) say(`${title}:\n${lines.map((line) => `  ${line}`).join('\n')}`)
}
report(`Marked shouldTranslate false, left as they are (${exempt.length})`, exempt, console.log)
report('Strings without a translation', untranslated)
report('Catalogue out of date, --write settles it', outOfDate)
if (untranslated.length + outOfDate.length > 0) process.exit(1)
console.log(`Every string has its French and its ${LANGUAGES.join(', ')} (${count}).`)
