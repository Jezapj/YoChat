interface ControlBarProps {
  webcamEnabled: boolean
  onWebcamToggle: () => void
  onClearChat: () => void
  isLive: boolean
}

export function ControlBar({
  webcamEnabled,
  onWebcamToggle,
  onClearChat,
  isLive,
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
        >
          <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
            <path d="M12 12c1.65 0 3-1.35 3-3s-1.35-3-3-3-3 1.35-3 3 1.35 3 3 3zm0-10c2.76 0 5 2.24 5 5 0 4.42-5 9-5 9s-5-4.58-5-9c0-2.76 2.24-5 5-5z" />
          </svg>
          Webcam {webcamEnabled ? 'On' : 'Off'}
        </button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={onClearChat}>
          Clear Chat
        </button>
        {isLive && (
          <div className="status-indicator">
            <span className="status-indicator__dot" />
            Streaming
          </div>
        )}
      </div>
    </header>
  )
}
