import { describe, expect, test } from 'bun:test'
import { AdminCallers, PublicBaseUrl, SelfUrl } from '~/system/config/primitives'

describe('config primitives', () => {
  test('the admin callers are a comma-separated list of emails, lower case', () => {
    expect(AdminCallers(' A@x.iam.gserviceaccount.com, b@x.iam.gserviceaccount.com ,')).toEqual([
      'a@x.iam.gserviceaccount.com',
      'b@x.iam.gserviceaccount.com',
    ])
    expect(AdminCallers('')).toEqual([])
    expect(AdminCallers(undefined)).toEqual([])
  })
  test('the self url must be a url', () => {
    expect(() => SelfUrl('app-server')).toThrow()
    expect(SelfUrl('https://app-server-1.europe-west3.run.app') as string).toBe(
      'https://app-server-1.europe-west3.run.app',
    )
  })
  test('the public base url must be a url', () => {
    expect(() => PublicBaseUrl('localhost')).toThrow()
    expect(PublicBaseUrl('http://127.0.0.1:3000') as string).toBe('http://127.0.0.1:3000')
  })
})
