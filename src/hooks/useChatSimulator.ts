import { useCallback, useEffect, useRef, useState } from 'react'
import {
  type ChatMessage,
  type SceneMood,
  MESSAGE_POOLS,
  emoteSpam,
  pickRandom,
  pickUser,
} from '../data/chatData'
import type { FrameAnalysis } from './useVideoAnalysis'

let messageCounter = 0

function createMessage(text: string, isHighlight = false): ChatMessage {
  return {
    id: `msg-${++messageCounter}-${Date.now()}`,
    user: pickUser(),
    text,
    timestamp: Date.now(),
    isHighlight,
  }
}

function moodBurstRate(mood: SceneMood, motion: number): number {
  const base: Record<SceneMood, number> = {
    hype: 0.85,
    action: 0.9,
    funny: 0.7,
    bright: 0.5,
    dark: 0.55,
    confused: 0.4,
    calm: 0.25,
    wholesome: 0.35,
  }
  return base[mood] + motion * 0.5
}

function generateForMood(mood: SceneMood): string {
  if (Math.random() < 0.18) return emoteSpam()
  return pickRandom(MESSAGE_POOLS[mood])
}

export function useChatSimulator(
  active: boolean,
  getAnalysis: () => FrameAnalysis,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const moodHistoryRef = useRef<SceneMood[]>([])
  const burstRef = useRef(0)

  const pushMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => {
      const next = [...prev, msg]
      return next.length > 120 ? next.slice(-120) : next
    })
  }, [])

  useEffect(() => {
    if (!active) return

    const welcome = [
      createMessage('yo chat is live'),
      createMessage('lets goooo'),
      createMessage('W stream'),
    ]
    welcome.forEach((m, i) => {
      setTimeout(() => pushMessage(m), i * 400)
    })

    const tick = () => {
      const { mood, motion } = getAnalysis()
      moodHistoryRef.current.push(mood)
      if (moodHistoryRef.current.length > 8) moodHistoryRef.current.shift()

      const recent = [...moodHistoryRef.current]
      const dominant =
        recent.sort(
          (a, b) =>
            recent.filter((v) => v === b).length -
            recent.filter((v) => v === a).length,
        )[0] ?? mood

      const rate = moodBurstRate(dominant, motion)

      if (Math.random() < rate * 0.35) {
        burstRef.current = 3 + Math.floor(Math.random() * 6)
      }

      if (burstRef.current > 0) {
        burstRef.current--
        const count = 1 + Math.floor(Math.random() * 2)
        for (let i = 0; i < count; i++) {
          setTimeout(() => {
            pushMessage(createMessage(generateForMood(dominant)))
          }, i * (80 + Math.random() * 120))
        }
      } else if (Math.random() < 0.12) {
        pushMessage(createMessage(generateForMood(dominant)))
      }

      if (motion > 0.15 && Math.random() < 0.08) {
        pushMessage(createMessage('HOLY', true))
      }
    }

    const id = setInterval(tick, 600 + Math.random() * 400)
    return () => clearInterval(id)
  }, [active, getAnalysis, pushMessage])

  const clearChat = useCallback(() => setMessages([]), [])

  return { messages, clearChat }
}
