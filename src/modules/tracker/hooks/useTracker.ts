import { useEffect } from 'react'

import {
  INVALID_AUTH_KEY_ERROR_MESSAGE,
  LOAD_TRACKER_DATA_ERROR_MESSAGE,
} from '@/modules/tracker/api/trackerApi'
import type { TrackerApi } from '@/modules/tracker/api/trackerApi'
import type { TrackerStore } from '@/modules/tracker/state/trackerStore'

type UseTrackerParams = {
  readonly store: TrackerStore
  readonly api: TrackerApi
  readonly pollingIntervalMs: number
}

const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError'

const isInvalidAuthKeyError = (error: unknown): boolean =>
  error instanceof Error && error.message === INVALID_AUTH_KEY_ERROR_MESSAGE

const shouldSetLoading = (status: TrackerStore['status']): boolean =>
  status === 'idle' || status === 'error'

const clearTimeoutIfDefined = (timeoutId: ReturnType<typeof setTimeout> | null): void => {
  if (timeoutId !== null) {
    clearTimeout(timeoutId)
  }
}

const abortIfDefined = (controller: AbortController | null): void => {
  if (controller !== null) {
    controller.abort()
  }
}

export const useTracker = ({
  store,
  api,
  pollingIntervalMs,
}: UseTrackerParams): void => {
  useEffect(() => {
    if (!store.isAuthorized) {
      return
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null
    let isDisposed = false
    let currentController: AbortController | null = null

    const handlePollingError = (error: unknown) => {
      if (isAbortError(error) || isDisposed) {
        return
      }
      if (isInvalidAuthKeyError(error)) {
        store.logout()
        store.setError(INVALID_AUTH_KEY_ERROR_MESSAGE)
        return
      }
      store.setError(LOAD_TRACKER_DATA_ERROR_MESSAGE)
      store.markLostAndCleanup(Date.now())
    }

    const scheduleNextPolling = (callback: () => void) => {
      if (isDisposed) {
        return
      }
      timeoutId = setTimeout(callback, pollingIntervalMs)
    }

    const runPolling = async (): Promise<void> => {
      if (isDisposed) {
        return
      }

      if (shouldSetLoading(store.status)) {
        store.setLoading()
      }
      currentController = new AbortController()

      try {
        const snapshots = await api.fetchSnapshots(
          store.authKey,
          currentController.signal
        )
        if (isDisposed) {
          return
        }
        store.applySnapshots(snapshots, Date.now())
      } catch (error) {
        handlePollingError(error)
      } finally {
        currentController = null
        scheduleNextPolling(runPolling)
      }
    }

    void runPolling()

    return () => {
      isDisposed = true
      clearTimeoutIfDefined(timeoutId)
      abortIfDefined(currentController)
    }
  }, [api, pollingIntervalMs, store, store.isAuthorized])
}
