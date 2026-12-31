#!/usr/bin/env bun
import { parseArgs } from 'node:util'
import { readConfig, type Stack, STACKS } from '../src/config'
import { defaultPlaceholders, requiredPlaceholders, writeConfig } from '../src/init'
import { migrationsBetween, readMigrations } from '../src/migrations'
import { dockerChecks, iosChecks, register, reviewDependencies } from '../src/ops'
import { packageDir, packageVersion } from '../src/package'
import { addPending, readPending, resolvePending, settlePending } from '../src/pending'
import { applyPlan, applyTemplates, checkPlan, planSync } from '../src/sync'

const usage = `stack <command>

  init --stacks backend,ios --set APP_NAME=Name --set MAIN_BRANCH=main   write stack.config.json, then sync
  ops register [profile]                                                 opt this repository into discovery
  doctor [--fix]                                                         check compiled Bun images, service limits and the iOS strings command
  sync                                                                   render rules, routines, skills, hooks into the project
  check                                                                  non-zero when the project differs from sync
  migrations <from> <to> [--json]                                        the migrations between two versions, for the project's stacks, after those still pending
  pending [add <id> --why <reason> | done <id>]                          the migrations an upgrade merged without; done runs the check first
  placeholders --stacks backend,ios                                      the placeholders those stacks need
`

const main = async (argv: string[]): Promise<number> => {
  const [command, ...rest] = argv
  const projectDir = process.cwd()
  const pkg = packageDir()
  const version = await packageVersion()

  switch (command) {
    case 'ops': {
      if (rest[0] !== 'register') throw Error('Expected ops register [profile]')
      await register(projectDir, await readConfig(projectDir), rest[1])
      await reviewDependencies(projectDir)
      return 0
    }
    case 'doctor': {
      const issues = [
        ...(await dockerChecks(projectDir, rest.includes('--fix'))),
        ...(await iosChecks(projectDir)),
      ]
      for (const issue of issues) console.error(issue)
      return issues.length ? 1 : 0
    }
    case 'init': {
      const { values } = parseArgs({
        args: rest,
        options: { stacks: { type: 'string' }, set: { type: 'string', multiple: true } },
      })
      const stacks = (values.stacks ?? '').split(',').filter(Boolean) as Stack[]
      for (const s of stacks)
        if (!STACKS.includes(s)) throw new Error(`unknown stack ${s}; known: ${STACKS.join(', ')}`)
      const placeholders: Record<string, string> = defaultPlaceholders(projectDir)
      for (const pair of values.set ?? []) {
        const i = pair.indexOf('=')
        if (i <= 0) throw new Error(`--set expects NAME=value, got ${pair}`)
        placeholders[pair.slice(0, i)] = pair.slice(i + 1)
      }
      const required = await requiredPlaceholders(pkg, stacks)
      const missing = required.filter((n) => placeholders[n] === undefined)
      if (missing.length > 0) {
        console.error(
          `missing placeholders: ${missing.join(', ')}\n(pass each with --set NAME=value)`,
        )
        return 1
      }
      const used = Object.fromEntries(required.map((n) => [n, placeholders[n] as string]))
      await writeConfig(projectDir, {
        stacks,
        placeholders: used,
        exclude: [],
        ops: { enabled: true, profile: 'development' },
      })
      const config = await readConfig(projectDir)
      const today = new Date().toISOString().slice(0, 10)
      const { written, kept } = await applyTemplates(pkg, projectDir, config, {
        ...config.placeholders,
        STACK_VERSION: version,
        TODAY: today,
      })
      await reviewDependencies(projectDir)
      const plan = await planSync(pkg, config, version)
      await applyPlan(projectDir, plan)
      console.log(
        `initialised with stacks ${stacks.join(', ') || '(none)'}: ${written.length} files written, ${kept.length} kept, synced to ${version}`,
      )
      return 0
    }
    case 'sync': {
      const plan = await planSync(pkg, await readConfig(projectDir), version)
      await applyPlan(projectDir, plan)
      console.log(`synced ${plan.files.size} files to ${version}`)
      return 0
    }
    case 'check': {
      const config = await readConfig(projectDir)
      const plan = await planSync(pkg, config, version)
      const problems = await checkPlan(projectDir, plan)
      const listed = await readPending(projectDir)
      const pending = resolvePending(listed, await readMigrations(pkg), config.stacks)
      problems.push(...pending.problems)
      for (const p of problems) console.error(p)
      for (const { id, why } of pending.left) console.log(`migration still to apply: ${id}: ${why}`)
      if (problems.length === 0) console.log(`in sync with ${version}`)
      return problems.length === 0 ? 0 : 1
    }
    case 'migrations': {
      const { positionals, values } = parseArgs({
        args: rest,
        options: { json: { type: 'boolean' } },
        allowPositionals: true,
      })
      const [from, to] = positionals
      if (!from || !to) throw new Error('usage: migrations <from> <to>')
      const config = await readConfig(projectDir)
      const all = await readMigrations(pkg)
      const { left } = resolvePending(await readPending(projectDir), all, config.stacks)
      const between = migrationsBetween(all, from, to, config.stacks)
      // An upgrade reads this list: what the one before left would be forgotten outside it.
      const list = [
        ...left.map((m) => ({ ...m, pending: true })),
        ...between.filter(({ id }) => !left.some((m) => m.id === id)),
      ]
      if (values.json)
        console.log(
          JSON.stringify(
            list.map(({ body, ...m }) => m),
            null,
            2,
          ),
        )
      else
        for (const m of list)
          console.log(
            `${m.version}  ${m.risk.padEnd(6)}  ${m.id}${'pending' in m ? '  (pending)' : ''}`,
          )
      return 0
    }
    case 'pending': {
      const { positionals, values } = parseArgs({
        args: rest,
        options: { why: { type: 'string' } },
        allowPositionals: true,
      })
      const [action, id] = positionals
      const { stacks } = await readConfig(projectDir)
      const project = { root: projectDir, stacks, all: await readMigrations(pkg) }
      if (action === 'add' && id && values.why) await addPending(project, id, values.why)
      else if (action === 'done' && id) console.log(await settlePending(project, id))
      else if (action) throw Error('usage: pending [add <id> --why <reason> | done <id>]')
      const { left, problems } = resolvePending(await readPending(projectDir), project.all, stacks)
      for (const problem of problems) console.error(problem)
      for (const { version, id, why } of left) console.log(`${version}  ${id}: ${why}`)
      if (left.length === 0) console.log('no migration is pending')
      return problems.length === 0 ? 0 : 1
    }
    case 'placeholders': {
      const { values } = parseArgs({ args: rest, options: { stacks: { type: 'string' } } })
      const stacks = (values.stacks ?? '').split(',').filter(Boolean) as Stack[]
      for (const name of await requiredPlaceholders(pkg, stacks)) console.log(name)
      return 0
    }
    default:
      console.log(usage)
      return command === undefined || command === 'help' ? 0 : 1
  }
}

process.exit(await main(process.argv.slice(2)))
