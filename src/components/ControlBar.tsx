import { SettingsMenu } from './SettingsMenu'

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
}: ControlBarProps) {
  return (
    <header className="control-bar">
      <div className="control-bar__brand">
        <span className="brand-logo">YoChat</span>
        {isLive && (
          <span className="live-pill live-pill--bar">
            <span className="live-dot" />
            LIVE
          </span>
        )}
      </div>

      <div className="control-bar__actions">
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
        />
      </div>
    </header>
  )
}
