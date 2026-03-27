import { useEffect, useState, useCallback } from 'react'
import type { Annotation } from '../types.js'

interface MarkersProps {
  annotations: Annotation[]
  onBadgeClick: (id: string) => void
}

interface MarkerPosition {
  id: string
  x: number
  y: number
  width: number
  height: number
}

export function Markers({ annotations, onBadgeClick }: MarkersProps) {
  const [positions, setPositions] = useState<Map<string, MarkerPosition>>(
    new Map()
  )

  const updatePositions = useCallback(() => {
    const newPositions = new Map<string, MarkerPosition>()

    for (const annotation of annotations) {
      // Try to find the element by selector
      try {
        const el = document.querySelector(annotation.element.selector)
        if (el) {
          const rect = el.getBoundingClientRect()
          newPositions.set(annotation.id, {
            id: annotation.id,
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          })
        } else if (annotation.element.boundingBox) {
          // Fallback to stored bounding box
          newPositions.set(annotation.id, {
            id: annotation.id,
            ...annotation.element.boundingBox,
          })
        }
      } catch {
        // Invalid selector, use stored bounding box
        if (annotation.element.boundingBox) {
          newPositions.set(annotation.id, {
            id: annotation.id,
            ...annotation.element.boundingBox,
          })
        }
      }
    }

    setPositions(newPositions)
  }, [annotations])

  useEffect(() => {
    updatePositions()

    window.addEventListener('scroll', updatePositions, true)
    window.addEventListener('resize', updatePositions)

    const observer = new MutationObserver(updatePositions)
    observer.observe(document.body, { childList: true, subtree: true })

    return () => {
      window.removeEventListener('scroll', updatePositions, true)
      window.removeEventListener('resize', updatePositions)
      observer.disconnect()
    }
  }, [updatePositions])

  return (
    <>
      {annotations.map((annotation, index) => {
        const pos = positions.get(annotation.id)
        if (!pos) return null

        const isResolved = annotation.status === 'resolved'
        const isAck = annotation.status === 'acknowledged'
        const hasThread =
          annotation.thread && annotation.thread.some((m) => m.from === 'claude')

        const badgeClass = isResolved
          ? '__nc-marker-resolved'
          : isAck
            ? '__nc-marker-ack'
            : '__nc-marker-pending'

        return (
          <div key={annotation.id} className={isResolved ? '__nc-fade-out' : ''}>
            {/* Highlight outline */}
            <div
              className={`__nc-marker-highlight ${isResolved ? '__nc-resolved' : ''}`}
              style={{
                left: pos.x - 2,
                top: pos.y - 2,
                width: pos.width + 4,
                height: pos.height + 4,
              }}
            />

            {/* Badge */}
            <div
              className="__nc-marker"
              style={{
                left: pos.x + pos.width - 8,
                top: pos.y - 12,
              }}
            >
              <div
                className={`__nc-marker-badge ${badgeClass}`}
                onClick={() => onBadgeClick(annotation.id)}
                title={annotation.comment}
              >
                {isResolved ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : hasThread ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
            </div>
          </div>
        )
      })}
    </>
  )
}
