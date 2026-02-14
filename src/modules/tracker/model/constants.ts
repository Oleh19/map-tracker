export const LOST_OBJECT_REMOVE_TIMEOUT_MS = 5 * 60 * 1000
export const POLLING_INTERVAL_MS = 2000
export const AUTH_KEY_MIN_LENGTH = 8
export const DEFAULT_MAP_CENTER: readonly [number, number] = [50.4501, 30.5234]
export const DEFAULT_MAP_ZOOM = 11

export const toNormalizedAuthKey = (authKey: string): string => authKey.trim()
