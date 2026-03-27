import { useEffect, useRef, useState, useCallback } from 'react'
import { isNCElement } from './dom.js'

interface MultiSelectProps {
  active: boolean
  elements: Element[]
  setElements: React.Dispatch<React.SetStateAction<Element[]>>
}

export function MultiSelect({ active, elements, setElements }: MultiSelectProps) {
  const [areaStart, setAreaStart] = useState<{ x: number; y: number } | null>(null)
  const [areaEnd, setAreaEnd] = useState<{ x: number; y: number } | null>(null)
  const areaRef = useRef<HTMLDivElement>(null)
  const badgesRef = useRef<HTMLDivElement>(null)

  // Shift+click to toggle individual element
  useEffect(() => {
    if (!active) return

    const handleClick = (e: MouseEvent) => {
      if (!e.shiftKey) return

      const target = document.elementFromPoint(e.clientX, e.clientY)
      if (!target || isNCElement(target)) return

      e.preventDefault()
      e.stopPropagation()

      setElements((prev) => {
        const idx = prev.indexOf(target)
        if (idx >= 0) {
          return prev.filter((_, i) => i !== idx)
        }
        return [...prev, target]
      })
    }

    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [active, setElements])

  // Alt+drag to area select
  useEffect(() => {
    if (!active) return

    const handleMouseDown = (e: MouseEvent) => {
      if (!e.altKey) return
      e.preventDefault()
      setAreaStart({ x: e.clientX, y: e.clientY })
      setAreaEnd({ x: e.clientX, y: e.clientY })
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!areaStart) return
      setAreaEnd({ x: e.clientX, y: e.clientY })
    }

    const handleMouseUp = () => {
      if (!areaStart || !areaEnd) return

      // Find all elements within the selection rectangle
      const left = Math.min(areaStart.x, areaEnd.x)
      const top = Math.min(areaStart.y, areaEnd.y)
      const right = Math.max(areaStart.x, areaEnd.x)
      const bottom = Math.max(areaStart.y, areaEnd.y)

      // Only select if area is large enough
      if (right - left > 10 && bottom - top > 10) {
        const allElements = document.querySelectorAll('*')
        const selected: Element[] = []

        allElements.forEach((el) => {
          if (isNCElement(el)) return
          const rect = el.getBoundingClientRect()
          if (
            rect.width > 0 &&
            rect.height > 0 &&
            rect.left >= left &&
            rect.top >= top &&
            rect.right <= right &&
            rect.bottom <= bottom
          ) {
            // Don't select elements whose parent is already selected
            const parentSelected = selected.some((s) => s.contains(el) && s !== el)
            if (!parentSelected) {
              // Remove children of this element from selected
              const filtered = selected.filter((s) => !el.contains(s) || el === s)
              filtered.push(el)
              selected.length = 0
              selected.push(...filtered)
            }
          }
        })

        if (selected.length > 0) {
          setElements((prev) => [...new Set([...prev, ...selected])])
        }
      }

      setAreaStart(null)
      setAreaEnd(null)
    }

    document.addEventListener('mousedown', handleMouseDown, true)
    document.addEventListener('mousemove', handleMouseMove, true)
    document.addEventListener('mouseup', handleMouseUp, true)

    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true)
      document.removeEventListener('mousemove', handleMouseMove, true)
      document.removeEventListener('mouseup', handleMouseUp, true)
    }
  }, [active, areaStart, areaEnd, setElements])

  // Render selection highlights and area select box
  return (
    <>
      {/* Area select rectangle */}
      {areaStart && areaEnd && (
        <div
          ref={areaRef}
          className="__nc-area-select"
          style={{
            left: Math.min(areaStart.x, areaEnd.x),
            top: Math.min(areaStart.y, areaEnd.y),
            width: Math.abs(areaEnd.x - areaStart.x),
            height: Math.abs(areaEnd.y - areaStart.y),
          }}
        />
      )}

      {/* Selected element highlights */}
      <div ref={badgesRef}>
        {elements.map((el, i) => {
          const rect = el.getBoundingClientRect()
          return (
            <div key={i}>
              <div
                className="__nc-select-highlight"
                style={{
                  left: rect.x,
                  top: rect.y,
                  width: rect.width,
                  height: rect.height,
                }}
              />
              <div
                className="__nc-multi-badge"
                style={{
                  left: rect.x + rect.width - 16,
                  top: rect.y - 8,
                }}
              >
                {i + 1}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
