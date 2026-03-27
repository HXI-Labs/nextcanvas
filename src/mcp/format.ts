import type { Annotation } from '../types.js'

export function formatAnnotation(a: Annotation): string {
  const lines: string[] = []

  lines.push(`Annotation [${a.id}] (${a.status})`)
  if (a.comment) lines.push(`Comment: "${a.comment}"`)
  if (a.intent) lines.push(`Intent: ${a.intent}`)
  lines.push(`Kind: ${a.kind || 'feedback'}`)

  const el = a.element
  if (el.url) lines.push(`Page: ${el.url}`)
  lines.push(`Element: <${el.tag}> "${el.selector}"`)
  if (el.text) lines.push(`Text: "${el.text.slice(0, 200)}"`)
  if (el.selectedText) lines.push(`Selected text: "${el.selectedText}"`)

  // React source info
  if (el.source && el.source.components.length > 0) {
    const primary = el.source.components[0]
    lines.push(`Component: <${primary.name}>`)
    if (primary.file) {
      lines.push(`File: ${primary.file}`)
      if (primary.lineNumber) {
        lines.push(`Line: ${primary.lineNumber}${primary.columnNumber ? `, Column: ${primary.columnNumber}` : ''}`)
      }
    }
    if (primary.props && Object.keys(primary.props).length > 0) {
      lines.push(`Props: ${JSON.stringify(primary.props)}`)
    }

    if (el.source.components.length > 1) {
      const chain = el.source.components.map((c) => c.name).join(' > ')
      lines.push(`Parent chain: ${chain}`)
    }
  }

  // Accessibility
  if (el.accessibility && Object.keys(el.accessibility).length > 0) {
    lines.push(`Accessibility: ${JSON.stringify(el.accessibility)}`)
  }

  // Bounding box
  if (el.boundingBox) {
    const b = el.boundingBox
    lines.push(`Position: ${Math.round(b.x)},${Math.round(b.y)} (${Math.round(b.width)}x${Math.round(b.height)})`)
  }

  // HTML snippet
  if (el.html) {
    const html = el.html.length > 500 ? el.html.slice(0, 500) + '...' : el.html
    lines.push(`HTML: ${html}`)
  }

  // Key styles
  if (el.styles && Object.keys(el.styles).length > 0) {
    lines.push(`Styles: ${JSON.stringify(el.styles)}`)
  }

  // Nearby text for context
  if (el.nearbyText) {
    lines.push(`Nearby text: "${el.nearbyText.slice(0, 200)}"`)
  }

  // Rearrange info
  if (a.rearrange) {
    lines.push(`\nRearrange:`)
    lines.push(`  From index: ${a.rearrange.fromIndex}`)
    lines.push(`  To index: ${a.rearrange.toIndex}`)
    lines.push(`  Parent: ${a.rearrange.parentSelector}`)
    lines.push(`  Children: ${a.rearrange.children.join(', ')}`)
  }

  // Placement info (layout mode)
  if (a.placement) {
    lines.push(`\nPlacement:`)
    lines.push(`  Mode: ${a.placement.mode}`)
    lines.push(`  Component type: ${a.placement.componentType}`)
    lines.push(`  Label: ${a.placement.label}`)
    lines.push(`  Position: ${JSON.stringify(a.placement.rect)}`)
    lines.push(`  Viewport: ${JSON.stringify(a.placement.viewport)}`)
    if (a.placement.pageDescription) {
      lines.push(`  Page description: ${a.placement.pageDescription}`)
    }
    lines.push(`  Batch: ${a.placement.index + 1} of ${a.placement.total} (${a.placement.batchId})`)
  }

  // Thread
  if (a.thread && a.thread.length > 0) {
    lines.push(`\nThread (${a.thread.length} messages):`)
    for (const msg of a.thread) {
      lines.push(`  [${msg.from}] ${msg.text}`)
    }
  }

  return lines.join('\n')
}

export function formatAnnotationList(annotations: Annotation[]): string {
  if (annotations.length === 0) return 'No annotations.'

  return annotations
    .map((a) => {
      const comp = a.element.source?.components[0]
      const loc = comp?.file ? ` (${comp.file}:${comp.lineNumber || '?'})` : ''
      return `[${a.id}] (${a.status}) "${a.comment}"${loc}`
    })
    .join('\n')
}
