import { useEffect, useState } from 'react'
import { CloseIcon } from './AdminIcons'

const SWATCH_MAP = {
  ivory: '#f6f2ea',
  white: '#ffffff',
  cream: '#f3eadc',
  sand: '#cbbba3',
  beige: '#d9cbb5',
  black: '#191716',
  noir: '#191716',
  charcoal: '#363638',
  grey: '#8e8e93',
  gray: '#8e8e93',
  navy: '#1e324d',
  blue: '#5d82a8',
  sky: '#9ebce0',
  rose: '#9d4358',
  pink: '#d88c9a',
  red: '#b91c1c',
  burgundy: '#6e2234',
  maroon: '#6e2234',
  olive: '#5c6648',
  green: '#2d6a4f',
  sage: '#87986a',
  camel: '#b6895b',
  brown: '#7f5539',
  gold: '#c8a97e',
  yellow: '#eab308',
}

export function resolveColorHex(name) {
  const clean = String(name || '').trim().toLowerCase()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(clean)) return clean
  for (const [key, hex] of Object.entries(SWATCH_MAP)) {
    if (clean.includes(key)) return hex
  }
  return ''
}

export function SwitchToggle({ checked, onChange, label, hint, id, disabled = false }) {
  return (
    <label className={`admin-switch-row ${disabled ? 'is-disabled' : ''}`} htmlFor={id}>
      <span className="admin-switch-copy">
        <span className="admin-switch-label">{label}</span>
        {hint && <span className="admin-switch-hint">{hint}</span>}
      </span>
      <span className="admin-switch-control">
        <input
          id={id}
          type="checkbox"
          checked={Boolean(checked)}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="admin-switch-track" aria-hidden="true">
          <span className="admin-switch-thumb" />
        </span>
      </span>
    </label>
  )
}

export function AlertBanner({ type = 'error', message, onDismiss }) {
  if (!message) return null
  return (
    <div className={`admin-alert ${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <div className="admin-alert-body">{message}</div>
      {onDismiss && (
        <button
          type="button"
          className="admin-alert-close"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <CloseIcon width={15} height={15} />
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="admin-empty">
      {icon && <div className="admin-empty-icon">{icon}</div>}
      <h3>{title}</h3>
      {description && <p className="muted">{description}</p>}
      {action && <div className="admin-empty-action">{action}</div>}
    </div>
  )
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary', // 'primary' | 'danger'
  busy = false,
  inputConfig = null, // { label, placeholder, defaultValue, required }
  onConfirm,
  onClose,
}) {
  const [inputVal, setInputVal] = useState('')

  useEffect(() => {
    if (open) {
      setInputVal(inputConfig?.defaultValue ?? '')
    }
  }, [open, inputConfig?.defaultValue])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onClose])

  if (!open) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (inputConfig?.required && !inputVal.trim()) return
    onConfirm(inputConfig ? inputVal : undefined)
  }

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <form className="admin-modal admin-modal-sm" onSubmit={handleSubmit}>
        <div className="admin-modal-head">
          <div>
            <h3 id="admin-confirm-title">{title}</h3>
          </div>
          <button
            type="button"
            className="admin-icon-btn"
            disabled={busy}
            onClick={onClose}
            aria-label="Close dialog"
          >
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        <div className="admin-modal-body">
          {message && <p className="admin-confirm-msg">{message}</p>}
          {inputConfig && (
            <div className="admin-field">
              {inputConfig.label && <label htmlFor="admin-confirm-input">{inputConfig.label}</label>}
              <input
                id="admin-confirm-input"
                className="admin-input"
                autoFocus
                placeholder={inputConfig.placeholder || ''}
                required={Boolean(inputConfig.required)}
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="admin-modal-foot">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            disabled={busy}
            onClick={onClose}
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            className={`admin-btn ${tone === 'danger' ? 'admin-btn-danger-solid' : ''}`}
            disabled={busy || (inputConfig?.required && !inputVal.trim())}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
