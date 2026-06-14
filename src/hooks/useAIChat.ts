import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChatContext } from '../types/chatContext'
import type { AIChatPayload, AIHealthResponse } from '../types/aiChat'

const AI_INTERVAL_MIN_MS = 18_000
const AI_INTERVAL_MAX_MS = 28_000
const VISION_CHANCE = 0.35

function motionLevel(motion: number): string {
  if (motion > 0.12) return 'high'
  if (motion > 0.05) return 'medium'
  return 'low'
}

function captureFrame(video: HTMLVideoElement): string | undefined {
  const w = video.videoWidth
  const h = video.videoHeight
  if (!w || !h) return undefined

  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 480 / w)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return undefined

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
  const dataUrl = canvas.toDataURL('image/jpeg', 0.55)
  return dataUrl.split(',')[1]
}

function buildPayload(
  context: ChatContext,
  image?: string,
): AIChatPayload {
  const { frame, vision } = context
  return {
    mood: frame.mood,
    motion: motionLevel(frame.motion),
    hasFace: vision.hasFace,
    primaryAnimal: vision.primaryAnimal,
    primaryObject: vision.primaryObject,
    ...(image ? { image } : {}),
  }
}

interface UseAIChatOptions {
  enabled: boolean
  videoRef: React.RefObject<HTMLVideoElement | null>
  getContext: () => ChatContext
  pushChatLine: (text: string, isHighlight?: boolean) => void
}

export function useAIChat({
  enabled,
  videoRef,
  getContext,
  pushChatLine,
}: UseAIChatOptions) {
  const [aiAvailable, setAiAvailable] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const enabledRef = useRef(enabled)
  const inFlightRef = useRef(false)

  enabledRef.current = enabled

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: AIHealthResponse | null) => {
        setAiAvailable(Boolean(data?.ai))
      })
      .catch(() => setAiAvailable(false))
  }, [])

  const requestHighlight = useCallback(async () => {
    if (!enabledRef.current || inFlightRef.current) return

    inFlightRef.current = true
    setAiLoading(true)

    try {
      const context = getContext()
      const video = videoRef.current
      const includeVision = Math.random() < VISION_CHANCE
      const image =
        includeVision && video ? captureFrame(video) : undefined
      const payload = buildPayload(context, image)

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) return

      const data = (await response.json()) as { message?: string }
      if (data.message) {
        pushChatLine(data.message, true)
      }
    } catch {
      // AI highlights are optional — fail silently
    } finally {
      inFlightRef.current = false
      setAiLoading(false)
    }
  }, [getContext, videoRef, pushChatLine])

  useEffect(() => {
    if (!enabled || !aiAvailable) return

    let cancelled = false
    let timer: ReturnType<typeof setTimeout>

    const loop = async () => {
      if (cancelled) return
      await requestHighlight()
      if (cancelled) return
      const delay =
        AI_INTERVAL_MIN_MS +
        Math.random() * (AI_INTERVAL_MAX_MS - AI_INTERVAL_MIN_MS)
      timer = setTimeout(() => void loop(), delay)
    }

    timer = setTimeout(() => void loop(), 4000)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [enabled, aiAvailable, requestHighlight])

  return { aiAvailable, aiLoading }
}
