export interface ReactComponent {
  name: string
  file: string | null
  lineNumber: number | null
  columnNumber: number | null
  props: Record<string, unknown> | null
}

export interface SourceInfo {
  framework: 'react'
  components: ReactComponent[]
}

export interface ElementInfo {
  tag: string
  selector: string
  text: string
  classes: string[]
  styles: Record<string, string>
  html: string
  source: SourceInfo | null
  url?: string
  boundingBox?: { x: number; y: number; width: number; height: number }
  accessibility?: Record<string, string> | null
  nearbyText?: string | null
  selectedText?: string
}

export type AnnotationStatus = 'pending' | 'acknowledged' | 'resolved'
export type AnnotationIntent = 'fix' | 'change' | 'question'
export type AnnotationKind = 'feedback' | 'rearrange' | 'placement'

export interface Annotation {
  id: string
  element: ElementInfo
  comment: string
  status: AnnotationStatus
  timestamp: number
  intent?: AnnotationIntent
  kind?: AnnotationKind
  thread?: ThreadMessage[]
  placement?: PlacementInfo
  rearrange?: RearrangeInfo
}

export interface ThreadMessage {
  from: 'user' | 'claude'
  text: string
  ts: number
}

export interface PlacementInfo {
  mode: 'new-page' | 'add-to-page'
  componentType: string
  label: string
  rect: { x: number; y: number; width: number; height: number }
  viewport: { width: number; height: number }
  pageDescription?: string
  batchId: string
  index: number
  total: number
}

export interface RearrangeInfo {
  fromIndex: number
  toIndex: number
  parentSelector: string
  children: string[]
}

export type ServerMessage =
  | { type: 'ack'; id: string; message?: string }
  | { type: 'resolve'; id: string }
  | { type: 'reply'; id: string; message: string }
