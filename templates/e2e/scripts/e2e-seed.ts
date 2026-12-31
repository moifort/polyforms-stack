#!/usr/bin/env bun
/**
 * What the journeys expect to find in the local emulators and cannot make themselves
 * (scripts/e2e.sh). Refuses to run without both emulator hosts: it never writes to production.
 *
 * - What a journey looks for by name is written here under that very name, and the flow says so in
 *   its header (`# seed: <text>`), which scripts/e2e-seed.unit.test.ts checks on both sides.
 * - A document `satisfies Seeded<its stored type>`: a missing field or an unknown value does not
 *   compile. scripts/e2e-check.ts then asks the server every query of the apps.
 * - A date that must stay recent, or to come, is counted from today.
 * - A page the server fills by a paid call has its kept answer written here.
 * - A screen may read another collection than the one its name suggests: follow its query before
 *   writing a document.
 */
import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import type { UserProfile } from '~/domain/user/types'

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST)
  throw new Error('refusing to seed: this is not the local stack (see scripts/e2e.sh)')

/** A stored document as it is written here, its branded values plain. */
type Seeded<T> = T extends { __witness__: infer Base }
  ? Base
  : T extends Date
    ? T
    : T extends readonly (infer Item)[]
      ? readonly Seeded<Item>[]
      : T extends object
        ? { [Key in keyof T]: Seeded<T[Key]> }
        : T

if (getApps().length === 0) initializeApp({ projectId: process.env.GCLOUD_PROJECT })

const db = getFirestore()

// The one who signs up has an account, its name on it, and no profile: what a Google account is to the
// app before its first launch.
await getAuth().createUser({
  uid: 'e2e-a',
  email: 'e2e-a@{{APP_SLUG}}.test',
  password: 'e2e-password',
  displayName: 'E2E-A',
  emailVerified: true,
})

// The second reader of the journeys, there before the first one signs up.
const reader = {
  uid: 'e2e-b',
  email: 'e2e-b@{{APP_SLUG}}.test',
  firstName: 'E2E-B',
}
await getAuth().createUser({
  uid: reader.uid,
  email: reader.email,
  password: 'e2e-password',
  displayName: reader.firstName,
  emailVerified: true,
})
await db
  .collection('users')
  .doc(reader.uid)
  .set({
    userId: reader.uid,
    firstName: reader.firstName,
    onboardingCompletedAt: new Date(),
  } satisfies Seeded<UserProfile>)

console.log(`seeded ${reader.firstName}`)
// An open Firestore client keeps the process alive.
await db.terminate()
