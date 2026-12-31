/**
 * What the simulated models answer (scripts/local/ai.ts): the shape the server asked for, filled with
 * plain values. It tells nothing of the quality of a real answer; it runs everything the server and the
 * apps do with one. A project whose screens need more than the shape names its fields in `KNOWN`.
 */

export type Schema = {
  type?: string | readonly string[]
  enum?: readonly unknown[]
  anyOf?: readonly Schema[]
  properties?: Record<string, Schema>
  items?: Schema
}

export const PROSE = 'Written by the simulated model of the local server.'

/** The value of a field by its name, for the `index`th item of a list: what the shape alone would make
 *  absurd (a year, a kind the next step refuses). `null` where nobody can invent safely (a barcode). */
const KNOWN: Record<string, (index: number) => unknown> = {}

const typesOf = ({ type }: Schema) =>
  (typeof type === 'string' ? [type] : (type ?? [])).map((name) => name.toLowerCase())

export const answerTo = (
  schema: Schema,
  known: Record<string, (index: number) => unknown> = KNOWN,
  name = '',
  index = 0,
): unknown => {
  const own = Object.hasOwn(known, name) ? known[name] : undefined
  if (own) return own(index)
  // How Zod writes a value that may be null, or one of several shapes: the first that holds something.
  const one = schema.anyOf?.find((shape) => !typesOf(shape).includes('null'))
  if (one) return answerTo(one, known, name, index)
  const types = typesOf(schema)
  if (schema.enum) return schema.enum[index % schema.enum.length]
  if (types.includes('object') || schema.properties)
    return Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(([key, property]) => [
        key,
        answerTo(property, known, key, index),
      ]),
    )
  if (types.includes('array'))
    return [0, 1, 2].map((item) => answerTo(schema.items ?? {}, known, '', item))
  if (types.includes('boolean')) return true
  if (types.includes('integer') || types.includes('number')) return index + 1
  return index === 0 ? PROSE : `${PROSE} (${index + 1})`
}

/** A call the API takes no schema for (a search of the web) often has it at the end of its prompt. */
export const schemaIn = (prompt: string): Schema | undefined => {
  const start = prompt.lastIndexOf('\n{"type":"object"')
  if (start < 0) return undefined
  try {
    return JSON.parse(prompt.slice(start)) as Schema
  } catch {
    return undefined
  }
}
