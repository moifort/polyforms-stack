import { z } from 'zod'

export const STACKS = ['backend', 'ios', 'android', 'ai', 'paid', 'admin', 'e2e', 'site'] as const
export type Stack = (typeof STACKS)[number]

export const StackConfig = z
  .object({
    stacks: z.array(z.enum(STACKS)).default([]),
    placeholders: z.record(z.string(), z.string()).default({}),
    ops: z
      .object({
        enabled: z.boolean(),
        profile: z.enum(['development', 'production', 'maintenance']),
        overrides: z
          .record(
            z.string(),
            z.object({
              enabled: z.boolean().optional(),
              time: z
                .string()
                .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
                .optional(),
            }),
          )
          .optional(),
      })
      .optional(),
    exclude: z.array(z.string()).default([]),
  })
  .passthrough()
export type StackConfig = z.infer<typeof StackConfig>

export const CONFIG_FILE = 'stack.config.json'

export const readConfig = async (projectDir: string): Promise<StackConfig> => {
  const file = Bun.file(`${projectDir}/${CONFIG_FILE}`)
  if (!(await file.exists()))
    throw new Error(`${CONFIG_FILE} not found in ${projectDir}: run init first`)
  return StackConfig.parse(await file.json())
}
