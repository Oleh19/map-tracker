import { AUTH_KEY_MIN_LENGTH, toNormalizedAuthKey } from '@/modules/tracker/model/constants'
import type { TrackedObjectSnapshot } from '@/modules/tracker/model/types'

export type TrackerApi = {
  readonly fetchSnapshots: (
    authKey: string,
    signal: AbortSignal
  ) => Promise<readonly TrackedObjectSnapshot[]>
}

type TrackerObjectsResponse = {
  readonly snapshots: readonly TrackedObjectSnapshot[]
}

const TRACKER_OBJECTS_ENDPOINT = '/api/tracker/objects'
export const INVALID_AUTH_KEY_ERROR_MESSAGE = 'Invalid authorization key'
export const LOAD_TRACKER_DATA_ERROR_MESSAGE = 'Unable to load tracking data'

const isValidNormalizedAuthKey = (normalizedAuthKey: string): boolean =>
  normalizedAuthKey.length >= AUTH_KEY_MIN_LENGTH

const toAuthorizedHeaders = (
  normalizedAuthKey: string
): Readonly<Record<string, string>> => ({
  'x-auth-key': normalizedAuthKey,
})

const assertOkResponse = (response: Response): void => {
  if (!response.ok) {
    const errorMessage =
      response.status === 401
        ? INVALID_AUTH_KEY_ERROR_MESSAGE
        : LOAD_TRACKER_DATA_ERROR_MESSAGE
    throw new Error(errorMessage)
  }
}

const toSnapshots = (payload: TrackerObjectsResponse): readonly TrackedObjectSnapshot[] =>
  payload.snapshots

export const createTrackerApi = (): TrackerApi => {
  const fetchSnapshots: TrackerApi['fetchSnapshots'] = async (authKey, signal) => {
    const normalizedAuthKey = toNormalizedAuthKey(authKey)
    if (!isValidNormalizedAuthKey(normalizedAuthKey)) {
      throw new Error(INVALID_AUTH_KEY_ERROR_MESSAGE)
    }

    const response = await fetch(TRACKER_OBJECTS_ENDPOINT, {
      method: 'GET',
      headers: toAuthorizedHeaders(normalizedAuthKey),
      signal,
    })
    assertOkResponse(response)

    const payload = (await response.json()) as TrackerObjectsResponse
    return toSnapshots(payload)
  }

  return {
    fetchSnapshots,
  }
}
