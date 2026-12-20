import { recordBootStep } from '~/system/boot-marks'
import { config } from '~/system/config/index'
import { registerErrorReporter, reportToSentry } from '~/system/logger'

const SERVER_INTEGRATIONS = new Set([
  'BunServer',
  'BunHttpServer',
  'Nitro',
  'Express',
  'Fastify',
  'Hapi',
  'Hono',
  'Koa',
  'McpServer',
  'ORPC',
])

type SentryModule = typeof import('@sentry/bun')

let sentryPromise: Promise<SentryModule | undefined> | undefined

/** Loads and initializes `@sentry/bun` once, on the first production request, so
 *  importing the SDK and its integrations stays off the container boot path. */
export const ensureSentry = (): Promise<SentryModule | undefined> => {
  if (import.meta.dev) return Promise.resolve(undefined)
  if (!sentryPromise) {
    const { sentryDsn, sentryRelease } = config()
    if (!sentryDsn) {
      sentryPromise = Promise.resolve(undefined)
      return sentryPromise
    }
    const started = performance.now()
    sentryPromise = import('@sentry/bun').then((Sentry) => {
      Sentry.init({
        dsn: sentryDsn,
        environment: 'production',
        release: sentryRelease,
        // Only performance traces are sampled — errors are always sent in full, and
        // each one carries its trace id, so an app error and the resolver that threw
        // still line up in the same trace at a tenth of the transaction volume.
        tracesSampleRate: 0.1,
        // The SDK otherwise instruments third-party packages as they load (Express,
        // GraphQL, Firebase and forty others) so they emit diagnostics channels. That
        // was 0.4 s of every cold start, and a week of production traces held no span
        // it produced: the http.server span comes from 00-sentry, the outgoing
        // http.client spans from the Fetch integration, which wraps Bun's global fetch.
        enableRuntimeChannelInjection: false,
        // The performance integrations listen on those channels, so they are left out
        // with them. The server integrations (Bun.serve, Nitro and the frameworks we
        // do not run) would open a second http.server span around the one below,
        // which continues the app's trace and is named after the route.
        defaultIntegrations: false,
        integrations: Sentry.getDefaultIntegrationsWithoutPerformance().filter(
          ({ name }) => !SERVER_INTEGRATIONS.has(name),
        ),
      })
      registerErrorReporter(
        (level, tag, message, context) => reportToSentry(Sentry, level, tag, message, context),
        async () => {
          await Sentry.flush(2000)
        },
      )
      recordBootStep('sentryMs', performance.now() - started)
      return Sentry
    })
  }
  return sentryPromise
}
