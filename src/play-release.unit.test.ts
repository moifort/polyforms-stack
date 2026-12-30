import { describe, expect, test } from 'bun:test'
import { releaseOnPlay } from '../templates/android/scripts/play-release'

const release = {
  version: '1.6',
  code: 7,
  status: 'completed' as const,
  bundle: new Blob(['bundle']),
  mapping: new Blob(['mapping']),
  notes: [],
}

/** A Play that holds the given production releases, and records every call. */
const fakePlay = (releases: object[]) => {
  const asked: string[] = []
  const send = async (url: string, init: RequestInit) => {
    const path = url.split('/edits')[1]
    asked.push(`${init.method} ${path}`)
    if (init.method === 'DELETE') return new Response(null, { status: 204 })
    if (path.endsWith('/tracks/production') && init.method === 'GET')
      return Response.json({ releases })
    return Response.json(path === '' ? { id: 'e1' } : { versionCode: 7 })
  }
  return { asked, send }
}

describe('a release on Google Play', () => {
  for (const track of ['production', 'internal'])
    test(`never cancels a review under way (${track})`, async () => {
      const { asked, send } = fakePlay([])
      await releaseOnPlay({ ...release, track }, [], { token: 't', send })
      expect(asked.filter((call) => call.includes(':commit'))).toEqual([
        'POST /e1:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW',
      ])
    })

  test('sends nothing when Google already has the version', async () => {
    const { asked, send } = fakePlay([{ name: '1.6 (3)', status: 'completed' }])
    const outcome = await releaseOnPlay({ ...release, track: 'production' }, [], {
      token: 't',
      send,
    })
    expect(outcome).toBe('already-released')
    expect(asked).toEqual(['POST ', 'GET /e1/tracks/production', 'DELETE /e1'])
  })
})
