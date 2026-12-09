// Generates a witness project from this checkout and runs its own preflight.
//
//   bun scripts/witness.ts [--stacks backend,ios] [--lib <dir>] [--keep]
//
// The witness installs the lib as it would be published — `bun pm pack` of <dir> (this checkout
// by default), installed from the tarball — never from npm: a version being prepared is not on
// the registry yet, and a witness installed from npm would check the templates against the
// published CLI rather than this one. It lives in build/witness, is deleted once it passes
// (--keep leaves it), and the script exits with the preflight's status.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { $ } from 'bun'

const argument = (name: string) => {
  const index = process.argv.indexOf(name)
  return index === -1 ? undefined : process.argv[index + 1]
}

const here = resolve(import.meta.dir, '..')
const lib = resolve(argument('--lib') ?? here)
const stacks = argument('--stacks') ?? 'backend,ios'
const keep = process.argv.includes('--keep')
const build = join(here, 'build')
const witness = join(build, 'witness')

const { version } = JSON.parse(readFileSync(join(lib, 'package.json'), 'utf8')) as {
  version: string
}
const tarball = join(build, `moifort-stack-${version}.tgz`)

rmSync(witness, { recursive: true, force: true })
rmSync(tarball, { force: true })
await $`mkdir -p ${witness}`
await $`bun pm pack --destination ${build} --quiet`.cwd(lib)
if (!existsSync(tarball)) throw new Error(`bun pm pack wrote no ${tarball}`)

await $`git init -q`.cwd(witness)
await $`bun ${join(lib, 'bin/stack.ts')} init --stacks ${stacks}`.cwd(witness)

const manifestPath = join(witness, 'package.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
  devDependencies?: Record<string, string>
}
if (manifest.devDependencies?.['@moifort/stack'] !== version)
  throw new Error(`the witness does not pin @moifort/stack ${version}`)
manifest.devDependencies['@moifort/stack'] = `file:${tarball}`
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)

await $`bun install`.cwd(witness).quiet()
const preflight = await $`bun run preflight`.cwd(witness).nothrow()

rmSync(tarball, { force: true })
if (preflight.exitCode === 0 && !keep) rmSync(witness, { recursive: true, force: true })
console.log(
  preflight.exitCode === 0
    ? `witness ${version} (${stacks}) passes its preflight`
    : `witness ${version} (${stacks}) fails its preflight: kept in ${witness}`,
)
process.exit(preflight.exitCode)
