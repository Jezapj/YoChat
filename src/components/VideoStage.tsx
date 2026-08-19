import { useCallback, useEffect, useRef, useState } from 'react'
import { VisionOverlay } from './VisionOverlay'
import type { VisionContext } from '../types/vision'

export type VideoSource = 'none' | 'screen' | 'file'

interface VideoStageProps {
  mainVideoRef: React.RefObject<HTMLVideoElement | null>
  webcamVideoRef: React.RefObject<HTMLVideoElement | null>
  source: VideoSource
  webcamEnabled: boolean
  onSourceChange: (source: VideoSource) => void
  vision: VisionContext
  visionDebug: boolean
  muted: boolean
  volume: number
}

export function VideoStage({
  mainVideoRef,
  webcamVideoRef,
  source,
  webcamEnabled,
  onSourceChange,
  vision,
  visionDebug,
  muted,
  volume,
}: VideoStageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const screenStreamRef = useRef<MediaStream | null>(null)
  const webcamStreamRef = useRef<MediaStream | null>(null)
  const fileUrlRef = useRef<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const stopStream = (stream: MediaStream | null) => {
    stream?.getTracks().forEach((t) => t.stop())
  }

  const attachMainStream = useCallback(
    (stream: MediaStream) => {
      const video = mainVideoRef.current
      if (!video) return
      video.srcObject = stream
      video.muted = muted
      video.volume = volume
      void video.play().catch(() => {})
      onSourceChange(
        stream.getVideoTracks()[0]?.label.toLowerCase().includes('screen')
          ? 'screen'
          : 'file',
      )
    },
    [mainVideoRef, onSourceChange, muted, volume],
  )

  const startScreenShare = async () => {
    setError(null)
    try {
      stopStream(screenStreamRef.current)
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: true,
      })
      screenStreamRef.current = stream
      attachMainStream(stream)
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        onSourceChange('none')
        mainVideoRef.current && (mainVideoRef.current.srcObject = null)
      })
    } catch {
      setError('Screen share was cancelled or blocked.')
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    stopStream(screenStreamRef.current)
    screenStreamRef.current = null
    const video = mainVideoRef.current
    if (!video) return
    video.srcObject = null
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current)
    const url = URL.createObjectURL(file)
    fileUrlRef.current = url
    video.src = url
    video.muted = muted
    video.volume = volume
    void video.play().catch(() => {})
    onSourceChange('file')
  }

  const startWebcam = async () => {
    try {
      stopStream(webcamStreamRef.current)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 320, height: 240 },
        audio: false,
      })
      webcamStreamRef.current = stream
      const video = webcamVideoRef.current
      if (video) {
        video.srcObject = stream
        void video.play().catch(() => {})
      }
    } catch {
      setError('Webcam access was denied.')
    }
  }

  const stopWebcam = () => {
    stopStream(webcamStreamRef.current)
    webcamStreamRef.current = null
    const video = webcamVideoRef.current
    if (video) video.srcObject = null
  }

  useEffect(() => {
    const video = mainVideoRef.current
    if (!video) return
    video.muted = muted
    video.volume = volume
    if (!muted) void video.play().catch(() => {})
  }, [muted, volume, mainVideoRef, source])

  useEffect(() => {
    if (webcamEnabled) void startWebcam()
    else stopWebcam()
    return () => stopWebcam()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webcamEnabled])

  useEffect(() => {
    return () => {
      stopStream(screenStreamRef.current)
      stopStream(webcamStreamRef.current)
      if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current)
    }
  }, [])

  const hasVideo = source !== 'none'

  return (
    <div className="video-stage">
      <div className={`video-frame${hasVideo ? ' video-frame--active' : ''}`}>
        <video
          ref={mainVideoRef}
          className="main-video"
          playsInline
          muted={muted}
          loop={source === 'file'}
        />

        {!hasVideo && (
          <div className="video-placeholder">
            <div className="video-placeholder__icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h2>No video source</h2>
            <p>Share your screen or upload a clip to fuel the chat</p>
            <div className="video-placeholder__actions">
              <button type="button" className="btn btn--primary" onClick={startScreenShare}>
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                  <path d="M20 18c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z" />
                </svg>
                Share Screen
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => fileInputRef.current?.click()}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                  <path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z" />
                </svg>
                Upload Video
              </button>
            </div>
          </div>
        )}

        {webcamEnabled && (
          <div className="webcam-pip">
            <video ref={webcamVideoRef} playsInline muted className="webcam-video" />
            <div className="webcam-pip__border" />
          </div>
        )}

        <VisionOverlay
          faces={vision.faces}
          entities={vision.entities}
          enabled={visionDebug && hasVideo}
          hasFace={vision.hasFace}
          hasAnimal={vision.hasAnimal}
          hasObject={vision.hasObject}
          modelReady={vision.modelReady}
          isLoading={vision.isLoading}
        />
      </div>

      {hasVideo && (
        <div className="video-toolbar">
          <button type="button" className="btn btn--sm btn--ghost" onClick={startScreenShare}>
            Switch to Screen
          </button>
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        hidden
        onChange={handleFileUpload}
      />

      {error && <p className="video-error">{error}</p>}
    </div>
  )
}
