import { useEffect } from 'react'
import type { Annotation } from '../types.js'

interface ShortcutOptions {
  active: boolean
  annotations: Annotation[]
  onToggle: () => void
  onClear: () => void
  onCopy: () => void
  onPauseAnimations: () => void
}

export function useKeyboardShortcuts({
  active,
  annotations,
  onToggle,
  onClear,
  onCopy,
  onPauseAnimations,
}: ShortcutOptions) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if typing in an input
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return
      }

      // Alt+S — toggle overlay
      if (e.altKey && e.key === 's') {
        e.preventDefault()
        onToggle()
        return
      }

      if (!active) return

      switch (e.key.toLowerCase()) {
        case 'p':
          e.preventDefault()
          onPauseAnimations()
          break
        case 'c':
          e.preventDefault()
          onCopy()
          break
        case 'x':
          e.preventDefault()
          onClear()
          break
        case 'escape':
          e.preventDefault()
          onToggle()
          break
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [active, annotations, onToggle, onClear, onCopy, onPauseAnimations])
}

export function copyAnnotationsAsMarkdown(annotations: Annotation[]): string {
  const lines: string[] = ['# Annotations\n']

  for (const a of annotations) {
    const comp = a.element.source?.components[0]
    lines.push(`## [${a.id}] ${a.status}`)
    lines.push(`**Comment:** ${a.comment}`)
    if (comp?.name) lines.push(`**Component:** \`<${comp.name}>\``)
    if (comp?.file) lines.push(`**File:** \`${comp.file}:${comp.lineNumber || '?'}\``)
    lines.push(`**Element:** \`${a.element.selector}\``)
    if (a.element.selectedText) lines.push(`**Selected text:** "${a.element.selectedText}"`)
    lines.push('')
  }

  return lines.join('\n')
}

export function pauseAllAnimations() {
  const style = document.getElementById('__nc-pause-animations')
  if (style) {
    style.remove()
  } else {
    const el = document.createElement('style')
    el.id = '__nc-pause-animations'
    el.textContent = `*, *::before, *::after {
      animation-play-state: paused !important;
      transition: none !important;
    }`
    document.head.appendChild(el)
  }
}
