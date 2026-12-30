import type { Firestore } from 'firebase-admin/firestore'
import { recordBootStep } from '~/system/boot-marks'
import { meterFirestoreReads } from '~/system/read-meter'

// Over REST rather than gRPC: a cold instance's first read no longer loads the
// gRPC stack and its protos. Measured through the built bundle on a Mac, Node 22,
// 15 runs each against production: the first read 163 -> 121 ms (87 -> 56 ms of
// CPU), the reads after it unchanged, a burst of 30 at once no slower. Queries,
// `getAll`, `count()` and transactions are unary or server-streaming calls, all
// served over REST; only listeners need gRPC, and the server uses none.
// `settings` may be called once, before the first use: hence inside the guard.
//
// Loaded on the first request that needs Firestore (the auth middleware awaits
// `ensureFirebase()`), never at module evaluation: the container binds its port
// before importing firebase-admin. `db()` is synchronous for the repositories.
let firestoreInstance: Firestore | undefined
let readyPromise: Promise<Firestore> | undefined

export const ensureFirebase = (): Promise<Firestore> => {
  if (firestoreInstance) return Promise.resolve(firestoreInstance)
  if (!readyPromise) {
    const started = performance.now()
    readyPromise = Promise.all([
      import('firebase-admin/app'),
      import('firebase-admin/firestore'),
    ]).then(([appMod, firestoreMod]) => {
      if (appMod.getApps().length === 0) {
        appMod.initializeApp()
        // Over REST the client asks for real credentials, which the emulator's stack has none of.
        if (!process.env.FIRESTORE_EMULATOR_HOST)
          firestoreMod.getFirestore().settings({ preferRest: true })
      }
      const instance = firestoreMod.getFirestore()
      // The client exports `AggregateQuery` as a type only; its class is taken from
      // an instance, which `count()` builds without any network call.
      const AggregateQuery = Object.getPrototypeOf(instance.collection('_').count()).constructor
      meterFirestoreReads({
        Firestore: firestoreMod.Firestore,
        Query: firestoreMod.Query,
        AggregateQuery,
        Transaction: firestoreMod.Transaction,
        DocumentReference: firestoreMod.DocumentReference,
      })
      firestoreInstance = instance
      recordBootStep('firebaseMs', performance.now() - started)
      return instance
    })
  }
  return readyPromise
}

export const db = (): Firestore => {
  if (!firestoreInstance) {
    throw new Error('Firestore not initialized — ensureFirebase() must run before db()')
  }
  return firestoreInstance
}
