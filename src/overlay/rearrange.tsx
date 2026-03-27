import { useEffect, useRef, useState, useCallback } from 'react'
import { isNCElement, getElementInfo, getSelector } from './dom.js'
import { sendAnnotation } from './http.js'

interface RearrangeModeProps {
  serverUrl: string
}

interface DragState {
  el: Element
  fromIndex: number
  parent: Element
  startY: number
  clone: HTMLElement | null
}

export function RearrangeMode({ serverUrl }: RearrangeModeProps) {
  const [outlines, setOutlines] = useState<
    { el: Element; rect: DOMRect; children: Element[] }[]
  >([])
  const [hoveredChild, setHoveredChild] = useState<Element | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [dropParent, setDropParent] = useState<Element | null>(null)
  const dragRef = useRef<DragState | null>(null)

  // Find flex/grid containers and outline them
  useEffect(() => {
    const containers: { el: Element; rect: DOMRect; children: Element[] }[] = []
    const allElements = document.querySelectorAll('*')

    allElements.forEach((el) => {
      if (isNCElement(el)) return
      const style = window.getComputedStyle(el)
      const display = style.display

      if (
        (display === 'flex' || display === 'grid' || display === 'inline-flex' || display === 'inline-grid') &&
        el.children.length > 1
      ) {
        const rect = el.getBoundingClientRect()
        if (rect.width > 50 && rect.height > 50) {
          const children = Array.from(el.children).filter(
            (c) => !isNCElement(c) && c.getBoundingClientRect().width > 0
          )
          if (children.length > 1) {
            containers.push({ el, rect, children })
          }
        }
      }
    })

    setOutlines(containers)
  }, [])

  // Drag handlers
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Element
      if (isNCElement(target) && !target.classList.contains('__nc-rearrange-handle')) return
      if (!target.classList.contains('__nc-rearrange-handle')) return

      const childIndex = parseInt(target.getAttribute('data-child-index') || '-1')
      const containerIndex = parseInt(target.getAttribute('data-container-index') || '-1')

      if (childIndex < 0 || containerIndex < 0) return

      const container = outlines[containerIndex]
      if (!container) return

      const child = container.children[childIndex]
      if (!child) return

      e.preventDefault()
      e.stopPropagation()

      // Create a visual clone for dragging
      const clone = child.cloneNode(true) as HTMLElement
      clone.style.position = 'fixed'
      clone.style.opacity = '0.7'
      clone.style.pointerEvents = 'none'
      clone.style.zIndex = '999999'
      clone.style.transition = 'none'
      const rect = child.getBoundingClientRect()
      clone.style.width = `${rect.width}px`
      clone.style.height = `${rect.height}px`
      clone.style.left = `${rect.x}px`
      clone.style.top = `${rect.y}px`
      document.body.appendChild(clone)

      dragRef.current = {
        el: child,
        fromIndex: childIndex,
        parent: container.el,
        startY: e.clientY,
        clone,
      }

      setDropParent(container.el)
    }

    const handleMouseMove = (e: MouseEvent) => {
      const drag = dragRef.current
      if (!drag || !drag.clone) return

      const deltaY = e.clientY - drag.startY
      const rect = drag.el.getBoundingClientRect()
      drag.clone.style.top = `${rect.y + deltaY}px`

      // Find drop position
      const container = outlines.find((o) => o.el === drag.parent)
      if (!container) return

      let newIndex = drag.fromIndex
      for (let i = 0; i < container.children.length; i++) {
        const childRect = container.children[i].getBoundingClientRect()
        const midY = childRect.y + childRect.height / 2
        if (e.clientY < midY) {
          newIndex = i
          break
        }
        newIndex = i + 1
      }

      setDropIndex(newIndex)
    }

    const handleMouseUp = () => {
      const drag = dragRef.current
      if (!drag) return

      if (drag.clone) {
        drag.clone.remove()
      }

      if (dropIndex !== null && dropIndex !== drag.fromIndex) {
        const container = outlines.find((o) => o.el === drag.parent)
        if (container) {
          const elementInfo = getElementInfo(drag.el)
          const childSelectors = container.children.map((c) => getSelector(c))

          sendAnnotation(serverUrl, {
            element: elementInfo,
            comment: `Rearrange: move item from position ${drag.fromIndex + 1} to position ${dropIndex + 1}`,
            kind: 'rearrange',
            rearrange: {
              fromIndex: drag.fromIndex,
              toIndex: dropIndex,
              parentSelector: getSelector(container.el),
              children: childSelectors,
            },
          })
        }
      }

      dragRef.current = null
      setDropIndex(null)
      setDropParent(null)
    }

    document.addEventListener('mousedown', handleMouseDown, true)
    document.addEventListener('mousemove', handleMouseMove, true)
    document.addEventListener('mouseup', handleMouseUp, true)

    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true)
      document.removeEventListener('mousemove', handleMouseMove, true)
      document.removeEventListener('mouseup', handleMouseUp, true)
    }
  }, [outlines, dropIndex, serverUrl])

  return (
    <>
      {/* Container outlines */}
      {outlines.map((container, ci) => (
        <div key={ci}>
          <div
            className="__nc-rearrange-outline"
            style={{
              left: container.rect.x,
              top: container.rect.y,
              width: container.rect.width,
              height: container.rect.height,
            }}
          />

          {/* Drag handles for each child */}
          {container.children.map((child, i) => {
            const rect = child.getBoundingClientRect()
            return (
              <div
                key={i}
                className="__nc-rearrange-handle"
                data-container-index={ci}
                data-child-index={i}
                data-nc
                style={{
                  left: rect.x - 12,
                  top: rect.y + rect.height / 2 - 12,
                }}
              >
                ⠿
              </div>
            )
          })}
        </div>
      ))}

      {/* Drop line indicator */}
      {dropIndex !== null && dropParent && (() => {
        const container = outlines.find((o) => o.el === dropParent)
        if (!container) return null

        let lineY: number
        if (dropIndex >= container.children.length) {
          const lastRect = container.children[container.children.length - 1].getBoundingClientRect()
          lineY = lastRect.bottom + 2
        } else {
          const targetRect = container.children[dropIndex].getBoundingClientRect()
          lineY = targetRect.top - 2
        }

        return (
          <div
            className="__nc-drop-line"
            style={{
              left: container.rect.x,
              top: lineY,
              width: container.rect.width,
            }}
          />
        )
      })()}
    </>
  )
}
