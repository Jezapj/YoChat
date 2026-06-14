interface ControlBarProps {
  webcamEnabled: boolean
  onWebcamToggle: () => void
  onClearChat: () => void
  isLive: boolean
  genderChatEnabled: boolean
  onGenderChatToggle: () => void
  visionDebug: boolean
  onVisionDebugToggle: () => void
  visionLoading: boolean
}

export function ControlBar({
  webcamEnabled,
  onWebcamToggle,
  onClearChat,
  isLive,
  genderChatEnabled,
  onGenderChatToggle,
  visionDebug,
  onVisionDebugToggle,
  visionLoading,
}: ControlBarProps) {
  return (
    <header className="control-bar">
      <div className="control-bar__brand">
        <span className="brand-logo">YoChat</span>
        <span className="brand-tag">Live Reaction Chat</span>
      </div>

      <div className="control-bar__actions">
        <button
          type="button"
          className={`btn btn--sm${webcamEnabled ? ' btn--active' : ' btn--ghost'}`}
          onClick={onWebcamToggle}
          title="Toggle webcam picture-in-picture"
        >
          Webcam {webcamEnabled ? 'On' : 'Off'}
        </button>
        <button
          type="button"
          className={`btn btn--sm${genderChatEnabled ? ' btn--active' : ' btn--ghost'}`}
          onClick={onGenderChatToggle}
          title="Use gender-specific face roasts when confidence is high (falls back to neutral)"
        >
          Edgy Chat
        </button>
        <button
          type="button"
          className={`btn btn--sm${visionDebug ? ' btn--active' : ' btn--ghost'}`}
          onClick={onVisionDebugToggle}
          title="Show face detection overlay"
        >
          Vision Debug
        </button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={onClearChat}>
          Clear Chat
        </button>
        {visionLoading && (
          <div className="status-indicator status-indicator--muted">
            Loading vision…
          </div>
        )}
        {isLive && !visionLoading && (
          <div className="status-indicator">
            <span className="status-indicator__dot" />
            Streaming
          </div>
        )}
      </div>
    </header>
  )
}
