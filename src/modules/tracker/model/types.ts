type ObjectState = 'active' | 'lost'

export type TrackedObjectSnapshot = {
  readonly id: string
  readonly latitude: number
  readonly longitude: number
  readonly direction: number
  readonly updatedAt: number
}

export type TrackedObject = {
  readonly id: string
  readonly latitude: number
  readonly longitude: number
  readonly direction: number
  readonly lastSeenAt: number
  readonly lostAt: number | null
  readonly state: ObjectState
}

export type TrackedObjectsById = Readonly<Record<string, TrackedObject>>

export type TrackerStatus = 'idle' | 'loading' | 'ready' | 'error'
