import { createServer, type IncomingMessage, type ServerResponse } from 'http'
import {
  readAnnotations,
  writeAnnotations,
  readResponses,
  writeResponses,
  clearStore,
} from './store.js'
import type { Annotation } from '../types.js'

const PORT = parseInt(process.env.NEXTCANVAS_PORT || '3377')

function setCors(res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk: Buffer) => (body += chunk.toString()))
    req.on('end', () => resolve(body))
    req.on('error', reject)
  })
}

function json(res: ServerResponse, data: unknown, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

let idCounter = 0

export function startServer() {
  clearStore()
  idCounter = 0

  const server = createServer(async (req, res) => {
    setCors(res)

    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    try {
      // POST /annotate — receive annotation from browser
      if (req.url === '/annotate' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req))
        const annotations = readAnnotations()

        const created: Annotation[] = []

        if (Array.isArray(body)) {
          // Batch annotations (layout mode)
          for (const item of body) {
            idCounter++
            const annotation: Annotation = {
              id: `nc-${idCounter}-${Date.now()}`,
              element: item.element,
              comment: item.comment || '',
              status: 'pending',
              timestamp: Date.now(),
              intent: item.intent,
              kind: item.kind || 'feedback',
              placement: item.placement,
              rearrange: item.rearrange,
            }
            annotations.push(annotation)
            created.push(annotation)
          }
        } else {
          idCounter++
          const annotation: Annotation = {
            id: `nc-${idCounter}-${Date.now()}`,
            element: body.element,
            comment: body.comment || '',
            status: 'pending',
            timestamp: Date.now(),
            intent: body.intent,
            kind: body.kind || 'feedback',
            placement: body.placement,
            rearrange: body.rearrange,
          }
          annotations.push(annotation)
          created.push(annotation)
        }

        writeAnnotations(annotations)
        json(res, { ok: true, annotations: created })
        return
      }

      // POST /thread-reply — receive thread reply from browser
      if (req.url === '/thread-reply' && req.method === 'POST') {
        const { id, message } = JSON.parse(await readBody(req))
        const annotations = readAnnotations()
        const annotation = annotations.find((a) => a.id === id)

        if (annotation) {
          if (!annotation.thread) annotation.thread = []
          annotation.thread.push({ from: 'user', text: message, ts: Date.now() })
          writeAnnotations(annotations)
          json(res, { ok: true })
        } else {
          json(res, { error: 'Annotation not found' }, 404)
        }
        return
      }

      // GET /responses — browser polls for Claude's ack/resolve/reply
      if (req.url === '/responses' && req.method === 'GET') {
        const responses = readResponses()
        writeResponses([]) // Clear after reading
        json(res, responses)
        return
      }

      // GET /health — startup detection
      if (req.url === '/health' && req.method === 'GET') {
        json(res, { status: 'ok', port: PORT })
        return
      }

      res.writeHead(404)
      res.end('Not found')
    } catch (err) {
      console.error('[nextcanvas] Server error:', err)
      json(res, { error: 'Internal server error' }, 500)
    }
  })

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[nextcanvas] Port ${PORT} already in use — server may already be running. Continuing without HTTP server.`)
    } else {
      console.error('[nextcanvas] Server error:', err)
    }
  })

  server.listen(PORT, () => {
    console.error(`[nextcanvas] Server running on http://localhost:${PORT}`)
  })

  return server
}
