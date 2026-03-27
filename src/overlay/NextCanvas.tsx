'use client'

import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Toolbar, type Mode } from './toolbar.js'
import { AnnotateMode } from './annotate.js'
import { RearrangeMode } from './rearrange.js'
import { Markers } from './markers.js'
import { ThreadPanel } from './thread.js'
import { useResponsePoller } from './http.js'
import { copyAnnotationsAsMarkdown } from './shortcuts.js'
import { injectStyles } from './styles.js'
import type { Annotation } from '../types.js'

interface NextCanvasProps {
  port?: number
}

export function NextCanvas({ port = 3377 }: NextCanvasProps) {
  const serverUrl = `http://localhost:${port}`

  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null)
  const [active, setActive] = useState(false)
  const [mode, setMode] = useState<Mode>('annotate')
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [activeThread, setActiveThread] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const el = document.createElement('div')
    el.id = '__nc-root'
    el.classList.add('__nc-root')
    el.setAttribute('data-nc', '')
    document.body.appendChild(el)
    injectStyles()
    setPortalContainer(el)
    return () => { el.remove() }
  }, [])

  const showToast = useCallback((message: string) => {
    setToast(message)
    setTimeout(() => setToast(null), 3000)
  }, [])

  const handleThreadOpen = useCallback((id: string) => {
    setActiveThread(id)
  }, [])

  const [serverConnected, setServerConnected] = useState(false)

  const handleServerStatus = useCallback((connected: boolean) => {
    setServerConnected(connected)
    if (!connected) {
      showToast('Claude Code not connected — run: npm run dev:canvas')
    }
  }, [showToast])

  useResponsePoller(serverUrl, annotations, setAnnotations, handleThreadOpen, showToast, handleServerStatus)

  const handleToggle = useCallback(() => setActive((prev) => !prev), [])

  const handleClear = useCallback(() => {
    setAnnotations([])
    showToast('Annotations cleared')
  }, [showToast])

  const handleCopy = useCallback(() => {
    const md = copyAnnotationsAsMarkdown(annotations)
    navigator.clipboard.writeText(md).then(() => showToast('Copied to clipboard'))
  }, [annotations, showToast])

  const handleBadgeClick = useCallback((id: string) => {
    const annotation = annotations.find((a) => a.id === id)
    if (!annotation) return
    if (annotation.thread?.some((m) => m.from === 'claude')) {
      setActiveThread(activeThread === id ? null : id)
    }
  }, [annotations, activeThread])

  const handleThreadReply = useCallback((id: string, message: string) => {
    setAnnotations((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a
        const thread = [...(a.thread || [])]
        thread.push({ from: 'user', text: message, ts: Date.now() })
        return { ...a, thread }
      })
    )
    showToast('Reply sent — waiting for Claude...')
  }, [showToast])

  useEffect(() => {
    const resolved = annotations.filter((a) => a.status === 'resolved')
    if (resolved.length === 0) return
    const timer = setTimeout(() => {
      setAnnotations((prev) => prev.filter((a) => a.status !== 'resolved'))
    }, 2500)
    return () => clearTimeout(timer)
  }, [annotations])

  if (!portalContainer) return null

  const activeAnnotation = activeThread
    ? annotations.find((a) => a.id === activeThread) || null
    : null

  const pendingCount = annotations.filter((a) => a.status !== 'resolved').length
  const workingAnnotations = annotations.filter((a) => a.status === 'acknowledged' || a.status === 'pending')

  return createPortal(
    <>
      <Toolbar
        active={active}
        mode={mode}
        annotationCount={pendingCount}
        connected={serverConnected}
        onToggle={handleToggle}
        onModeChange={setMode}
        onClear={handleClear}
        onCopy={handleCopy}
      />

      {active && mode === 'annotate' && (
        <AnnotateMode
          serverUrl={serverUrl}
          annotations={annotations}
          setAnnotations={setAnnotations}
          multiSelectElements={[]}
          onMultiSelectClear={() => {}}
          onToast={showToast}
        />
      )}

      {active && mode === 'rearrange' && (
        <RearrangeMode serverUrl={serverUrl} />
      )}

      {annotations.length > 0 && (
        <Markers annotations={annotations} onBadgeClick={handleBadgeClick} />
      )}

      <ThreadPanel
        annotation={activeAnnotation}
        serverUrl={serverUrl}
        onClose={() => setActiveThread(null)}
        onReply={handleThreadReply}
      />

      {/* Working bubble — shows when Claude is processing */}
      {workingAnnotations.length > 0 && (
        <div className="__nc-working" data-nc>
          <div className="__nc-working-dots">
            <span />
            <span />
            <span />
          </div>
          <div className="__nc-working-content">
            {workingAnnotations.map((a) => (
              <div key={a.id} className="__nc-working-item" onClick={() => handleBadgeClick(a.id)}>
                <span className={`__nc-working-status __nc-working-status-${a.status}`}>
                  {a.status === 'pending' ? 'Queued' : 'Working'}
                </span>
                <span className="__nc-working-comment">
                  {a.comment.slice(0, 40)}{a.comment.length > 40 ? '...' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {toast && <div className="__nc-toast">{toast}</div>}
    </>,
    portalContainer
  )
}
