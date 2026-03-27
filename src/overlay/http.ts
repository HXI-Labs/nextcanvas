import { useEffect, useRef } from 'react'
import type { Annotation, ServerMessage } from '../types.js'

function detectIntent(comment: string): 'fix' | 'change' | 'question' {
  const lower = comment.toLowerCase()
  if (lower.includes('?') || lower.startsWith('why') || lower.startsWith('how') || lower.startsWith('what')) {
    return 'question'
  }
  if (lower.includes('fix') || lower.includes('bug') || lower.includes('broken') || lower.includes('wrong')) {
    return 'fix'
  }
  return 'change'
}

function safeStringify(data: unknown): string {
  return JSON.stringify(data, (_key, value) => {
    if (typeof value === 'function') return undefined
    if (value instanceof Element) return undefined
    if (value instanceof Node) return undefined
    return value
  })
}

export type SendResult = {
  status: 'sent' | 'error' | 'server-down'
  annotations?: Annotation[]
}

export async function sendAnnotation(
  serverUrl: string,
  data: Record<string, unknown>,
  onResult?: (result: SendResult) => void
) {
  if (data.comment && typeof data.comment === 'string') {
    data.intent = detectIntent(data.comment)
  }
  if (!data.kind) data.kind = 'feedback'

  try {
    const res = await fetch(`${serverUrl}/annotate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: safeStringify(data),
    })
    if (res.ok) {
      const body = await res.json()
      onResult?.({ status: 'sent', annotations: body.annotations })
    } else {
      onResult?.({ status: 'error' })
    }
  } catch {
    onResult?.({ status: 'server-down' })
  }
}

export function sendBatchAnnotations(
  serverUrl: string,
  data: Record<string, unknown>[]
) {
  fetch(`${serverUrl}/annotate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: safeStringify(data),
  }).catch((err) => {
    console.warn('[nextcanvas] Failed to send batch annotations:', err)
  })
}

export function sendThreadReply(
  serverUrl: string,
  id: string,
  message: string
) {
  fetch(`${serverUrl}/thread-reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, message }),
  }).catch((err) => {
    console.warn('[nextcanvas] Failed to send thread reply:', err)
  })
}

export function useResponsePoller(
  serverUrl: string,
  annotations: Annotation[],
  setAnnotations: React.Dispatch<React.SetStateAction<Annotation[]>>,
  onThreadOpen?: (id: string) => void,
  onToast?: (message: string) => void,
  onServerStatus?: (connected: boolean) => void
) {
  const annotationsRef = useRef(annotations)
  annotationsRef.current = annotations
  const wasConnected = useRef(false)
  const failCount = useRef(0)

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${serverUrl}/responses`)
        if (!res.ok) return

        if (!wasConnected.current) {
          wasConnected.current = true
          failCount.current = 0
          onServerStatus?.(true)
        }

        const responses: ServerMessage[] = await res.json()
        if (responses.length === 0) return

        setAnnotations((prev) => {
          const next = [...prev]
          for (const msg of responses) {
            const idx = next.findIndex((a) => a.id === msg.id)
            if (idx === -1) continue

            if (msg.type === 'ack') {
              next[idx] = { ...next[idx], status: 'acknowledged' }
              onToast?.('Claude is working on it...')
            } else if (msg.type === 'resolve') {
              next[idx] = { ...next[idx], status: 'resolved' }
              onToast?.('Done! Change applied.')
            } else if (msg.type === 'reply') {
              const thread = [...(next[idx].thread || [])]
              thread.push({ from: 'claude', text: msg.message, ts: Date.now() })
              next[idx] = { ...next[idx], thread }
              onThreadOpen?.(msg.id)
              onToast?.('Claude has a question — check the thread panel')
            }
          }
          return next
        })
      } catch {
        failCount.current++
        if (wasConnected.current && failCount.current > 3) {
          wasConnected.current = false
          onServerStatus?.(false)
        }
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [serverUrl, setAnnotations, onThreadOpen, onToast, onServerStatus])
}
