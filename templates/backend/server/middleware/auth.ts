import { createError, defineEventHandler, getHeader } from 'h3'
import { UserId } from '~/domain/shared/primitives'
import { type ReaderRefusal, readerRefusalOf } from '~/system/auth/firebase-id-token'
import { admitAdminCaller } from '~/system/auth/google-id-token'
import { config } from '~/system/config'
import * as firebase from '~/system/firebase'
import { createLogger } from '~/system/logger'
import { warmApollo } from '~/utils/apollo'

const logger = createLogger('auth')

/** One line per refusal, with its reason alone: never the token, the account nor the
 *  library's message, which may quote a claim. */
const refuseReader = (reason: ReaderRefusal, statusMessage: string) => {
  logger.info('reader refused', { reason })
  return createError({ statusCode: 401, statusMessage })
}

export default defineEventHandler(async (event) => {
  const path = event.path ?? ''

  // Admin endpoints: a Google ID token minted for one of the allowed service
  // accounts (Cloud Scheduler, Cloud Tasks, the Deploy workflow), never a
  // Firebase user, and no shared secret.
  if (path.startsWith('/admin/')) {
    const authorization = getHeader(event, 'authorization')
    const { adminCallers, selfUrl } = config()
    const verdict = await admitAdminCaller({
      authorization,
      audience: selfUrl,
      callers: adminCallers,
    })
    if (typeof verdict === 'string') {
      // Google's certificates unreachable is ours to see; a wrong token is the
      // internet knocking, logged without reaching Sentry.
      if (verdict === 'certificates-unavailable')
        logger.warn('admin caller not verifiable', { path, verdict })
      else logger.info('admin caller refused', { path, verdict })
      throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    }
    // firebase-admin loads on the first request that needs it, never at boot:
    // every path that reaches a route which reads Firestore awaits it here.
    // (`?.`: the tests mock ~/system/firebase with `db` alone.)
    await firebase.ensureFirebase?.()
    return
  }

  // Public app configuration: read by the update gate, possibly signed out.
  if (path === '/app-config' || path.startsWith('/app-config?')) return

  // Everything else (incl. /graphql): require a valid Firebase ID token.
  const auth = getHeader(event, 'authorization')

  // Dev-only: let a browser reach Apollo Sandbox without a Firebase token.
  // import.meta.dev is compile-time, so this block is tree-shaken out of prod builds.
  if (import.meta.dev && !auth) {
    const devUserId = config().devUserId
    if (!devUserId)
      throw createError({
        statusCode: 401,
        statusMessage: 'Dev auth bypass needs NITRO_DEV_USER_ID in .env (a Firebase UID)',
      })
    await firebase.ensureFirebase?.()
    event.context.userId = UserId(devUserId)
    return
  }

  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : null
  if (!token) throw refuseReader('missing-token', 'Missing bearer token')

  // Overlap the GraphQL schema and Apollo's startup with Firebase Auth's certificate fetch.
  if (path === '/graphql' || path.startsWith('/graphql?')) warmApollo()

  const [, { getAuth }] = await Promise.all([
    firebase.ensureFirebase?.(),
    import('firebase-admin/auth'),
  ])

  try {
    const decoded = await getAuth().verifyIdToken(token)
    event.context.userId = UserId(decoded.uid)
  } catch (error) {
    throw refuseReader(readerRefusalOf(error), 'Invalid token')
  }
})

declare module 'h3' {
  interface H3EventContext {
    userId?: ReturnType<typeof UserId>
  }
}
