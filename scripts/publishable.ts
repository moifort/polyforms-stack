/**
 * Says whether a commit of main may be published: every workflow its push starts is green there.
 *
 *   bun scripts/publishable.ts [sha]      # origin/main by default
 *
 * One exception, for a check no runner ever took: cancelled on main without a single step, it
 * counts as green when the same workflow succeeded on a pull request whose git tree is the same.
 * A step that ran, another tree or a missing run still holds the version. Reads only.
 */
import { execFileSync } from 'node:child_process'

const folder = '.github/workflows'

export type Run = {
  id: number
  status: string
  conclusion: string | null
  jobs: { conclusion: string | null; steps: number }[]
}
export type Check = {
  workflow: string
  /** Its last run on the commit, if it has one. */
  onMain?: Run
  /** The green run of a pull request on the same git tree, if there is one. */
  sameTree?: { id: number; sha: string }
}

const neverStarted = ({ status, conclusion, jobs }: Run) =>
  status === 'completed' &&
  // GitHub calls the run failed and its job cancelled when no runner took it.
  (conclusion === 'cancelled' || conclusion === 'failure') &&
  jobs.length > 0 &&
  jobs.every((job) => job.conclusion === 'cancelled' && job.steps === 0)

export const verdictOn = ({ workflow, onMain, sameTree }: Check): { ok: boolean; says: string } => {
  if (!onMain) return { ok: false, says: `${workflow}: no run on this commit` }
  const { id, status, conclusion } = onMain
  if (status !== 'completed') return { ok: false, says: `${workflow}: run ${id} is ${status}` }
  if (conclusion === 'success') return { ok: true, says: `${workflow}: run ${id} is green` }
  if (!neverStarted(onMain))
    return { ok: false, says: `${workflow}: run ${id} ended in ${conclusion}` }
  return sameTree
    ? {
        ok: true,
        says: `${workflow}: run ${id} never got a runner, run ${sameTree.id} is green on the same tree (${sameTree.sha})`,
      }
    : {
        ok: false,
        says: `${workflow}: run ${id} never got a runner, and no green run has this tree`,
      }
}

type Workflow = { name?: string; on?: { push?: { branches?: string[]; paths?: string[] } | null } }
/** Whether a push of these files to main starts the workflow. */
export const startsOnMain = (source: string, changed: readonly string[]): boolean => {
  const push = (Bun.YAML.parse(source) as Workflow).on?.push
  if (!push?.branches?.includes('main')) return false
  const { paths } = push
  if (!paths) return true
  const globs = paths.map((path) => new Bun.Glob(path))
  return changed.some((file) => globs.some((glob) => glob.match(file)))
}

/** The workflows a commit answers for: those its own files start, where a missing run shows, and those
 *  its push did start. A push of several commits starts the workflows of all of them on the last one. */
export const expectedOnMain = (
  sources: Readonly<Record<string, string>>,
  changed: readonly string[],
  started: readonly { path: string }[],
): string[] => {
  const ran = new Set(started.map(({ path }) => path.split('@', 1)[0]))
  return Object.keys(sources).filter(
    (file) => ran.has(`${folder}/${file}`) || startsOnMain(sources[file] as string, changed),
  )
}

if (import.meta.main) {
  const run = (command: string, ...args: string[]) =>
    execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()
  const api = <T>(path: string) => JSON.parse(run('gh', 'api', path)) as T
  const repo = run('gh', 'repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner')
  const sha = run('git', 'rev-parse', process.argv[2] ?? 'origin/main')
  const tree = run('git', 'rev-parse', `${sha}^{tree}`)
  const changed = run('git', 'diff', '--name-only', '--no-renames', `${sha}^`, sha).split('\n')

  type ApiRun = Omit<Run, 'jobs'> & { head_sha: string; run_started_at: string }
  type ApiRuns = { workflow_runs: ApiRun[] }
  type ApiJobs = { jobs: { conclusion: string | null; steps?: unknown[] }[] }
  const sources = Object.fromEntries(
    // The list comes from the commit too: the checkout may be behind it.
    run('git', 'ls-tree', '--name-only', `${sha}:${folder}`)
      .split('\n')
      .map((file) => [file, run('git', 'show', `${sha}:${folder}/${file}`)]),
  )
  const started = api<{ workflow_runs: { path: string }[] }>(
    `repos/${repo}/actions/runs?head_sha=${sha}&branch=main&event=push&per_page=100`,
  ).workflow_runs
  const checks = expectedOnMain(sources, changed, started).map((workflow): Check => {
    const runs = `repos/${repo}/actions/workflows/${workflow}/runs`
    const [last] = api<ApiRuns>(
      `${runs}?head_sha=${sha}&branch=main&per_page=50`,
    ).workflow_runs.toSorted((a, b) => b.run_started_at.localeCompare(a.run_started_at))
    if (!last) return { workflow }
    const { jobs } = api<ApiJobs>(`repos/${repo}/actions/runs/${last.id}/jobs?per_page=100`)
    const onMain: Run = {
      id: last.id,
      status: last.status,
      conclusion: last.conclusion,
      jobs: jobs.map(({ conclusion, steps = [] }) => ({ conclusion, steps: steps.length })),
    }
    if (!neverStarted(onMain)) return { workflow, onMain }
    const same = api<ApiRuns>(
      `${runs}?event=pull_request&status=success&per_page=50`,
    ).workflow_runs.find(
      ({ head_sha }) =>
        api<{ tree: { sha: string } }>(`repos/${repo}/git/commits/${head_sha}`).tree.sha === tree,
    )
    return { workflow, onMain, sameTree: same && { id: same.id, sha: same.head_sha } }
  })
  const verdicts = checks.map(verdictOn)
  for (const { ok, says } of verdicts) console.log(`${ok ? 'ok' : 'NO'}  ${says}`)
  const publishable = verdicts.length > 0 && verdicts.every(({ ok }) => ok)
  console.log(publishable ? `${sha} may be published` : `${sha} is held`)
  process.exit(publishable ? 0 : 1)
}
