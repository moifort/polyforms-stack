import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { CONFIG_FILE, readConfig, type StackConfig } from './config'
import { writeConfig } from './init'

export const register = async (root: string, config: StackConfig, profile?: string) => {
  await writeConfig(root, {
    ...config,
    ops: { ...config.ops, enabled: true, profile: profile ?? config.ops?.profile ?? 'development' },
  } as StackConfig)
}

// Only change the compiled Bun stage. Preserve each application's Cloud Run limits.
export const dockerChecks = async (root: string, apply: boolean): Promise<string[]> => {
  const docker = Bun.file(join(root, 'Dockerfile'))
  if (!(await docker.exists())) return []
  const text = await docker.text()
  if (!text.includes('bun build') || !text.includes('--compile')) return []
  const infra = Bun.file(join(root, 'infra/function.tf'))
  const seconds = (await infra.exists())
    ? (await infra.text()).match(/^\s*timeout\s*=\s*"(\d+)s"/m)?.[1]
    : undefined
  const issues: string[] = []
  const compile = /^RUN bun build (?:[^\n]*\\\n)*[^\n]*/m
  const stage = text.match(compile)?.[0] ?? ''
  const names = stage.includes('--minify') && !stage.includes('--keep-names')
  if (names) issues.push('Dockerfile: missing --keep-names')
  const limit = seconds ? String(Math.min(255, Number(seconds))) : undefined
  const timeout = limit && text.match(/NITRO_BUN_IDLE_TIMEOUT=(\d+)\b/)?.[1] !== limit
  if (timeout) issues.push('Dockerfile: idle timeout differs from service')
  if (apply && issues.length) {
    const fixed = names
      ? text.replace(compile, (line) => line.replace('--minify', '--minify --keep-names'))
      : text
    const updated =
      timeout && limit
        ? fixed.includes('NITRO_BUN_IDLE_TIMEOUT=')
          ? fixed.replace(/NITRO_BUN_IDLE_TIMEOUT=\d+\b/, 'NITRO_BUN_IDLE_TIMEOUT=' + limit)
          : fixed.replace(/^CMD /m, 'ENV NITRO_BUN_IDLE_TIMEOUT=' + limit + '\nCMD ')
        : fixed
    if (updated !== text) await Bun.write(docker, updated)
    return dockerChecks(root, false)
  }
  return issues
}

/** What the rules ask an iOS project to run and its package.json does not hold. */
export const iosChecks = async (root: string): Promise<string[]> => {
  if (!(await Bun.file(join(root, CONFIG_FILE)).exists())) return []
  if (!(await readConfig(root)).stacks.includes('ios')) return []
  const manifest = Bun.file(join(root, 'package.json'))
  const { scripts = {} } = (await manifest.exists()) ? await manifest.json() : {}
  return scripts['ios:strings']
    ? []
    : [
        'package.json: no ios:strings command (stack/rules/08-copy.md, migration ios-strings-command)',
      ]
}

// Restrict the change to reviewed update types. Preserve project-specific compatibility bounds.
export const reviewDependencies = async (root: string) => {
  const file = Bun.file(join(root, 'renovate.json'))
  if (!(await file.exists())) return
  const config = await file.json()
  for (const rule of config.packageRules ?? []) {
    if (rule.automerge === true && rule.matchUpdateTypes) {
      rule.automerge = false
      rule.description =
        'Dependency updates require review against upstream documentation and local use'
    }
  }
  if (
    !config.packageRules?.some((rule: { matchPackageNames?: string[] }) =>
      rule.matchPackageNames?.includes('@moifort/stack'),
    )
  ) {
    config.packageRules ??= []
    config.packageRules.push({
      matchPackageNames: ['@moifort/stack'],
      groupName: null,
      labels: ['dependencies', 'stack'],
      automerge: false,
    })
  }
  await Bun.write(file, JSON.stringify(config, null, 2) + '\n')
  execFileSync(process.execPath, ['fmt', 'renovate.json'], { cwd: root, stdio: 'pipe' })
}
