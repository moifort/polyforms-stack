import { make } from 'ts-brand'
import { z } from 'zod'
import type {
  PublicBaseUrl as PublicBaseUrlType,
  SelfUrl as SelfUrlType,
  SentryDsn as SentryDsnType,
  SentryRelease as SentryReleaseType,
} from '~/system/config/types'

// The service accounts whose Google ID tokens open `/admin/*`, comma-separated and
// compared lower case: the scheduler's invoker account and the deploy account,
// both named by Terraform (infra/admin-callers.tf). Blank: nobody gets in.
export const AdminCallers = (value: unknown): string[] =>
  z
    .string()
    .catch('')
    .parse(value)
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.length > 0)

// The function's own Cloud Run URL: the audience every admin ID token is minted for.
export const SelfUrl = (value: unknown) => make<SelfUrlType>()(z.string().url().parse(value))

// Any non-empty string: Sentry.init validates the DSN itself (warns and disables
// on a bad one) rather than throwing, so a malformed value cannot take config() down.
export const SentryDsn = (value: unknown) => make<SentryDsnType>()(z.string().min(1).parse(value))

export const SentryRelease = (value: unknown) =>
  make<SentryReleaseType>()(z.string().min(1).parse(value))

export const PublicBaseUrl = (value: unknown) =>
  make<PublicBaseUrlType>()(z.string().url().parse(value))
