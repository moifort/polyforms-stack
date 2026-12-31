// The local server (`bun run local`) has no key of any model: the calls go to a simulator on this
// machine (scripts/local/ai.ts), through the same requests, retries and parsing as the real ones.
// `import.meta.dev` is compile-time: no environment variable can turn it on in production.
const simulator = () =>
  import.meta.dev ? process.env.NITRO_AI_SIMULATOR_URL?.replace(/\/$/, '') || undefined : undefined

/** Whether the models are simulated: nothing is billed, so no account is refused. */
export const isAiSimulated = (): boolean => simulator() !== undefined

/** The address a model is called at: its own (`https://api.anthropic.com`), or the simulator's. */
export const aiOriginOf = (origin: string): string => simulator() ?? origin
