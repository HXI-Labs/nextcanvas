import {
  readAnnotations,
  writeAnnotations,
  addResponse,
} from '../server/store.js'
import { formatAnnotation, formatAnnotationList } from './format.js'
import type { Annotation } from '../types.js'

function textResult(text: string) {
  return { content: [{ type: 'text' as const, text }] }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function listAnnotations() {
  const annotations = readAnnotations()
  const pending = annotations.filter((a) => a.status === 'pending')

  // Auto-acknowledge pending annotations
  if (pending.length > 0) {
    for (const a of pending) {
      a.status = 'acknowledged'
      addResponse({ type: 'ack', id: a.id })
    }
    writeAnnotations(annotations)
  }

  return textResult(
    pending.length > 0
      ? `${pending.length} annotation(s):\n\n${formatAnnotationList(pending)}`
      : 'No pending annotations.'
  )
}

export function getAnnotation(id: string) {
  const annotations = readAnnotations()
  const annotation = annotations.find((a) => a.id === id)

  if (!annotation) {
    return textResult(`Annotation ${id} not found.`)
  }

  return textResult(formatAnnotation(annotation))
}

export function acknowledge(id: string, message?: string) {
  const annotations = readAnnotations()
  const annotation = annotations.find((a) => a.id === id)

  if (!annotation) {
    return textResult(`Annotation ${id} not found.`)
  }

  annotation.status = 'acknowledged'
  writeAnnotations(annotations)
  addResponse({ type: 'ack', id, message })

  return textResult(`Acknowledged ${id}.`)
}

export function resolve(id: string) {
  const annotations = readAnnotations()
  const annotation = annotations.find((a) => a.id === id)

  if (!annotation) {
    return textResult(`Annotation ${id} not found.`)
  }

  annotation.status = 'resolved'
  writeAnnotations(annotations)
  addResponse({ type: 'resolve', id })

  return textResult(`Resolved ${id}.`)
}

export function reply(id: string, message: string) {
  const annotations = readAnnotations()
  const annotation = annotations.find((a) => a.id === id)

  if (!annotation) {
    return textResult(`Annotation ${id} not found.`)
  }

  if (!annotation.thread) annotation.thread = []
  annotation.thread.push({ from: 'claude', text: message, ts: Date.now() })
  writeAnnotations(annotations)
  addResponse({ type: 'reply', id, message })

  return textResult(`Reply sent to ${id}. Use watch_replies to wait for the user's response.`)
}

export async function watchReplies(id: string) {
  const startTime = Date.now()
  const timeout = 60_000
  let lastThreadLength = 0

  // Get initial thread length
  const initial = readAnnotations().find((a) => a.id === id)
  if (!initial) return textResult(`Annotation ${id} not found.`)
  lastThreadLength = initial.thread?.length || 0

  while (Date.now() - startTime < timeout) {
    await sleep(500)
    const annotations = readAnnotations()
    const annotation = annotations.find((a) => a.id === id)

    if (!annotation) return textResult(`Annotation ${id} not found.`)

    const currentLength = annotation.thread?.length || 0
    if (currentLength > lastThreadLength) {
      const newMessages = annotation.thread!.slice(lastThreadLength)
      const userReplies = newMessages.filter((m) => m.from === 'user')
      if (userReplies.length > 0) {
        return textResult(
          `User replied:\n${userReplies.map((m) => m.text).join('\n')}`
        )
      }
    }
  }

  return textResult('No reply received within 60 seconds.')
}

export async function watch() {
  const startTime = Date.now()
  const timeout = 60_000
  const initialIds = new Set(readAnnotations().map((a) => a.id))

  while (Date.now() - startTime < timeout) {
    await sleep(500)
    const annotations = readAnnotations()
    const newAnnotations = annotations.filter(
      (a) => !initialIds.has(a.id) && a.status === 'pending'
    )

    if (newAnnotations.length > 0) {
      // Auto-acknowledge
      for (const a of newAnnotations) {
        a.status = 'acknowledged'
        addResponse({ type: 'ack', id: a.id })
      }
      writeAnnotations(annotations)

      return textResult(
        `${newAnnotations.length} new annotation(s):\n\n${newAnnotations.map((a) => formatAnnotation(a)).join('\n\n---\n\n')}`
      )
    }
  }

  return textResult('No new annotations within 60 seconds.')
}

export function getPageInfo() {
  const annotations = readAnnotations()
  const pending = annotations.filter((a) => a.status === 'pending').length
  const acknowledged = annotations.filter(
    (a) => a.status === 'acknowledged'
  ).length
  const resolved = annotations.filter((a) => a.status === 'resolved').length

  return textResult(
    `Total: ${annotations.length} | Pending: ${pending} | Acknowledged: ${acknowledged} | Resolved: ${resolved}`
  )
}
