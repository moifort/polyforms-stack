import { migrate } from '../1.8.0/renovate-lookup-log'

// The same move of the same pin, to the commit this version ships.
export { migrate }
if (import.meta.main) migrate(process.cwd(), process.argv.includes('--check'))
