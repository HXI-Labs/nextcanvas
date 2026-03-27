import { useState, useEffect, useRef } from 'react'

interface PopoverProps {
  visible: boolean
  position: { x: number; y: number }
  componentName: string | null
  filePath: string | null
  selectedText?: string
  onSubmit: (comment: string) => void
  onClose: () => void
}

export function Popover({
  visible,
  position,
  componentName,
  filePath,
  selectedText,
  onSubmit,
  onClose,
}: PopoverProps) {
  const [comment, setComment] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (visible) {
      setComment('')
      // Small delay to avoid the click event that opened the popover
      setTimeout(() => textareaRef.current?.focus(), 50)
    }
  }, [visible])

  useEffect(() => {
    if (!visible) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('keydown', handleEsc, true)
    return () => document.removeEventListener('keydown', handleEsc, true)
  }, [visible, onClose])

  if (!visible) return null

  // Position the popover near the click, keeping it on screen
  const style: React.CSSProperties = {
    left: Math.min(position.x, window.innerWidth - 360),
    top: Math.min(position.y + 10, window.innerHeight - 300),
  }

  const shortFile = filePath
    ? filePath.split('/').slice(-3).join('/')
    : null

  return (
    <div className="__nc-popover" style={style} data-nc>
      <div className="__nc-popover-header">
        {componentName && (
          <span className="__nc-popover-component">{componentName}</span>
        )}
      </div>

      {shortFile && (
        <div className="__nc-popover-file" title={filePath || undefined}>
          {shortFile}
        </div>
      )}

      {selectedText && (
        <div className="__nc-popover-quote">
          &ldquo;{selectedText.slice(0, 150)}&rdquo;
        </div>
      )}

      <textarea
        ref={textareaRef}
        className="__nc-popover-textarea"
        placeholder="Describe the change you want..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            if (comment.trim()) onSubmit(comment.trim())
          }
        }}
      />

      <div className="__nc-popover-actions">
        <button className="__nc-btn __nc-btn-cancel" onClick={onClose}>
          Cancel
        </button>
        <button
          className="__nc-btn __nc-btn-primary"
          disabled={!comment.trim()}
          onClick={() => {
            if (comment.trim()) onSubmit(comment.trim())
          }}
        >
          Send
        </button>
      </div>
    </div>
  )
}
