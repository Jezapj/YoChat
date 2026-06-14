import { useCallback, useEffect, useRef, useState } from 'react'
import {
  type ChatMessage,
  type SceneMood,
  MESSAGE_POOLS,
  emoteSpam,
  pickRandom,
  pickUser,
} from '../data/chatData'
import {
  type FaceModifier,
  pickFaceModifierMessage,
} from '../data/modifierMessages'
import type { ChatContext } from '../types/chatContext'

let messageCounter = 0

const FACE_COOLDOWN_MS = 12_000
const FACE_MODIFIER_CHANCE = 0.62
const GENDER_CONFIDENCE_MIN = 0.62

const SKULL_LINES = [
  '💀',
  '💀💀',
  '💀💀💀',
  'nah 💀',
  'bro 💀',
  'IM DEAD 💀',
  'chat 💀',
  'aint no way 💀',
  '💀💀💀💀',
]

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

function resolveFaceModifier(
  genderEnabled: boolean,
  gender: ChatContext['vision']['gender'],
  genderConfidence: number,
): FaceModifier {
  if (
    genderEnabled &&
    gender !== 'unknown' &&
    genderConfidence >= GENDER_CONFIDENCE_MIN
  ) {
    return gender === 'male' ? 'face_male' : 'face_female'
  }
  return 'face_neutral'
}

interface ChatSimulatorOptions {
  genderEnabled: boolean
}

export function useChatSimulator(
  active: boolean,
  getContext: () => ChatContext,
  { genderEnabled }: ChatSimulatorOptions,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const moodHistoryRef = useRef<SceneMood[]>([])
  const burstRef = useRef(0)
  const lastFaceMessageRef = useRef(0)
  const genderEnabledRef = useRef(genderEnabled)

  genderEnabledRef.current = genderEnabled

  const pushMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => {
      const next = [...prev, msg]
      return next.length > 120 ? next.slice(-120) : next
    })
  }, [])

  const tryFaceModifier = useCallback((): string | null => {
    const { vision } = getContext()
    if (!vision.hasFace) return null

    const now = Date.now()
    if (now - lastFaceMessageRef.current < FACE_COOLDOWN_MS) return null
    if (Math.random() > FACE_MODIFIER_CHANCE) return null

    lastFaceMessageRef.current = now
    const modifier = resolveFaceModifier(
      genderEnabledRef.current,
      vision.gender,
      vision.genderConfidence,
    )
    return pickFaceModifierMessage(modifier)
  }, [getContext])

  const generateMessage = useCallback(
    (mood: SceneMood): string => {
      const faceLine = tryFaceModifier()
      if (faceLine) return faceLine
      return generateForMood(mood)
    },
    [tryFaceModifier],
  )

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
      const { frame } = getContext()
      const { mood, motion } = frame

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
            pushMessage(createMessage(generateMessage(dominant)))
          }, i * (80 + Math.random() * 120))
        }
      } else if (Math.random() < 0.12) {
        pushMessage(createMessage(generateMessage(dominant)))
      }

      if (motion > 0.15 && Math.random() < 0.08) {
        pushMessage(createMessage('HOLY', true))
      }

      if (Math.random() < 0.09) {
        pushMessage(createMessage(pickRandom(SKULL_LINES)))
      }

      const { vision } = getContext()
      if (vision.hasFace && Math.random() < 0.04) {
        const faceLine = tryFaceModifier()
        if (faceLine) {
          setTimeout(() => pushMessage(createMessage(faceLine)), 400 + Math.random() * 800)
        }
      }
    }

    const id = setInterval(tick, 600 + Math.random() * 400)
    return () => clearInterval(id)
  }, [active, getContext, pushMessage, generateMessage, tryFaceModifier])

  const clearChat = useCallback(() => {
    setMessages([])
    lastFaceMessageRef.current = 0
  }, [])

  return { messages, clearChat }
}
