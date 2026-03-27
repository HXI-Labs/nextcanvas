import type { ElementInfo } from '../types.js'
import { getReactSource } from './react-source.js'

const NC_PREFIX = '__nc'

export function isNCElement(el: Element | null): boolean {
  if (!el) return false
  let current: Element | null = el
  while (current) {
    if (
      current.id?.startsWith(NC_PREFIX) ||
      current.classList?.contains(`${NC_PREFIX}-root`) ||
      (current as HTMLElement).dataset?.nc !== undefined
    ) {
      return true
    }
    current = current.parentElement
  }
  return false
}

export function getSelector(el: Element): string {
  const parts: string[] = []
  let current: Element | null = el

  for (let depth = 0; current && depth < 5; depth++) {
    let part = current.tagName.toLowerCase()
    if (current.id && !current.id.startsWith(NC_PREFIX)) {
      part += `#${current.id}`
      parts.unshift(part)
      break
    }
    if (current.classList.length > 0) {
      const classes = Array.from(current.classList)
        .filter((c) => !c.startsWith(NC_PREFIX))
        .slice(0, 3)
      if (classes.length > 0) {
        part += '.' + classes.join('.')
      }
    }
    parts.unshift(part)
    current = current.parentElement
  }

  return parts.join(' > ')
}

export function getAccessibility(
  el: Element
): Record<string, string> | null {
  const attrs: Record<string, string> = {}
  const keys = ['role', 'aria-label', 'aria-labelledby', 'aria-describedby', 'alt', 'title', 'placeholder']

  for (const key of keys) {
    const val = el.getAttribute(key)
    if (val) attrs[key] = val
  }

  return Object.keys(attrs).length > 0 ? attrs : null
}

export function getNearbyText(el: Element): string | null {
  const texts: string[] = []

  const prev = el.previousElementSibling
  if (prev) {
    const t = prev.textContent?.trim().slice(0, 100)
    if (t) texts.push(`[before] ${t}`)
  }

  const next = el.nextElementSibling
  if (next) {
    const t = next.textContent?.trim().slice(0, 100)
    if (t) texts.push(`[after] ${t}`)
  }

  return texts.length > 0 ? texts.join(' | ') : null
}

function getKeyStyles(el: Element): Record<string, string> {
  const computed = window.getComputedStyle(el)
  const keys = [
    'color',
    'backgroundColor',
    'fontSize',
    'fontWeight',
    'fontFamily',
    'padding',
    'margin',
    'border',
    'borderRadius',
    'display',
    'position',
    'width',
    'height',
    'gap',
    'flexDirection',
    'justifyContent',
    'alignItems',
  ]

  const styles: Record<string, string> = {}
  for (const key of keys) {
    const val = computed.getPropertyValue(
      key.replace(/([A-Z])/g, '-$1').toLowerCase()
    )
    if (val && val !== 'none' && val !== 'normal' && val !== 'auto' && val !== '0px') {
      styles[key] = val
    }
  }
  return styles
}

export function getElementInfo(
  el: Element,
  selectedText?: string
): ElementInfo {
  const rect = el.getBoundingClientRect()

  return {
    tag: el.tagName.toLowerCase(),
    selector: getSelector(el),
    text: (el.textContent || '').trim().slice(0, 300),
    classes: Array.from(el.classList).filter((c) => !c.startsWith(NC_PREFIX)),
    styles: getKeyStyles(el),
    html: el.outerHTML.slice(0, 1000),
    source: getReactSource(el),
    url: window.location.href,
    boundingBox: {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    },
    accessibility: getAccessibility(el),
    nearbyText: getNearbyText(el),
    selectedText,
  }
}

export function getDisplayName(el: Element): string {
  const source = getReactSource(el)
  if (source?.components[0]?.name) {
    return `<${source.components[0].name}>`
  }

  const tag = el.tagName.toLowerCase()
  const classes = Array.from(el.classList)
    .filter((c) => !c.startsWith(NC_PREFIX))
    .slice(0, 2)
    .join('.')

  return classes ? `<${tag}.${classes}>` : `<${tag}>`
}
