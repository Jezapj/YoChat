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
  pickAnimalModifierMessage,
  pickFaceModifierMessage,
  pickObjectModifierMessage,
} from '../data/modifierMessages'
import type { ChatContext } from '../types/chatContext'

let messageCounter = 0

const FACE_COOLDOWN_MS = 12_000
const ANIMAL_COOLDOWN_MS = 10_000
const OBJECT_COOLDOWN_MS = 14_000
const FACE_MODIFIER_CHANCE = 0.62
const ANIMAL_MODIFIER_CHANCE = 0.58
const OBJECT_MODIFIER_CHANCE = 0.45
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
    hype: 0.48,
    action: 0.52,
    funny: 0.38,
    bright: 0.28,
    dark: 0.3,
    confused: 0.22,
    calm: 0.14,
    wholesome: 0.2,
  }
  return base[mood] + motion * 0.25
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
  const lastAnimalMessageRef = useRef(0)
  const lastObjectMessageRef = useRef(0)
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

  const tryAnimalModifier = useCallback((): string | null => {
    const { vision } = getContext()
    if (!vision.hasAnimal || !vision.primaryAnimal) return null
    if (vision.hasFace) return null

    const now = Date.now()
    if (now - lastAnimalMessageRef.current < ANIMAL_COOLDOWN_MS) return null
    if (Math.random() > ANIMAL_MODIFIER_CHANCE) return null

    lastAnimalMessageRef.current = now
    return pickAnimalModifierMessage(vision.primaryAnimal)
  }, [getContext])

  const tryObjectModifier = useCallback((): string | null => {
    const { vision } = getContext()
    if (!vision.hasObject || !vision.primaryObject) return null
    if (vision.hasFace || vision.hasAnimal) return null

    const now = Date.now()
    if (now - lastObjectMessageRef.current < OBJECT_COOLDOWN_MS) return null
    if (Math.random() > OBJECT_MODIFIER_CHANCE) return null

    lastObjectMessageRef.current = now
    return pickObjectModifierMessage(vision.primaryObject)
  }, [getContext])

  const generateMessage = useCallback(
    (mood: SceneMood): string => {
      return (
        tryFaceModifier() ??
        tryAnimalModifier() ??
        tryObjectModifier() ??
        generateForMood(mood)
      )
    },
    [tryFaceModifier, tryAnimalModifier, tryObjectModifier],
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
      const { frame, vision } = getContext()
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

      if (Math.random() < rate * 0.2) {
        burstRef.current = 2 + Math.floor(Math.random() * 3)
      }

      if (burstRef.current > 0) {
        burstRef.current--
        const count = Math.random() < 0.28 ? 2 : 1
        for (let i = 0; i < count; i++) {
          setTimeout(() => {
            pushMessage(createMessage(generateMessage(dominant)))
          }, i * (180 + Math.random() * 220))
        }
      } else if (Math.random() < 0.075) {
        pushMessage(createMessage(generateMessage(dominant)))
      }

      if (motion > 0.15 && Math.random() < 0.04) {
        pushMessage(createMessage('HOLY', true))
      }

      if (Math.random() < 0.022) {
        pushMessage(createMessage(pickRandom(SKULL_LINES)))
      }

      if (vision.hasFace && Math.random() < 0.03) {
        const faceLine = tryFaceModifier()
        if (faceLine) {
          setTimeout(
            () => pushMessage(createMessage(faceLine)),
            400 + Math.random() * 800,
          )
        }
      } else if (vision.hasAnimal && Math.random() < 0.05) {
        const animalLine = tryAnimalModifier()
        if (animalLine) {
          setTimeout(
            () => pushMessage(createMessage(animalLine)),
            500 + Math.random() * 900,
          )
        }
      } else if (vision.hasObject && Math.random() < 0.03) {
        const objectLine = tryObjectModifier()
        if (objectLine) {
          setTimeout(
            () => pushMessage(createMessage(objectLine)),
            600 + Math.random() * 1000,
          )
        }
      }
    }

    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      timer = setTimeout(() => {
        tick()
        schedule()
      }, 1400 + Math.random() * 900)
    }
    schedule()
    return () => clearTimeout(timer)
  }, [
    active,
    getContext,
    pushMessage,
    generateMessage,
    tryFaceModifier,
    tryAnimalModifier,
    tryObjectModifier,
  ])

  const clearChat = useCallback(() => {
    setMessages([])
    lastFaceMessageRef.current = 0
    lastAnimalMessageRef.current = 0
    lastObjectMessageRef.current = 0
  }, [])

  const pushChatLine = useCallback(
    (text: string, isHighlight = false) => {
      pushMessage(createMessage(text, isHighlight))
    },
    [pushMessage],
  )

  return { messages, clearChat, pushChatLine }
}
