import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChatContext } from '../types/chatContext'
import type { AIChatPayload, AIHealthResponse } from '../types/aiChat'

const AI_INTERVAL_MIN_MS = 18_000
const AI_INTERVAL_MAX_MS = 28_000

function motionLevel(motion: number): string {
  if (motion > 0.12) return 'high'
  if (motion > 0.05) return 'medium'
  return 'low'
}

function buildPayload(context: ChatContext): AIChatPayload {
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
  }
}

interface UseAIChatOptions {
  enabled: boolean
  getContext: () => ChatContext
  pushChatLine: (text: string, isHighlight?: boolean) => void
}

export function useAIChat({
  enabled,
  getContext,
  pushChatLine,
}: UseAIChatOptions) {
  const [aiAvailable, setAiAvailable] = useState(false)
  const [aiProvider, setAiProvider] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const enabledRef = useRef(enabled)
  const inFlightRef = useRef(false)

  enabledRef.current = enabled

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

  const requestHighlight = useCallback(async () => {
    if (!enabledRef.current || inFlightRef.current) return

    inFlightRef.current = true
    setAiLoading(true)

    try {
      const payload = buildPayload(getContext())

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
  }, [getContext, pushChatLine])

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

  return { aiAvailable, aiLoading, aiProvider }
}
