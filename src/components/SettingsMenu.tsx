import { useEffect, useRef, useState } from 'react'

interface SettingsMenuProps {
  webcamEnabled: boolean
  onWebcamToggle: () => void
  onClearChat: () => void
  genderChatEnabled: boolean
  onGenderChatToggle: () => void
  visionDebug: boolean
  onVisionDebugToggle: () => void
  visionLoading: boolean
  aiChatEnabled: boolean
  onAiChatToggle: () => void
  aiAvailable: boolean
  aiLoading: boolean
  aiProvider: string | null
  highlightAiChat: boolean
  onHighlightAiChatToggle: () => void
}

interface ToggleRowProps {
  label: string
  description?: string
  checked: boolean
  disabled?: boolean
  onChange: () => void
}

function ToggleRow({
  label,
  description,
  checked,
  disabled,
  onChange,
}: ToggleRowProps) {
  return (
    <label
      className={`settings-menu__row${disabled ? ' settings-menu__row--disabled' : ''}`}
    >
      <span className="settings-menu__row-text">
        <span className="settings-menu__row-label">{label}</span>
        {description && (
          <span className="settings-menu__row-desc">{description}</span>
        )}
      </span>
      <input
        type="checkbox"
        className="settings-menu__toggle"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
    </label>
  )
}

export function SettingsMenu({
  webcamEnabled,
  onWebcamToggle,
  onClearChat,
  genderChatEnabled,
  onGenderChatToggle,
  visionDebug,
  onVisionDebugToggle,
  visionLoading,
  aiChatEnabled,
  onAiChatToggle,
  aiAvailable,
  aiLoading,
  aiProvider,
  highlightAiChat,
  onHighlightAiChatToggle,
}: SettingsMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const activeCount = [
    webcamEnabled,
    aiChatEnabled,
    highlightAiChat,
    genderChatEnabled,
    visionDebug,
  ].filter(Boolean).length

  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div className="settings-menu" ref={rootRef}>
      <button
        type="button"
        className={`settings-menu__trigger${open ? ' settings-menu__trigger--open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Stream options"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden>
          <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
        </svg>
        {activeCount > 0 && (
          <span className="settings-menu__badge">{activeCount}</span>
        )}
      </button>

      {open && (
        <div className="settings-menu__panel" role="menu">
          <div className="settings-menu__header">Stream options</div>

          <ToggleRow
            label="Webcam overlay"
            description="Picture-in-picture face cam"
            checked={webcamEnabled}
            onChange={onWebcamToggle}
          />
          <ToggleRow
            label="AI Chat"
            description={
              aiAvailable
                ? `Scene-aware lines via ${aiProvider ?? 'provider'}`
                : 'Requires API server + key'
            }
            checked={aiChatEnabled}
            disabled={!aiAvailable}
            onChange={onAiChatToggle}
          />
          <ToggleRow
            label="Highlight AI Chat"
            description="Glow on AI-generated lines"
            checked={highlightAiChat}
            disabled={!aiChatEnabled}
            onChange={onHighlightAiChatToggle}
          />
          <ToggleRow
            label="Edgy Chat"
            description="Gender-specific face roasts"
            checked={genderChatEnabled}
            onChange={onGenderChatToggle}
          />
          <ToggleRow
            label="Vision Debug"
            description="Show detection boxes"
            checked={visionDebug}
            onChange={onVisionDebugToggle}
          />

          <div className="settings-menu__divider" />

          <button
            type="button"
            className="settings-menu__action"
            role="menuitem"
            onClick={() => {
              onClearChat()
              setOpen(false)
            }}
          >
            Clear chat
          </button>

          {(visionLoading || aiLoading) && (
            <div className="settings-menu__footer">
              {aiLoading && 'AI thinking…'}
              {!aiLoading && visionLoading && 'Loading vision models…'}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
