export type Mode = 'annotate' | 'rearrange'

interface ToolbarProps {
  active: boolean
  mode: Mode
  annotationCount: number
  connected: boolean
  onToggle: () => void
  onModeChange: (mode: Mode) => void
  onClear: () => void
  onCopy: () => void
}

export function Toolbar({
  active,
  mode,
  annotationCount,
  connected,
  onToggle,
  onModeChange,
  onClear,
  onCopy,
}: ToolbarProps) {
  if (!active) {
    return (
      <button
        className="__nc-fab"
        onClick={onToggle}
        title="Open nextcanvas"
      >
        <span style={{ fontSize: 18, fontWeight: 700, color: '#8B8BF5', lineHeight: 1 }}>c</span>
        <span className={`__nc-fab-dot ${connected ? '__nc-fab-dot-on' : '__nc-fab-dot-off'}`} />
        {annotationCount > 0 && (
          <span className="__nc-fab-badge">{annotationCount}</span>
        )}
      </button>
    )
  }

  return (
    <div className="__nc-bar" data-nc>
      <button
        className={`__nc-bar-btn ${mode === 'annotate' ? '__nc-bar-active' : ''}`}
        onClick={() => onModeChange('annotate')}
      >
        Annotate
      </button>

      <button
        className={`__nc-bar-btn ${mode === 'rearrange' ? '__nc-bar-active' : ''}`}
        onClick={() => onModeChange('rearrange')}
      >
        Rearrange
      </button>

      <div className="__nc-bar-sep" />

      <button className="__nc-bar-btn" onClick={onCopy}>
        Copy
      </button>

      <button className="__nc-bar-btn" onClick={onClear}>
        Clear
      </button>

      <button className="__nc-bar-btn" onClick={onToggle}>
        Close
      </button>

      {annotationCount > 0 && (
        <span className="__nc-bar-count">
          Annotations ({annotationCount})
        </span>
      )}
    </div>
  )
}
