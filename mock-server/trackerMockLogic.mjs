const AUTH_KEY_MIN_LENGTH = 8
const DEFAULT_AUTH_KEYS = ['demo-tracker-key-001', 'demo-tracker-key-002']
const MIN_INTERNAL_OBJECTS_COUNT = 100
const MAX_INTERNAL_OBJECTS_COUNT = 200
const MAX_STEP_DELTA = 0.004
const MAX_DIRECTION_DELTA = 18
const LOSS_PROBABILITY = 0.14

const round = value => Math.round(value * 1000000) / 1000000
const normalizeDirection = value => ((value % 360) + 360) % 360
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const createObjectId = index => `obj-${String(index + 1).padStart(3, '0')}`
const toNormalizedAuthKey = authKey => authKey.trim()

const toAuthKeys = value =>
  (value ?? '')
    .split(',')
    .map(key => key.trim())
    .filter(Boolean)

export const createValidAuthKeys = envValue =>
  new Set(toAuthKeys(envValue).length > 0 ? toAuthKeys(envValue) : DEFAULT_AUTH_KEYS)

export const isValidAuthKey = (authKey, validAuthKeys) => {
  const normalizedAuthKey = toNormalizedAuthKey(authKey)
  return normalizedAuthKey.length >= AUTH_KEY_MIN_LENGTH && validAuthKeys.has(normalizedAuthKey)
}

export const createInitialObjects = () =>
  Array.from(
    { length: randomInt(MIN_INTERNAL_OBJECTS_COUNT, MAX_INTERNAL_OBJECTS_COUNT) },
    (_, index) => ({
      id: createObjectId(index),
      latitude: 50.35 + Math.random() * 0.2,
      longitude: 30.35 + Math.random() * 0.35,
      direction: Math.floor(Math.random() * 360),
    })
  )

export const updateObject = object => ({
  ...object,
  latitude: round(object.latitude + (Math.random() - 0.5) * MAX_STEP_DELTA),
  longitude: round(object.longitude + (Math.random() - 0.5) * MAX_STEP_DELTA),
  direction: round(
    normalizeDirection(object.direction + (Math.random() - 0.5) * MAX_DIRECTION_DELTA)
  ),
})

const toSnapshot = (object, updatedAt) => ({
  id: object.id,
  latitude: object.latitude,
  longitude: object.longitude,
  direction: object.direction,
  updatedAt,
})

export const toSnapshots = (sourceObjects, updatedAt) =>
  sourceObjects
    .map(object => toSnapshot(object, updatedAt))
    .filter(() => Math.random() > LOSS_PROBABILITY)
