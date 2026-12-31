/**
 * Gemini and Claude, simulated on this machine for the local server (scripts/local.ts): free, offline,
 * the same answer every time. How they behave can be changed while the server runs:
 *
 *   curl -X POST http://127.0.0.1:<port>/mode/<mode>
 *
 * - normal: answers at once
 * - slow: answers after eight seconds, the time of a real search
 * - down: overloaded, 503
 * - garbled: an answer no JSON can be read from
 * - refused: the credit is spent
 *
 * Alone, for a server started another way (`bun run dev`, scripts/e2e.sh) with
 * NITRO_AI_SIMULATOR_URL=http://127.0.0.1:<port>:
 *
 *   bun scripts/local/ai.ts <port>
 */
import { answerTo, PROSE, type Schema, schemaIn } from './ai-answers'

export const AI_MODES = ['normal', 'slow', 'down', 'garbled', 'refused'] as const
export type AiMode = (typeof AI_MODES)[number]

export const isAiMode = (value: string | undefined): value is AiMode =>
  AI_MODES.some((mode) => mode === value)

type GeminiRequest = {
  contents: { parts: { text?: string }[] }[]
  generationConfig?: { responseSchema?: Schema; responseJsonSchema?: Schema }
}
type ClaudeRequest = {
  messages: { content: string | { text?: string }[] }[]
  output_config?: { format?: { schema?: Schema } }
  tools?: { name: string; input_schema?: Schema }[]
  tool_choice?: { type: string; name?: string }
}

const SLOW_MS = 8_000

export const startAi = (port: number, startMode: AiMode = 'normal') => {
  let mode = startMode

  const answered = (schema: Schema | undefined) => {
    if (mode === 'garbled') return 'Here it is {"title": '
    return schema ? JSON.stringify(answerTo(schema)) : PROSE
  }

  return Bun.serve({
    port,
    hostname: '127.0.0.1',
    idleTimeout: 30,
    async fetch(request) {
      const { pathname } = new URL(request.url)
      const asked = pathname.match(/^\/mode\/(\w+)$/)?.[1]
      if (asked) {
        if (!isAiMode(asked))
          return new Response(`modes: ${AI_MODES.join(', ')}\n`, { status: 400 })
        mode = asked
        return new Response(`${mode}\n`)
      }
      if (mode === 'down')
        return Response.json({ error: { message: 'The model is overloaded.' } }, { status: 503 })
      if (mode === 'slow') await Bun.sleep(SLOW_MS)

      if (/\/models\/[^/]+:generateContent$/.test(pathname)) {
        if (mode === 'refused')
          return Response.json(
            { error: { message: 'Your project has exceeded its monthly spending cap.' } },
            { status: 429 },
          )
        const { contents, generationConfig } = (await request.json()) as GeminiRequest
        const prompt = contents.flatMap(({ parts }) => parts.map(({ text }) => text ?? '')).join('')
        const text = answered(
          generationConfig?.responseSchema ??
            generationConfig?.responseJsonSchema ??
            schemaIn(prompt),
        )
        return Response.json({
          candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }],
          usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50, totalTokenCount: 150 },
        })
      }

      if (pathname === '/v1/messages') {
        if (mode === 'refused')
          return Response.json(
            {
              error: { type: 'invalid_request_error', message: 'Your credit balance is too low.' },
            },
            { status: 400 },
          )
        const { messages, output_config, tools, tool_choice } =
          (await request.json()) as ClaudeRequest
        const forced =
          tool_choice?.type === 'tool'
            ? tools?.find(({ name }) => name === tool_choice.name)
            : undefined
        const prompt = messages
          .flatMap(({ content }) =>
            typeof content === 'string' ? content : content.map(({ text }) => text ?? ''),
          )
          .join('\n')
        const content =
          forced && mode !== 'garbled'
            ? {
                type: 'tool_use',
                id: 'toolu_simulated',
                name: forced.name,
                input: answerTo(forced.input_schema ?? {}),
              }
            : { type: 'text', text: answered(output_config?.format?.schema ?? schemaIn(prompt)) }
        return Response.json({
          id: 'msg_simulated',
          type: 'message',
          role: 'assistant',
          model: 'simulated',
          content: [content],
          stop_reason: content.type === 'tool_use' ? 'tool_use' : 'end_turn',
          usage: { input_tokens: 100, output_tokens: 50 },
        })
      }
      return new Response('unknown address\n', { status: 404 })
    },
  })
}

if (import.meta.main) {
  const port = Number(process.argv[2])
  if (!port) throw new Error('usage: bun scripts/local/ai.ts <port>')
  startAi(port)
  console.log(`simulated models on http://127.0.0.1:${port}`)
}
