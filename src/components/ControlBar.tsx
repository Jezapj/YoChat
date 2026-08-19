import { SettingsMenu } from './SettingsMenu'

export type StageFocus = 'split' | 'video' | 'chat'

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
  aiChatEnabled: boolean
  onAiChatToggle: () => void
  aiAvailable: boolean
  aiLoading: boolean
  aiProvider: string | null
  highlightAiChat: boolean
  onHighlightAiChatToggle: () => void
  stageFocus: StageFocus
  onStageFocusChange: (focus: StageFocus) => void
  muted: boolean
  volume: number
  onMutedChange: (muted: boolean) => void
  onVolumeChange: (volume: number) => void
  audioEnabled: boolean
}

function MuteIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
        <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
    </svg>
  )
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
  aiChatEnabled,
  onAiChatToggle,
  aiAvailable,
  aiLoading,
  aiProvider,
  highlightAiChat,
  onHighlightAiChatToggle,
  stageFocus,
  onStageFocusChange,
  muted,
  volume,
  onMutedChange,
  onVolumeChange,
  audioEnabled,
}: ControlBarProps) {
  const toggleMute = () => {
    if (muted) {
      onMutedChange(false)
      if (volume === 0) onVolumeChange(0.8)
    } else {
      onMutedChange(true)
    }
  }

  return (
    <header className="control-bar">
      <div className="control-bar__brand">
        <img
          className="brand-mark"
          src="/yochat-logo.png"
          alt=""
          width={28}
          height={28}
        />
        <span className="brand-logo">YoChat</span>
        {isLive && (
          <span className="live-pill live-pill--bar">
            <span className="live-dot" />
            LIVE
          </span>
        )}
      </div>

      <div className="control-bar__actions">
        <div className="volume-controls" data-disabled={!audioEnabled || undefined}>
          <button
            type="button"
            className={`icon-btn${muted || !audioEnabled ? ' icon-btn--muted' : ''}`}
            onClick={toggleMute}
            disabled={!audioEnabled}
            aria-label={muted ? 'Unmute' : 'Mute'}
            title={muted ? 'Unmute' : 'Mute'}
          >
            <MuteIcon muted={muted || !audioEnabled} />
          </button>
          <input
            className="volume-slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            disabled={!audioEnabled}
            aria-label="Volume"
            onChange={(e) => {
              const next = Number(e.target.value)
              onVolumeChange(next)
              onMutedChange(next === 0)
            }}
          />
        </div>

        <div className="view-toggle" role="group" aria-label="Layout">
          <button
            type="button"
            className={`view-toggle__btn${stageFocus === 'video' ? ' view-toggle__btn--active' : ''}`}
            onClick={() =>
              onStageFocusChange(stageFocus === 'video' ? 'split' : 'video')
            }
            aria-pressed={stageFocus === 'video'}
            title={stageFocus === 'video' ? 'Show both' : 'Full stream'}
          >
            Stream
          </button>
          <button
            type="button"
            className={`view-toggle__btn${stageFocus === 'chat' ? ' view-toggle__btn--active' : ''}`}
            onClick={() =>
              onStageFocusChange(stageFocus === 'chat' ? 'split' : 'chat')
            }
            aria-pressed={stageFocus === 'chat'}
            title={stageFocus === 'chat' ? 'Show both' : 'Full chat'}
          >
            Chat
          </button>
        </div>

        <SettingsMenu
          webcamEnabled={webcamEnabled}
          onWebcamToggle={onWebcamToggle}
          onClearChat={onClearChat}
          genderChatEnabled={genderChatEnabled}
          onGenderChatToggle={onGenderChatToggle}
          visionDebug={visionDebug}
          onVisionDebugToggle={onVisionDebugToggle}
          visionLoading={visionLoading}
          aiChatEnabled={aiChatEnabled}
          onAiChatToggle={onAiChatToggle}
          aiAvailable={aiAvailable}
          aiLoading={aiLoading}
          aiProvider={aiProvider}
          highlightAiChat={highlightAiChat}
          onHighlightAiChatToggle={onHighlightAiChatToggle}
        />
      </div>
    </header>
  )
}

