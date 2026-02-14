import type {
  TrackedObject,
  TrackedObjectSnapshot,
  TrackedObjectsById,
} from './types'

type TrackedObjectsMap = Readonly<Record<string, TrackedObject>>
type TrackedSnapshotsMap = Readonly<Record<string, TrackedObjectSnapshot>>

const toActiveObject = (snapshot: TrackedObjectSnapshot): TrackedObject => ({
  id: snapshot.id,
  latitude: snapshot.latitude,
  longitude: snapshot.longitude,
  direction: snapshot.direction,
  lastSeenAt: snapshot.updatedAt,
  lostAt: null,
  state: 'active',
})

const markAsLost = (object: TrackedObject, now: number): TrackedObject => ({
  ...object,
  state: 'lost',
  lostAt: object.lostAt ?? now,
})

const mergeExistingObject = (
  current: TrackedObject,
  incoming: TrackedObjectSnapshot | undefined,
  now: number
): TrackedObject => (incoming ? toActiveObject(incoming) : markAsLost(current, now))

const shouldRemoveLostObject = (
  object: TrackedObject,
  now: number,
  removeAfterMs: number
): boolean =>
  object.state === 'lost' &&
  object.lostAt !== null &&
  now - object.lostAt >= removeAfterMs

const mergeIncomingNewObjects = (
  base: TrackedObjectsMap,
  incoming: TrackedSnapshotsMap
): TrackedObjectsMap => ({
  ...base,
  ...Object.fromEntries(
    Object.values(incoming)
      .filter(snapshot => !base[snapshot.id])
      .map(snapshot => [snapshot.id, toActiveObject(snapshot)])
  ),
})

const toIncomingMap = (
  incoming: readonly TrackedObjectSnapshot[]
): TrackedSnapshotsMap => Object.fromEntries(incoming.map(snapshot => [snapshot.id, snapshot]))

export const mergeSnapshots = (
  currentObjects: TrackedObjectsById,
  incomingSnapshots: readonly TrackedObjectSnapshot[],
  now: number
): TrackedObjectsById => {
  const incomingMap = toIncomingMap(incomingSnapshots)
  const mergedExisting = Object.fromEntries(
    Object.values(currentObjects).map(object => [
      object.id,
      mergeExistingObject(object, incomingMap[object.id], now),
    ])
  )

  return mergeIncomingNewObjects(mergedExisting, incomingMap)
}

export const removeExpiredLostObjects = (
  objects: TrackedObjectsById,
  now: number,
  removeAfterMs: number
): TrackedObjectsById =>
  Object.fromEntries(
    Object.values(objects)
      .filter(object => !shouldRemoveLostObject(object, now, removeAfterMs))
      .map(object => [object.id, object])
  )
