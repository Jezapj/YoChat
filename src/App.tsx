import { useRef, useState, useEffect } from 'react'
import { ChatPanel } from './components/ChatPanel'
import { ControlBar } from './components/ControlBar'
import { VideoStage, type VideoSource } from './components/VideoStage'
import { useChatSimulator } from './hooks/useChatSimulator'
import { useVideoAnalysis } from './hooks/useVideoAnalysis'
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

  const isLive = source !== 'none'
  const { getAnalysis } = useVideoAnalysis(mainVideoRef, isLive)
  const { messages, clearChat } = useChatSimulator(isLive, getAnalysis)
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
      />

      <main className="app-main">
        <VideoStage
          mainVideoRef={mainVideoRef}
          webcamVideoRef={webcamVideoRef}
          source={source}
          webcamEnabled={webcamEnabled}
          onSourceChange={setSource}
        />
        <ChatPanel messages={messages} viewerCount={viewerCount} isLive={isLive} />
      </main>
    </div>
  )
}
