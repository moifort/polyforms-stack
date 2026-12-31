/**
 * What is this project's own in its local server (scripts/local.ts): its accounts, the scripts that
 * write its data, its settings. Edited here; the rest of scripts/local is the stack's.
 */

export const NAME = '{{APP_SLUG}}'
/** A `demo-` project: the emulators refuse to take it for a real one. */
export const PROJECT_ID = `demo-${NAME}`
export const PASSWORD = 'e2e-password'

export type Account = { letter: string; uid: string; email: string; holds: string }

/** The first is who a browser is without signing in, and who the app opens as. Add the ones the
 *  screens differ for: a full one, one without a subscription. */
const ACCOUNTS: readonly Account[] = [
  {
    letter: 'b',
    uid: 'e2e-b',
    email: 'e2e-b@{{APP_SLUG}}.test',
    holds: 'what the seed writes',
  },
  {
    letter: 'a',
    uid: 'e2e-a',
    email: 'e2e-a@{{APP_SLUG}}.test',
    holds: 'nothing yet: signs up on its first visit',
  },
]
/** Scripts run in this order on empty emulators, at the first start of the day: a date the seed
 *  counts from today stays right. */
const DATA = ['scripts/e2e-seed.ts']

/** What a real person's data looks like: an anonymised copy, kept outside the repository and never
 *  committed (`file`, an absolute path). `load` receives it and writes it for `account`, which then comes
 *  first. A machine without the file does without the account. */
type RealCopy = { file: string; load: string; account: Account }
const REAL_COPY: RealCopy | undefined = undefined

/** Settings of the server beyond those of scripts/local.ts. The shell's and the `.env`'s are never read:
 *  a made-up key is given here to each paid service, and the simulator's address in place of its own. */
export const settingsWith = (simulator: string): Record<string, string> => ({
  NITRO_AI_SIMULATOR_URL: simulator,
})

export type Data = {
  accounts: readonly Account[]
  steps: readonly (readonly string[])[]
  /** Read by the steps: a change of one makes the day's data again. */
  files: readonly string[]
}

export const dataFrom = (
  exists: (path: string) => boolean,
  copy: RealCopy | undefined = REAL_COPY,
): Data => {
  const own = { accounts: ACCOUNTS, steps: DATA.map((script) => [script]), files: DATA }
  if (!copy || !exists(copy.file)) return own
  return {
    accounts: [copy.account, ...ACCOUNTS],
    steps: [...own.steps, [copy.load, copy.file]],
    files: [...DATA, copy.load, copy.file],
  }
}
