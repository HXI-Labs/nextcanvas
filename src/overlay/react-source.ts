import type { ReactComponent, SourceInfo } from '../types.js'

const SKIP_COMPONENTS = new Set([
  'Suspense',
  'Fragment',
  'StrictMode',
  'Profiler',
  'OuterErrorBoundary',
  'InnerErrorBoundary',
  'ErrorBoundary',
  'ClientRoot',
  'AppRouter',
  'Router',
  'HotReload',
  'ReactDevOverlay',
  'NextCanvas', // Skip ourselves
])

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getReactFiber(el: Element): any | null {
  const key = Object.keys(el).find(
    (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
  )
  return key ? (el as Record<string, unknown>)[key] : null
}

function getSerializableProps(
  props: Record<string, unknown> | null
): Record<string, unknown> | null {
  if (!props || typeof props !== 'object') return null

  const result: Record<string, unknown> = {}
  let hasProps = false

  for (const key of Object.keys(props)) {
    if (key === 'children') continue

    const val = props[key]
    if (val === null || val === undefined) {
      result[key] = val
      hasProps = true
    } else if (['string', 'number', 'boolean'].includes(typeof val)) {
      result[key] = val
      hasProps = true
    } else if (typeof val === 'function') {
      result[key] = '[function]'
      hasProps = true
    } else if (Array.isArray(val)) {
      result[key] = `[Array(${val.length})]`
      hasProps = true
    } else if (typeof val === 'object') {
      result[key] = '[object]'
      hasProps = true
    }
  }

  return hasProps ? result : null
}

export function getReactSource(el: Element): SourceInfo | null {
  let current: Element | null = el

  while (current) {
    const fiber = getReactFiber(current)
    if (fiber) {
      const components: ReactComponent[] = []
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let fiberNode: any = fiber

      while (fiberNode && components.length < 5) {
        const type = fiberNode.type

        // Component fibers have function/class/forwardRef type, not string like 'div'
        if (type && typeof type !== 'string') {
          const name =
            type.displayName ||
            type.name ||
            (type.render?.displayName || type.render?.name) || // forwardRef
            null

          if (name && !SKIP_COMPONENTS.has(name) && !name.startsWith('_')) {
            const debugSource = fiberNode._debugSource
            const file = debugSource?.fileName || null
            const lineNumber = debugSource?.lineNumber || null
            const columnNumber = debugSource?.columnNumber || null
            const props = getSerializableProps(fiberNode.memoizedProps)

            components.push({ name, file, lineNumber, columnNumber, props })
          }
        }

        fiberNode = fiberNode.return
      }

      if (components.length > 0) {
        return { framework: 'react', components }
      }
    }

    current = current.parentElement
  }

  return null
}

export function getComponentName(el: Element): string | null {
  const source = getReactSource(el)
  return source?.components[0]?.name || null
}

export function getFilePath(el: Element): string | null {
  const source = getReactSource(el)
  if (!source) return null

  for (const comp of source.components) {
    if (comp.file) return comp.file
  }
  return null
}
