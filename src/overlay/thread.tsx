import { useState, useEffect, useRef } from 'react'
import { sendThreadReply } from './http.js'
import type { Annotation } from '../types.js'

interface ThreadPanelProps {
  annotation: Annotation | null
  serverUrl: string
  onClose: () => void
  onReply: (id: string, message: string) => void
}

export function ThreadPanel({ annotation, serverUrl, onClose, onReply }: ThreadPanelProps) {
  const [reply, setReply] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (annotation) {
      setReply('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [annotation])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [annotation?.thread?.length])

  if (!annotation) return null

  const thread = annotation.thread || []
  const hasClaudeMessage = thread.some((m) => m.from === 'claude')

  if (!hasClaudeMessage) return null

  // Position near the annotation's bounding box
  const bb = annotation.element.boundingBox
  const style: React.CSSProperties = bb
    ? {
        left: Math.min(bb.x + bb.width + 10, window.innerWidth - 340),
        top: Math.min(bb.y, window.innerHeight - 420),
      }
    : { right: 80, top: 100 }

  const handleSend = () => {
    if (!reply.trim()) return
    const text = reply.trim()
    sendThreadReply(serverUrl, annotation.id, text)
    onReply(annotation.id, text)
    setReply('')
  }

  return (
    <div className="__nc-thread" style={style} data-nc>
      <div className="__nc-thread-title">
        <span>Thread — {annotation.comment.slice(0, 30)}{annotation.comment.length > 30 ? '...' : ''}</span>
        <button
          className="__nc-btn __nc-btn-cancel"
          onClick={onClose}
          style={{ padding: '0 4px', fontSize: 16, lineHeight: 1 }}
        >
          &times;
        </button>
      </div>

      <div ref={scrollRef} style={{ maxHeight: 280, overflowY: 'auto' }}>
        {thread.map((msg, i) => (
          <div
            key={i}
            className={`__nc-thread-msg ${msg.from === 'claude' ? '__nc-thread-msg-claude' : '__nc-thread-msg-user'}`}
          >
            <strong style={{ fontSize: 11, opacity: 0.7 }}>
              {msg.from === 'claude' ? 'Claude' : 'You'}
            </strong>
            <div>{msg.text}</div>
          </div>
        ))}
      </div>

      <div className="__nc-thread-input">
        <input
          ref={inputRef}
          type="text"
          value={reply}
          placeholder="Reply..."
          onChange={(e) => setReply(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend()
            if (e.key === 'Escape') onClose()
          }}
        />
        <button
          className="__nc-btn __nc-btn-primary"
          onClick={handleSend}
          disabled={!reply.trim()}
        >
          Send
        </button>
      </div>
    </div>
  )
}
