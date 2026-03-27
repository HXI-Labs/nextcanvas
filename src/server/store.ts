import { readFileSync, writeFileSync } from 'fs'
import type { Annotation, ServerMessage } from '../types.js'

const ANNOTATIONS_PATH = '/tmp/nextcanvas-annotations.json'
const RESPONSES_PATH = '/tmp/nextcanvas-responses.json'

export function readAnnotations(): Annotation[] {
  try {
    return JSON.parse(readFileSync(ANNOTATIONS_PATH, 'utf-8'))
  } catch {
    return []
  }
}

export function writeAnnotations(data: Annotation[]): void {
  writeFileSync(ANNOTATIONS_PATH, JSON.stringify(data, null, 2))
}

export function readResponses(): ServerMessage[] {
  try {
    return JSON.parse(readFileSync(RESPONSES_PATH, 'utf-8'))
  } catch {
    return []
  }
}

export function writeResponses(data: ServerMessage[]): void {
  writeFileSync(RESPONSES_PATH, JSON.stringify(data, null, 2))
}

export function addResponse(msg: ServerMessage): void {
  const responses = readResponses()
  responses.push(msg)
  writeResponses(responses)
}

export function clearStore(): void {
  writeAnnotations([])
  writeResponses([])
}
