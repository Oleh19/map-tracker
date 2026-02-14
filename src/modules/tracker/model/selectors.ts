import type { TrackedObject, TrackedObjectsById } from './types'

export type TrackerStats = {
  readonly total: number
  readonly active: number
  readonly lost: number
}

const byObjectId = (left: TrackedObject, right: TrackedObject): number =>
  left.id.localeCompare(right.id)

const isActiveObject = (object: TrackedObject): boolean => object.state === 'active'

export const selectObjectsList = (
  objectsById: TrackedObjectsById
): readonly TrackedObject[] => Object.values(objectsById).sort(byObjectId)

export const selectTrackerStats = (
  objectsById: TrackedObjectsById
): TrackerStats => {
  const objects = Object.values(objectsById)
  const total = objects.length
  const active = objects.filter(isActiveObject).length

  return {
    total,
    active,
    lost: total - active,
  }
}
