import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import {
  createInitialObjects,
  createValidAuthKeys,
  isValidAuthKey,
  toSnapshots,
  updateObject,
} from './mock-server/trackerMockLogic.mjs'

type HttpRequest = {
  readonly method?: string
  readonly url?: string
  readonly headers: Readonly<Record<string, string | string[] | undefined>>
}

type HttpResponse = {
  statusCode: number
  setHeader: (name: string, value: string) => void
  end: (body?: string) => void
}

type NodeLikeProcess = {
  readonly env?: Readonly<Record<string, string | undefined>>
}
const processEnv =
  (globalThis as Readonly<{ process?: NodeLikeProcess }>).process?.env ?? {}
const validAuthKeys = createValidAuthKeys(processEnv.TRACKER_AUTH_KEYS)

const readAuthKey = (request: HttpRequest): string => {
  const fromHeader = request.headers['x-auth-key']
  return typeof fromHeader === 'string' ? fromHeader : ''
}

const writeJson = (
  response: HttpResponse,
  statusCode: number,
  payload: unknown
): void => {
  response.statusCode = statusCode
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify(payload))
}

const createTrackerMockPlugin = () => {
  let objects = createInitialObjects()

  return {
    name: 'tracker-mock-server',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const requestUrl = request.url ?? ''
        const url = new URL(requestUrl, 'http://localhost')
        if (request.method !== 'GET' || url.pathname !== '/api/tracker/objects') {
          next()
          return
        }

        const authKey = readAuthKey(request)
        if (!isValidAuthKey(authKey, validAuthKeys)) {
          writeJson(response, 401, { error: 'Invalid authorization key' })
          return
        }

        const now = Date.now()
        objects = objects.map(updateObject)
        writeJson(response, 200, { snapshots: toSnapshots(objects, now) })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), createTrackerMockPlugin()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
