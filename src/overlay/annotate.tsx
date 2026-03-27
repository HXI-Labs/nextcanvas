import { useEffect, useRef, useState, useCallback } from 'react'
import { isNCElement, getElementInfo, getDisplayName } from './dom.js'
import { getFilePath } from './react-source.js'
import { sendAnnotation } from './http.js'
import { Popover } from './popover.js'
import type { Annotation } from '../types.js'

interface AnnotateModeProps {
  serverUrl: string
  annotations: Annotation[]
  setAnnotations: React.Dispatch<React.SetStateAction<Annotation[]>>
  multiSelectElements: Element[]
  onMultiSelectClear: () => void
  onToast: (message: string) => void
}

export function AnnotateMode({
  serverUrl,
  annotations,
  setAnnotations,
  multiSelectElements,
  onMultiSelectClear,
  onToast,
}: AnnotateModeProps) {
  const [hoveredEl, setHoveredEl] = useState<Element | null>(null)
  const [popoverEl, setPopoverEl] = useState<Element | null>(null)
  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 })
  const [selectedText, setSelectedText] = useState<string | undefined>()
  const hoverRef = useRef<HTMLDivElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)

  // Mouse move handler — show hover overlay
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (popoverEl) return // Don't update hover while popover is open

      const target = document.elementFromPoint(e.clientX, e.clientY)
      if (!target || isNCElement(target)) {
        setHoveredEl(null)
        return
      }

      setHoveredEl(target)

      if (hoverRef.current) {
        const rect = target.getBoundingClientRect()
        hoverRef.current.style.left = `${rect.x}px`
        hoverRef.current.style.top = `${rect.y}px`
        hoverRef.current.style.width = `${rect.width}px`
        hoverRef.current.style.height = `${rect.height}px`
        hoverRef.current.style.display = 'block'
      }

      if (tooltipRef.current) {
        const name = getDisplayName(target)
        const file = getFilePath(target)
        const shortFile = file ? file.split('/').slice(-2).join('/') : ''

        // Only show tooltip if there's meaningful content
        if (name && name !== '<div>' && name !== '<span>' && name !== '<p>') {
          tooltipRef.current.innerHTML = shortFile
            ? `${name} <span class="__nc-tooltip-file">${shortFile}</span>`
            : name
          tooltipRef.current.style.left = `${e.clientX + 12}px`
          tooltipRef.current.style.top = `${e.clientY + 12}px`
          tooltipRef.current.style.display = 'block'
        } else {
          tooltipRef.current.style.display = 'none'
        }
      }
    }

    const handleMouseLeave = () => {
      setHoveredEl(null)
      if (hoverRef.current) hoverRef.current.style.display = 'none'
      if (tooltipRef.current) tooltipRef.current.style.display = 'none'
    }

    document.addEventListener('mousemove', handleMouseMove, true)
    document.addEventListener('mouseleave', handleMouseLeave, true)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove, true)
      document.removeEventListener('mouseleave', handleMouseLeave, true)
    }
  }, [popoverEl])

  // Click handler — open popover
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = document.elementFromPoint(e.clientX, e.clientY)
      if (!target || isNCElement(target)) return

      // Don't intercept if shift is held (multi-select) or alt (area select)
      if (e.shiftKey || e.altKey) return

      e.preventDefault()
      e.stopPropagation()

      // Check for text selection
      const selection = window.getSelection()
      const selText = selection?.toString().trim()

      setSelectedText(selText || undefined)
      setPopoverEl(target)
      setPopoverPos({ x: e.clientX, y: e.clientY })

      // Hide hover
      if (hoverRef.current) hoverRef.current.style.display = 'none'
      if (tooltipRef.current) tooltipRef.current.style.display = 'none'
    }

    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [])

  const handleSubmit = useCallback(
    (comment: string) => {
      const elements =
        multiSelectElements.length > 0 ? multiSelectElements : popoverEl ? [popoverEl] : []

      for (const el of elements) {
        const elementInfo = getElementInfo(el, selectedText)
        sendAnnotation(
          serverUrl,
          {
            element: elementInfo,
            comment,
            kind: 'feedback',
          },
          (result) => {
            if (result.status === 'sent' && result.annotations) {
              setAnnotations((prev) => [...prev, ...result.annotations!])
              onToast('Annotation sent — waiting for Claude...')
            } else if (result.status === 'server-down') {
              onToast('Server not running. Start with: npx nextcanvas-server')
            } else {
              onToast('Failed to send annotation')
            }
          }
        )
      }

      setPopoverEl(null)
      setSelectedText(undefined)
      onMultiSelectClear()
    },
    [serverUrl, popoverEl, selectedText, multiSelectElements, onMultiSelectClear]
  )

  const handleClose = useCallback(() => {
    setPopoverEl(null)
    setSelectedText(undefined)
  }, [])

  const componentName = popoverEl ? getDisplayName(popoverEl) : null
  const filePath = popoverEl ? getFilePath(popoverEl) : null

  return (
    <>
      {/* Hover overlay */}
      <div ref={hoverRef} className="__nc-hover" style={{ display: 'none' }} />

      {/* Tooltip */}
      <div ref={tooltipRef} className="__nc-tooltip" style={{ display: 'none' }} />

      {/* Popover */}
      <Popover
        visible={!!popoverEl}
        position={popoverPos}
        componentName={componentName}
        filePath={filePath}
        selectedText={selectedText}
        onSubmit={handleSubmit}
        onClose={handleClose}
      />
    </>
  )
}
