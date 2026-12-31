/**
 * A space is one local server among several: its ports, and where it keeps its build and its logs.
 *
 *   bun scripts/local/space.ts [letter]   # "<server port> <auth port> <email>" of this checkout's own,
 *                                         # "starting" before its data is in, nothing when none runs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { type Account, dataFrom, NAME, PASSWORD } from './project'

export type Ports = ReturnType<typeof portsOf>

/** Away from 3000, 8080 and 9099, which the end-to-end suites hold. */
export const portsOf = (space: number) => ({
  server: 3100 + space,
  ai: 3200 + space,
  firestore: 8200 + space,
  auth: 9200 + space,
  websocket: 9300 + space,
})

export const accountsTable = ({
  host,
  ports,
  serverLog,
  accounts,
}: {
  host: string
  ports: Ports
  serverLog: string
  accounts: readonly Account[]
}) => `
==> LOCAL SERVER READY   http://${host}:${ports.server}/graphql

Accounts (password: ${PASSWORD})
${accounts.map(({ email, holds }) => `  ${email}   ${holds}`).join('\n')}
In a browser, the page above answers as ${accounts[0]?.email} without signing in.

Android   adb reverse tcp:3000 tcp:${ports.server} && adb reverse tcp:9099 tcp:${ports.auth}
iOS       -serverURL http://${host}:${ports.server} -uiTestAuthEmulator ${host}:${ports.auth} -uiTestAccount ${accounts[0]?.email}
AI        simulated; curl -X POST http://127.0.0.1:${ports.ai}/mode/slow   (normal, down, garbled, refused)
Log       ${serverLog}
`

export const SPACES = join(homedir(), '.cache', `${NAME}-local`)

const isAlive = (pid: number) => {
  // 0, what an empty file reads as, would ask about this very process.
  if (!(pid > 0)) return false
  try {
    return process.kill(pid, 0)
  } catch {
    return false
  }
}

/** The space a checkout is served by, if one runs: the caller's own, in a command it was given. A server
 *  killed outright leaves its folder behind: only one whose process still lives counts. */
export const spaceOf = (checkout: string): number | undefined =>
  process.env.LOCAL_SPACE
    ? Number(process.env.LOCAL_SPACE)
    : (existsSync(SPACES) ? readdirSync(SPACES) : []).map(Number).find((space) => {
        const [held, pid] = ['checkout', 'pid'].map((name) => join(SPACES, String(space), name))
        if (!held || !pid || !existsSync(held) || !existsSync(pid)) return false
        return readFileSync(held, 'utf8') === checkout && isAlive(Number(readFileSync(pid, 'utf8')))
      })

/** Written once the data is in: the server answers seconds before the accounts exist. */
export const readyFile = (space: number) => join(SPACES, String(space), 'ready')

/** The account of a letter, the first without one. */
export const accountOf = (letter: string | undefined): Account => {
  const { accounts } = dataFrom(existsSync)
  const found = letter ? accounts.find((account) => account.letter === letter) : accounts[0]
  if (!found)
    throw new Error(
      `no account ${letter} here: ${accounts.map((account) => account.letter).join(', ')}`,
    )
  return found
}

if (import.meta.main) {
  const { email } = accountOf(process.argv[2])
  const space = spaceOf(join(import.meta.dir, '..', '..'))
  if (space !== undefined) {
    const { server, auth } = portsOf(space)
    console.log(existsSync(readyFile(space)) ? `${server} ${auth} ${email}` : 'starting')
  }
}
