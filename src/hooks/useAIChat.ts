import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChatContext } from '../types/chatContext'
import type { AIChatPayload, AIHealthResponse } from '../types/aiChat'

const SCENE_INTERVAL_MS = 28_000

function motionLevel(motion: number): string {
  if (motion > 0.12) return 'high'
  if (motion > 0.05) return 'medium'
  return 'low'
}

function captureFrame(video: HTMLVideoElement | null): string | undefined {
  if (!video || video.readyState < 2) return undefined
  const srcW = video.videoWidth
  const srcH = video.videoHeight
  if (!srcW || !srcH) return undefined

  const maxW = 384
  const scale = Math.min(1, maxW / srcW)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(srcW * scale)
  canvas.height = Math.round(srcH * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return undefined

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
  const dataUrl = canvas.toDataURL('image/jpeg', 0.42)
  const base64 = dataUrl.split(',')[1]
  return base64 && base64.length > 80 ? base64 : undefined
}

function isInjectable(text: string): boolean {
  if (text.length > 72) return false
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length > 14) return false
  return !/\b(json array|system message|developer message|instruction|return only|chatgpt|the user is|you are simulating|scene:)\b/i.test(
    text,
  )
}

function buildPayload(
  context: ChatContext,
  image?: string,
): AIChatPayload {
  const { frame, vision, audio } = context
  return {
    mood: frame.mood,
    motion: motionLevel(frame.motion),
    hasFace: vision.hasFace,
    primaryAnimal: vision.primaryAnimal,
    primaryObject: vision.primaryObject,
    audioLevel: audio.level,
    soundHint: audio.soundHint,
    recentSpeech: audio.recentSpeech,
    ...(image ? { image } : {}),
  }
}

interface UseAIChatOptions {
  enabled: boolean
  videoRef: React.RefObject<HTMLVideoElement | null>
  getContext: () => ChatContext
  pushChatLine: (text: string, isHighlight?: boolean) => void
  highlightMessages?: boolean
}

export function useAIChat({
  enabled,
  videoRef,
  getContext,
  pushChatLine,
  highlightMessages = false,
}: UseAIChatOptions) {
  const [aiAvailable, setAiAvailable] = useState(false)
  const [aiProvider, setAiProvider] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const enabledRef = useRef(enabled)
  const highlightRef = useRef(highlightMessages)
  const inFlightRef = useRef(false)
  const injectTimersRef = useRef<number[]>([])

  enabledRef.current = enabled
  highlightRef.current = highlightMessages

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: AIHealthResponse | null) => {
        setAiAvailable(Boolean(data?.ai))
        setAiProvider(data?.provider ?? null)
      })
      .catch(() => {
        setAiAvailable(false)
        setAiProvider(null)
      })
  }, [])

  const injectMessages = useCallback(
    (messages: string[]) => {
      injectTimersRef.current.forEach((id) => window.clearTimeout(id))
      injectTimersRef.current = []

      const lines = messages.filter(isInjectable)
      let delay = 250 + Math.random() * 550
      lines.forEach((text) => {
        const scheduled = delay
        const id = window.setTimeout(() => {
          if (!enabledRef.current) return
          pushChatLine(text, highlightRef.current)
        }, scheduled)
        injectTimersRef.current.push(id)
        delay += 2000 + Math.random() * 2000
      })
    },
    [pushChatLine],
  )

  const requestScene = useCallback(async () => {
    if (!enabledRef.current || inFlightRef.current) return

    inFlightRef.current = true
    setAiLoading(true)

    try {
      const payload = buildPayload(
        getContext(),
        captureFrame(videoRef.current),
      )

      const response = await fetch('/api/scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        if (response.status === 429) {
          const retry = Number(response.headers.get('Retry-After') ?? '20')
          return Math.max(retry, 8) * 1000
        }
        return SCENE_INTERVAL_MS
      }

      const data = (await response.json()) as { messages?: string[] }
      if (data.messages && data.messages.length > 0) {
        injectMessages(data.messages)
      }
      return SCENE_INTERVAL_MS
      return SCENE_INTERVAL_MS
    } catch {
      return SCENE_INTERVAL_MS
    } finally {
      inFlightRef.current = false
      setAiLoading(false)
    }
  }, [getContext, injectMessages, videoRef])

  useEffect(() => {
    if (!enabled || !aiAvailable) return

    let cancelled = false
    let timer: ReturnType<typeof setTimeout>

    const loop = async () => {
      if (cancelled) return
      const waitMs = (await requestScene()) ?? SCENE_INTERVAL_MS
      if (cancelled) return
      timer = setTimeout(() => void loop(), waitMs)
    }

    timer = setTimeout(() => void loop(), 2500)

    return () => {
      cancelled = true
      clearTimeout(timer)
      injectTimersRef.current.forEach((id) => window.clearTimeout(id))
      injectTimersRef.current = []
    }
  }, [enabled, aiAvailable, requestScene])

  return { aiAvailable, aiLoading, aiProvider }
}
