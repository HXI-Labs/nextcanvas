const CSS = `
/* nextcanvas overlay styles */
#__nc-root {
  position: fixed;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  z-index: 999999;
  pointer-events: none;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}

#__nc-root * {
  box-sizing: border-box;
}

/* ─── FAB (collapsed state) ─── */
.__nc-fab {
  position: fixed;
  bottom: 24px;
  right: 24px;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #fff;
  border: 1px solid #e5e7eb;
  color: #6b7280;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  pointer-events: auto;
  z-index: 999999;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.06);
  transition: all 0.15s;
}

.__nc-fab:hover {
  background: #f9fafb;
  color: #111827;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1), 0 6px 16px rgba(0,0,0,0.08);
}

.__nc-fab-dot {
  position: absolute;
  bottom: 2px;
  right: 2px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid #fff;
}

.__nc-fab-dot-on {
  background: #10b981;
}

.__nc-fab-dot-off {
  background: #d1d5db;
}

.__nc-fab-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  background: #10b981;
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
}

/* ─── Bottom bar (expanded state) ─── */
.__nc-bar {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 4px 4px;
  pointer-events: auto;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.06);
  z-index: 999999;
  user-select: none;
  animation: __nc-bar-in 0.12s ease;
}

@keyframes __nc-bar-in {
  from { opacity: 0; transform: translateX(-50%) translateY(6px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

.__nc-bar-btn {
  padding: 6px 14px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: #6b7280;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.1s;
  white-space: nowrap;
  font-family: inherit;
}

.__nc-bar-btn:hover {
  background: #f3f4f6;
  color: #111827;
}

.__nc-bar-active {
  background: #f3f4f6 !important;
  color: #111827 !important;
  font-weight: 600 !important;
}

.__nc-bar-sep {
  width: 1px;
  height: 18px;
  background: #e5e7eb;
  margin: 0 2px;
  flex-shrink: 0;
}

.__nc-bar-count {
  padding: 5px 14px;
  background: #10b981;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  border-radius: 999px;
  white-space: nowrap;
  margin-left: 2px;
}

/* ─── Hover overlay ─── */
.__nc-hover {
  position: fixed;
  pointer-events: none;
  border: 2px solid #8B8BF5;
  border-radius: 4px;
  background: rgba(139, 139, 245, 0.04);
  transition: all 0.08s ease;
  z-index: 999998;
}

.__nc-tooltip {
  position: fixed;
  background: #fff;
  color: #374151;
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 6px;
  pointer-events: none;
  white-space: nowrap;
  z-index: 999999;
  border: 1px solid #e5e7eb;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  max-width: 400px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.__nc-tooltip-file {
  color: #8B8BF5;
  font-size: 11px;
  margin-left: 6px;
}

/* ─── Select highlight ─── */
.__nc-select-highlight {
  position: fixed;
  pointer-events: none;
  border: 2px solid #10b981;
  border-radius: 4px;
  background: rgba(16, 185, 129, 0.06);
  z-index: 999997;
}

/* ─── Annotation markers ─── */
.__nc-marker {
  position: fixed;
  pointer-events: auto;
  z-index: 999998;
}

.__nc-marker-badge {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
  border: 2px solid #fff;
  box-shadow: 0 1px 4px rgba(0,0,0,0.15);
  transition: transform 0.15s;
}

.__nc-marker-badge:hover {
  transform: scale(1.15);
}

.__nc-marker-pending {
  background: #f59e0b;
}

.__nc-marker-ack {
  background: #f59e0b;
  animation: __nc-pulse 1.5s ease-in-out infinite;
}

.__nc-marker-resolved {
  background: #10b981;
  animation: __nc-resolve 0.5s ease forwards;
}

.__nc-marker-highlight {
  position: fixed;
  pointer-events: none;
  border: 2px dashed rgba(245, 158, 11, 0.4);
  border-radius: 4px;
  z-index: 999996;
}

.__nc-marker-highlight.__nc-resolved {
  border-color: rgba(16, 185, 129, 0.4);
}

@keyframes __nc-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.3); }
  50% { box-shadow: 0 0 0 6px rgba(245, 158, 11, 0); }
}

@keyframes __nc-resolve {
  0% { transform: scale(1); }
  40% { transform: scale(1.2); }
  100% { transform: scale(1); opacity: 0.5; }
}

/* ─── Popover ─── */
.__nc-popover {
  position: fixed;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 14px 14px 12px;
  width: 320px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.08);
  pointer-events: auto;
  z-index: 999999;
  animation: __nc-pop-in 0.1s ease;
}

@keyframes __nc-pop-in {
  from { opacity: 0; transform: scale(0.97); }
  to { opacity: 1; transform: scale(1); }
}

.__nc-popover-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.__nc-popover-component {
  color: #8B8BF5;
  font-size: 13px;
  font-weight: 600;
}

.__nc-popover-file {
  color: #9ca3af;
  font-size: 11px;
  margin-bottom: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.__nc-popover-quote {
  background: #f5f5ff;
  border-left: 3px solid #8B8BF5;
  padding: 8px 12px;
  border-radius: 0 8px 8px 0;
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 10px;
  max-height: 60px;
  overflow: hidden;
}

.__nc-popover-textarea {
  width: 100%;
  min-height: 64px;
  background: #f4f4f6;
  border: none;
  border-radius: 10px;
  color: #111827;
  font-size: 13px;
  padding: 10px 12px;
  resize: none;
  outline: none;
  font-family: inherit;
  line-height: 1.5;
}

.__nc-popover-textarea:focus {
  background: #efeff2;
}

.__nc-popover-textarea::placeholder {
  color: #c4c4cc;
}

.__nc-popover-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}

.__nc-btn {
  padding: 7px 18px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.1s;
  font-family: inherit;
}

.__nc-btn-cancel {
  background: #f4f4f6;
  color: #6b7280;
}

.__nc-btn-cancel:hover {
  background: #ebebef;
  color: #374151;
}

.__nc-btn-primary {
  background: #8B8BF5;
  color: #fff;
}

.__nc-btn-primary:hover {
  background: #7A7AE8;
}

.__nc-btn-primary:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

/* ─── Multi-select ─── */
.__nc-area-select {
  position: fixed;
  border: 2px dashed #8B8BF5;
  background: rgba(139, 139, 245, 0.04);
  pointer-events: none;
  z-index: 999998;
}

.__nc-multi-badge {
  position: fixed;
  background: #8B8BF5;
  color: #fff;
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  pointer-events: none;
  z-index: 999999;
  font-weight: 600;
}

/* ─── Thread ─── */
.__nc-thread {
  position: fixed;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
  width: 320px;
  max-height: 400px;
  overflow-y: auto;
  box-shadow: 0 4px 24px rgba(0,0,0,0.1);
  pointer-events: auto;
  z-index: 999999;
  animation: __nc-pop-in 0.1s ease;
}

.__nc-thread-title {
  font-size: 13px;
  font-weight: 600;
  color: #111827;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.__nc-thread-msg {
  margin-bottom: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.5;
}

.__nc-thread-msg-claude {
  background: #f0f0fe;
  color: #6B6BD4;
}

.__nc-thread-msg-user {
  background: #f9fafb;
  color: #374151;
}

.__nc-thread-input {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.__nc-thread-input input {
  flex: 1;
  background: #fff;
  border: 1.5px solid #e5e7eb;
  border-radius: 999px;
  color: #111827;
  font-size: 13px;
  padding: 8px 10px;
  outline: none;
  font-family: inherit;
}

.__nc-thread-input input:focus {
  border-color: #8B8BF5;
  box-shadow: 0 0 0 2px rgba(139, 139, 245, 0.1);
}

/* ─── Rearrange ─── */
.__nc-rearrange-outline {
  position: fixed;
  border: 2px solid rgba(139, 139, 245, 0.2);
  border-radius: 4px;
  pointer-events: none;
  z-index: 999996;
}

.__nc-rearrange-handle {
  position: fixed;
  width: 22px;
  height: 22px;
  background: #8B8BF5;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  pointer-events: auto;
  z-index: 999998;
  color: #fff;
  font-size: 11px;
}

.__nc-rearrange-handle:active {
  cursor: grabbing;
}

.__nc-drop-line {
  position: fixed;
  height: 2px;
  background: #8B8BF5;
  border-radius: 1px;
  pointer-events: none;
  z-index: 999999;
}

/* ─── Layout mode ─── */
.__nc-layout-panel {
  position: fixed;
  left: 20px;
  top: 50%;
  transform: translateY(-50%);
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
  width: 200px;
  pointer-events: auto;
  box-shadow: 0 4px 24px rgba(0,0,0,0.08);
  z-index: 999999;
}

.__nc-layout-title {
  font-size: 11px;
  font-weight: 600;
  color: #9ca3af;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.__nc-layout-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 7px;
  cursor: pointer;
  color: #6b7280;
  font-size: 13px;
  transition: all 0.1s;
}

.__nc-layout-item:hover {
  background: #f3f4f6;
  color: #111827;
}

.__nc-layout-item.__nc-selected {
  background: #8B8BF5;
  color: #fff;
}

.__nc-layout-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.5;
}

.__nc-layout-block {
  position: fixed;
  border: 2px dashed rgba(139, 139, 245, 0.4);
  background: rgba(139, 139, 245, 0.03);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
  cursor: move;
  z-index: 999997;
}

.__nc-layout-block-label {
  color: #8B8BF5;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 8px;
  background: rgba(139, 139, 245, 0.06);
  border-radius: 4px;
}

.__nc-layout-block-remove {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 18px;
  height: 18px;
  background: #ef4444;
  color: #fff;
  border: none;
  border-radius: 50%;
  font-size: 11px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.__nc-layout-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f3f4f6;
}

.__nc-layout-mode-toggle {
  display: flex;
  background: #f3f4f6;
  border-radius: 7px;
  overflow: hidden;
}

.__nc-layout-mode-btn {
  flex: 1;
  padding: 6px 8px;
  font-size: 11px;
  background: transparent;
  color: #9ca3af;
  border: none;
  cursor: pointer;
  font-family: inherit;
}

.__nc-layout-mode-btn.__nc-active {
  background: #8B8BF5;
  color: #fff;
}

/* ─── Toast ─── */
.__nc-toast {
  position: fixed;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px 16px;
  color: #374151;
  font-size: 13px;
  pointer-events: none;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
  z-index: 999999;
  animation: __nc-toast-in 0.12s ease;
  white-space: nowrap;
}

@keyframes __nc-toast-in {
  from { opacity: 0; transform: translateX(-50%) translateY(4px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}


/* ─── Working bubble ─── */
.__nc-working {
  position: fixed;
  bottom: 72px;
  left: 50%;
  transform: translateX(-50%);
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 10px 16px;
  pointer-events: auto;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  z-index: 999999;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  animation: __nc-toast-in 0.12s ease;
  max-width: 420px;
}

.__nc-working-dots {
  display: flex;
  align-items: center;
  gap: 3px;
  padding-top: 4px;
  flex-shrink: 0;
}

.__nc-working-dots span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #8B8BF5;
  animation: __nc-bounce 1.4s ease-in-out infinite;
}

.__nc-working-dots span:nth-child(2) {
  animation-delay: 0.16s;
}

.__nc-working-dots span:nth-child(3) {
  animation-delay: 0.32s;
}

@keyframes __nc-bounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}

.__nc-working-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.__nc-working-item {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  min-width: 0;
}

.__nc-working-status {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.__nc-working-status-pending {
  background: #fef3c7;
  color: #92400e;
}

.__nc-working-status-acknowledged {
  background: #ede9fe;
  color: #6d28d9;
}

.__nc-working-comment {
  font-size: 13px;
  color: #6b7280;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ─── Fade out for resolved markers ─── */
.__nc-fade-out {
  animation: __nc-fade-out 1s ease 1s forwards;
}

@keyframes __nc-fade-out {
  to { opacity: 0; }
}
`

let injected = false

export function injectStyles() {
  if (injected) return
  injected = true

  const style = document.createElement('style')
  style.id = '__nc-styles'
  style.textContent = CSS
  document.head.appendChild(style)
}
