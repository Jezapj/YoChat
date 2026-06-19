import { useRef, useState, useEffect, useCallback } from 'react'
import { ChatPanel } from './components/ChatPanel'
import { ControlBar } from './components/ControlBar'
import { VideoStage, type VideoSource } from './components/VideoStage'
import { useAudioAnalysis } from './hooks/useAudioAnalysis'
import { useAIChat } from './hooks/useAIChat'
import { useChatSimulator } from './hooks/useChatSimulator'
import { useVideoAnalysis } from './hooks/useVideoAnalysis'
import { useVisionDetection } from './hooks/useVisionDetection'
import type { ChatContext } from './types/chatContext'
import './App.css'

function useViewerCount(active: boolean) {
  const [count, setCount] = useState(1247)

  useEffect(() => {
    if (!active) return
    const id = setInterval(() => {
      setCount((c) =>
        Math.max(800, c + Math.floor(Math.random() * 21) - 8),
      )
    }, 3000)
    return () => clearInterval(id)
  }, [active])

  return count
}

export default function App() {
  const mainVideoRef = useRef<HTMLVideoElement>(null)
  const webcamVideoRef = useRef<HTMLVideoElement>(null)
  const [source, setSource] = useState<VideoSource>('none')
  const [webcamEnabled, setWebcamEnabled] = useState(false)
  const [genderChatEnabled, setGenderChatEnabled] = useState(false)
  const [visionDebug, setVisionDebug] = useState(false)
  const [aiChatEnabled, setAiChatEnabled] = useState(false)

  const isLive = source !== 'none'
  const { getAnalysis } = useVideoAnalysis(mainVideoRef, isLive)
  const { getVision, vision } = useVisionDetection(mainVideoRef, isLive, {
    genderEnabled: genderChatEnabled,
  })
  const { getAudio } = useAudioAnalysis(mainVideoRef, isLive)

  const getContext = useCallback(
    (): ChatContext => ({
      frame: getAnalysis(),
      vision: getVision(),
      audio: getAudio(),
    }),
    [getAnalysis, getVision, getAudio],
  )

  const { messages, clearChat, pushChatLine } = useChatSimulator(
    isLive,
    getContext,
    { genderEnabled: genderChatEnabled },
  )

  const { aiAvailable, aiLoading, aiProvider } = useAIChat({
    enabled: aiChatEnabled && isLive,
    getContext,
    pushChatLine,
  })

  const viewerCount = useViewerCount(isLive)

  return (
    <div className="app">
      <div className="app-glow app-glow--left" aria-hidden />
      <div className="app-glow app-glow--right" aria-hidden />

      <ControlBar
        webcamEnabled={webcamEnabled}
        onWebcamToggle={() => setWebcamEnabled((v) => !v)}
        onClearChat={clearChat}
        isLive={isLive}
        genderChatEnabled={genderChatEnabled}
        onGenderChatToggle={() => setGenderChatEnabled((v) => !v)}
        visionDebug={visionDebug}
        onVisionDebugToggle={() => setVisionDebug((v) => !v)}
        visionLoading={isLive && vision.isLoading}
        aiChatEnabled={aiChatEnabled}
        onAiChatToggle={() => setAiChatEnabled((v) => !v)}
        aiAvailable={aiAvailable}
        aiLoading={aiLoading}
        aiProvider={aiProvider}
      />

      <main className="app-main">
        <VideoStage
          mainVideoRef={mainVideoRef}
          webcamVideoRef={webcamVideoRef}
          source={source}
          webcamEnabled={webcamEnabled}
          onSourceChange={setSource}
          vision={vision}
          visionDebug={visionDebug}
        />
        <ChatPanel messages={messages} viewerCount={viewerCount} isLive={isLive} />
      </main>
    </div>
  )
}
