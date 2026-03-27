import { useState, useEffect, useRef, useCallback } from 'react'
import { sendBatchAnnotations } from './http.js'
import type { PlacementInfo } from '../types.js'

interface LayoutModeProps {
  serverUrl: string
}

const LAYOUT_COMPONENTS = [
  { type: 'navigation', label: 'Navigation', icon: '≡' },
  { type: 'header', label: 'Header', icon: 'H' },
  { type: 'hero', label: 'Hero', icon: '★' },
  { type: 'section', label: 'Section', icon: '§' },
  { type: 'features', label: 'Features', icon: '◉' },
  { type: 'cta', label: 'CTA', icon: '→' },
  { type: 'testimonials', label: 'Testimonials', icon: '❝' },
  { type: 'pricing', label: 'Pricing', icon: '$' },
  { type: 'faq', label: 'FAQ', icon: '?' },
  { type: 'footer', label: 'Footer', icon: '▬' },
]

interface PlacedBlock {
  id: string
  componentType: string
  label: string
  rect: { x: number; y: number; width: number; height: number }
}

export function LayoutMode({ serverUrl }: LayoutModeProps) {
  const [selectedType, setSelectedType] = useState<string | null>(null)
  const [blocks, setBlocks] = useState<PlacedBlock[]>([])
  const [pageMode, setPageMode] = useState<'new-page' | 'add-to-page'>('add-to-page')
  const [pageDescription, setPageDescription] = useState('')
  const [isDrawing, setIsDrawing] = useState(false)
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null)
  const [drawEnd, setDrawEnd] = useState<{ x: number; y: number } | null>(null)

  // Draw blocks on the viewport
  useEffect(() => {
    if (!selectedType) return

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Element
      // Don't intercept clicks on the layout panel itself
      if (target.closest('.__nc-layout-panel') || target.closest('.__nc-layout-block')) return

      e.preventDefault()
      e.stopPropagation()
      setIsDrawing(true)
      setDrawStart({ x: e.clientX, y: e.clientY })
      setDrawEnd({ x: e.clientX, y: e.clientY })
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDrawing) return
      setDrawEnd({ x: e.clientX, y: e.clientY })
    }

    const handleMouseUp = (e: MouseEvent) => {
      if (!isDrawing || !drawStart || !drawEnd) return

      const x = Math.min(drawStart.x, drawEnd.x)
      const y = Math.min(drawStart.y, drawEnd.y)
      const width = Math.abs(drawEnd.x - drawStart.x)
      const height = Math.abs(drawEnd.y - drawStart.y)

      // Only create block if large enough
      if (width > 30 && height > 20) {
        const comp = LAYOUT_COMPONENTS.find((c) => c.type === selectedType)
        const block: PlacedBlock = {
          id: `block-${Date.now()}`,
          componentType: selectedType!,
          label: comp?.label || selectedType!,
          rect: { x, y, width, height },
        }
        setBlocks((prev) => [...prev, block])
      }

      setIsDrawing(false)
      setDrawStart(null)
      setDrawEnd(null)
      setSelectedType(null)
    }

    document.addEventListener('mousedown', handleMouseDown, true)
    document.addEventListener('mousemove', handleMouseMove, true)
    document.addEventListener('mouseup', handleMouseUp, true)

    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true)
      document.removeEventListener('mousemove', handleMouseMove, true)
      document.removeEventListener('mouseup', handleMouseUp, true)
    }
  }, [selectedType, isDrawing, drawStart, drawEnd])

  const handleSend = useCallback(() => {
    if (blocks.length === 0) return

    const batchId = `batch-${Date.now()}`
    const viewport = { width: window.innerWidth, height: window.innerHeight }

    const annotations = blocks.map((block, index) => ({
      element: {
        tag: 'div',
        selector: 'body',
        text: '',
        classes: [],
        styles: {},
        html: '<div></div>',
        source: null,
        url: window.location.href,
        boundingBox: block.rect,
      },
      comment: `Place a ${block.label} component here`,
      kind: 'placement' as const,
      placement: {
        mode: pageMode,
        componentType: block.componentType,
        label: block.label,
        rect: block.rect,
        viewport,
        pageDescription: pageDescription || undefined,
        batchId,
        index,
        total: blocks.length,
      } satisfies PlacementInfo,
    }))

    sendBatchAnnotations(serverUrl, annotations)
    setBlocks([])
    setPageDescription('')
  }, [blocks, pageMode, pageDescription, serverUrl])

  const removeBlock = useCallback((id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id))
  }, [])

  return (
    <>
      {/* Component palette panel */}
      <div className="__nc-layout-panel" data-nc>
        <div className="__nc-layout-title">Layout Components</div>

        {LAYOUT_COMPONENTS.map((comp) => (
          <div
            key={comp.type}
            className={`__nc-layout-item ${selectedType === comp.type ? '__nc-selected' : ''}`}
            onClick={() => setSelectedType(selectedType === comp.type ? null : comp.type)}
          >
            <div className="__nc-layout-icon">{comp.icon}</div>
            <span>{comp.label}</span>
          </div>
        ))}

        <div className="__nc-layout-actions">
          {/* Page mode toggle */}
          <div className="__nc-layout-mode-toggle">
            <button
              className={`__nc-layout-mode-btn ${pageMode === 'add-to-page' ? '__nc-active' : ''}`}
              onClick={() => setPageMode('add-to-page')}
            >
              Add to page
            </button>
            <button
              className={`__nc-layout-mode-btn ${pageMode === 'new-page' ? '__nc-active' : ''}`}
              onClick={() => setPageMode('new-page')}
            >
              New page
            </button>
          </div>

          {pageMode === 'new-page' && (
            <input
              type="text"
              placeholder="Page description..."
              value={pageDescription}
              onChange={(e) => setPageDescription(e.target.value)}
              style={{
                width: '100%',
                background: '#0f0f23',
                border: '1px solid #333',
                borderRadius: 6,
                color: '#e2e8f0',
                fontSize: 12,
                padding: '6px 8px',
                outline: 'none',
              }}
            />
          )}

          <button
            className="__nc-btn __nc-btn-primary"
            style={{ width: '100%' }}
            disabled={blocks.length === 0}
            onClick={handleSend}
          >
            Send {blocks.length > 0 ? `(${blocks.length})` : ''}
          </button>

          {blocks.length > 0 && (
            <button
              className="__nc-btn __nc-btn-cancel"
              style={{ width: '100%', textAlign: 'center' }}
              onClick={() => setBlocks([])}
            >
              Clear blocks
            </button>
          )}
        </div>
      </div>

      {/* Drawing preview */}
      {isDrawing && drawStart && drawEnd && (
        <div
          className="__nc-layout-block"
          style={{
            left: Math.min(drawStart.x, drawEnd.x),
            top: Math.min(drawStart.y, drawEnd.y),
            width: Math.abs(drawEnd.x - drawStart.x),
            height: Math.abs(drawEnd.y - drawStart.y),
            opacity: 0.5,
          }}
        >
          <span className="__nc-layout-block-label">
            {LAYOUT_COMPONENTS.find((c) => c.type === selectedType)?.label}
          </span>
        </div>
      )}

      {/* Placed blocks */}
      {blocks.map((block) => (
        <div
          key={block.id}
          className="__nc-layout-block"
          style={{
            left: block.rect.x,
            top: block.rect.y,
            width: block.rect.width,
            height: block.rect.height,
          }}
          data-nc
        >
          <span className="__nc-layout-block-label">{block.label}</span>
          <button
            className="__nc-layout-block-remove"
            onClick={() => removeBlock(block.id)}
          >
            x
          </button>
        </div>
      ))}
    </>
  )
}
