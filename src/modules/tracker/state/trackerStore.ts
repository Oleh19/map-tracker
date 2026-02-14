import { makeAutoObservable } from 'mobx'

import { AUTH_KEY_MIN_LENGTH, LOST_OBJECT_REMOVE_TIMEOUT_MS, toNormalizedAuthKey } from '@/modules/tracker/model/constants'
import { mergeSnapshots, removeExpiredLostObjects } from '@/modules/tracker/model/trackerDomain'
import type {
  TrackerStatus,
  TrackedObjectSnapshot,
  TrackedObjectsById,
} from '@/modules/tracker/model/types'

export type TrackerStore = {
  readonly authKey: string
  readonly isAuthorized: boolean
  readonly status: TrackerStatus
  readonly errorMessage: string | null
  readonly objectsById: TrackedObjectsById
  readonly setAuthKey: (nextAuthKey: string) => void
  readonly authorize: () => void
  readonly logout: () => void
  readonly setLoading: () => void
  readonly setError: (nextErrorMessage: string) => void
  readonly applySnapshots: (
    snapshots: readonly TrackedObjectSnapshot[],
    now: number
  ) => void
  readonly markLostAndCleanup: (now: number) => void
}

const createEmptyObjects = (): TrackedObjectsById => ({})
const toIdleState = () => ({
  isAuthorized: false,
  status: 'idle' as TrackerStatus,
  errorMessage: null as string | null,
  objectsById: createEmptyObjects(),
})

export const createTrackerStore = (): TrackerStore => {
  const applyMergedObjects = (
    currentObjects: TrackedObjectsById,
    snapshots: readonly TrackedObjectSnapshot[],
    now: number
  ): TrackedObjectsById =>
    removeExpiredLostObjects(
      mergeSnapshots(currentObjects, snapshots, now),
      now,
      LOST_OBJECT_REMOVE_TIMEOUT_MS
    )

  const store = {
    authKey: '',
    ...toIdleState(),
    setAuthKey(nextAuthKey: string): void {
      store.authKey = nextAuthKey
    },
    authorize(): void {
      const normalizedAuthKey = toNormalizedAuthKey(store.authKey)
      store.authKey = normalizedAuthKey
      if (normalizedAuthKey.length < AUTH_KEY_MIN_LENGTH) {
        return
      }
      store.isAuthorized = true
      store.status = 'loading'
      store.errorMessage = null
      store.objectsById = createEmptyObjects()
    },
    logout(): void {
      store.authKey = ''
      Object.assign(store, toIdleState())
    },
    setLoading(): void {
      store.status = 'loading'
    },
    setError(nextErrorMessage: string): void {
      store.status = 'error'
      store.errorMessage = nextErrorMessage
    },
    applySnapshots(snapshots: readonly TrackedObjectSnapshot[], now: number): void {
      store.objectsById = applyMergedObjects(store.objectsById, snapshots, now)
      store.status = 'ready'
      store.errorMessage = null
    },
    markLostAndCleanup(now: number): void {
      store.objectsById = applyMergedObjects(store.objectsById, [], now)
    },
  }

  makeAutoObservable(store, {}, { autoBind: true })

  return store
}
