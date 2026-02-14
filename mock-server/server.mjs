import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createInitialObjects,
  createValidAuthKeys,
  isValidAuthKey,
  toSnapshots,
  updateObject,
} from './trackerMockLogic.mjs'

const PORT = Number(process.env.PORT ?? 4001)
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const projectRoot = path.resolve(__dirname, '..')
const DIST_DIR = path.resolve(projectRoot, 'dist')

const toHeaderValue = value =>
  Array.isArray(value) ? value[0] ?? '' : value ?? ''

const validAuthKeys = createValidAuthKeys(process.env.TRACKER_AUTH_KEYS)

const getContentType = requestPath =>
  ({
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.map': 'application/json; charset=utf-8',
  })[path.extname(requestPath).toLowerCase()] ?? 'application/octet-stream'

const writeCorsHeaders = response => {
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS')
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type,x-auth-key')
}

const writeJson = (response, statusCode, payload) => {
  response.statusCode = statusCode
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.end(JSON.stringify(payload))
}

const writeText = (response, statusCode, text) => {
  response.statusCode = statusCode
  response.setHeader('Content-Type', 'text/plain; charset=utf-8')
  response.end(text)
}

const tryReadStaticFile = async requestPath => {
  const normalizedPath = path.posix.normalize(requestPath === '/' ? '/index.html' : requestPath)
  const safeRelativePath = normalizedPath.replace(/^\/+/, '')
  const absolutePath = path.resolve(DIST_DIR, safeRelativePath)
  const isInsideDist = absolutePath.startsWith(DIST_DIR)
  if (!isInsideDist) {
    return null
  }
  try {
    const content = await readFile(absolutePath)
    return {
      content,
      contentType: getContentType(absolutePath),
    }
  } catch {
    if (safeRelativePath !== 'index.html') {
      try {
        const indexContent = await readFile(path.resolve(DIST_DIR, 'index.html'))
        return {
          content: indexContent,
          contentType: 'text/html; charset=utf-8',
        }
      } catch {
        return null
      }
    }
    return null
  }
}

const isApiPath = pathname => pathname === '/api/tracker/objects'
const isHealthPath = pathname => pathname === '/api/tracker/health'

let objects = createInitialObjects()

const handleApiRequest = (request, response, pathname) => {
  if (request.method === 'GET' && isApiPath(pathname)) {
    const authKey = toHeaderValue(request.headers['x-auth-key'])
    if (!isValidAuthKey(authKey, validAuthKeys)) {
      writeJson(response, 401, { error: 'Invalid authorization key' })
      return true
    }

    const now = Date.now()
    objects = objects.map(updateObject)
    writeJson(response, 200, { snapshots: toSnapshots(objects, now) })
    return true
  }

  if (request.method === 'GET' && isHealthPath(pathname)) {
    writeJson(response, 200, { status: 'ok' })
    return true
  }

  return false
}

const handleStaticRequest = async (response, pathname) => {
  const staticFile = await tryReadStaticFile(pathname)
  if (staticFile) {
    response.statusCode = 200
    response.setHeader('Content-Type', staticFile.contentType)
    response.end(staticFile.content)
    return true
  }
  writeText(response, 503, 'Build the app first: npm run build')
  return true
}

const server = createServer(async (request, response) => {
  writeCorsHeaders(response)
  if (request.method === 'OPTIONS') {
    response.statusCode = 204
    response.end()
    return
  }

  const requestUrl = request.url ?? '/'
  const url = new URL(requestUrl, 'http://localhost')
  if (handleApiRequest(request, response, url.pathname)) {
    return
  }

  if (request.method === 'GET') {
    await handleStaticRequest(response, url.pathname)
    return
  }

  writeJson(response, 405, { error: 'Method not allowed' })
})

server.listen(PORT, () => {
  process.stdout.write(`Tracker mock server is running on http://localhost:${PORT}\n`)
})
