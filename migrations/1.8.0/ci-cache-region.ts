import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = 'infra/ci-cache.tf'
const BUCKET = /^resource "google_storage_bucket" "ci_cache" \{\n[\s\S]*?^\}/m
const LOCATION = /^(\s*location\s*=\s*)(.*)$/m

export function migrate(root: string, check: boolean) {
  const file = join(root, path)
  if (!existsSync(file)) return
  const source = readFileSync(file, 'utf8')
  const bucket = source.match(BUCKET)?.[0]
  const location = bucket?.match(LOCATION)?.[2]?.trim()
  if (!bucket || !location) throw Error('Review the CI cache bucket manually')
  if (location === 'var.region') return
  if (check) throw Error('Expected the CI cache bucket in one region (var.region)')
  if (location !== 'local.bucket_location')
    throw Error(`Review manually: the CI cache bucket is placed by ${location}`)
  writeFileSync(file, source.replace(bucket, bucket.replace(LOCATION, '$1var.region')))
}
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
