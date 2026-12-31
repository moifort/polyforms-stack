#!/usr/bin/env bun
/**
 * One GraphQL request to the local server of this checkout (scripts/local.ts), as one of its accounts:
 *
 *   bun run local:ask b '{ me { userId } }'
 *   bun run local:ask b 'query($id: ID!) { … }' '{"id":"…"}'
 */
import { join } from 'node:path'
import { PASSWORD } from './project'
import { accountOf, portsOf, spaceOf } from './space'

const [letter, query, variables = '{}'] = process.argv.slice(2)
if (!letter || !query)
  throw new Error("usage: bun run local:ask <account> '<query>' ['<variables>']")
const space = spaceOf(join(import.meta.dir, '..', '..'))
if (space === undefined) throw new Error('no local server runs from this checkout: bun run local')
const ports = portsOf(space)

const post = async (url: string, body: unknown, headers: Record<string, string> = {}) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  })
  const text = await response.text()
  // A refused query is answered 400 with its errors, which are shown below.
  if (!response.ok && !text.includes('"errors"'))
    throw new Error(`${url}: ${response.status} ${text}`)
  return JSON.parse(text)
}

const signedIn = (await post(
  `http://127.0.0.1:${ports.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=local`,
  { email: accountOf(letter).email, password: PASSWORD, returnSecureToken: true },
)) as { idToken?: string }
if (!signedIn.idToken) throw new Error(`${accountOf(letter).email} cannot sign in`)

const answer = (await post(
  `http://127.0.0.1:${ports.server}/graphql`,
  { query, variables: JSON.parse(variables) },
  { authorization: `Bearer ${signedIn.idToken}` },
)) as { errors?: unknown }
console.log(JSON.stringify(answer, null, 2))
process.exit(answer.errors ? 1 : 0)
