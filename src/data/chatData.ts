export type ChatBadge = 'sub' | 'mod' | 'vip' | 'founder' | null

export interface ChatUser {
  name: string
  color: string
  badge: ChatBadge
}

export interface ChatMessage {
  id: string
  user: ChatUser
  text: string
  timestamp: number
  isHighlight?: boolean
}

export type SceneMood =
  | 'hype'
  | 'calm'
  | 'dark'
  | 'bright'
  | 'action'
  | 'funny'
  | 'confused'
  | 'wholesome'

/** Unicode emoji pool — 💀 appears more often than others, but not overwhelmingly */
export const EMOJIS = [
  '💀',
  '💀',
  '😂',
  '🤣',
  '😆',
  '😮',
  '🔥',
  '😰',
  '🙏',
  '😢',
  '🐱',
  '😎',
  '👏',
  '🫡',
  '🧠',
  '👀',
  '🤷',
  '😊',
  '🗿',
  '💪',
  '⚡',
  '😧',
  '😏',
  '😭',
  '👍',
  '💃',
  '🐀',
  '🤔',
  '😬',
  '😁',
  '😞',
  '🙄',
  '✨',
  '🎉',
  '☠️',
] as const

/** @deprecated Use EMOJIS — kept for imports that reference EMOTES */
export const EMOTES = EMOJIS

export const USERS: ChatUser[] = [
  { name: 'xX_NightOwl_Xx', color: '#ff4444', badge: 'sub' },
  { name: 'PixelPirate', color: '#ff6b6b', badge: null },
  { name: 'chatIsMoving', color: '#ffffff', badge: 'mod' },
  { name: 'redbull_addict', color: '#e91916', badge: 'sub' },
  { name: 'justHere4Vibes', color: '#ff8a8a', badge: null },
  { name: 'GlitchGoblin', color: '#c9c9c9', badge: 'vip' },
  { name: 'StreamSniper42', color: '#ff3333', badge: null },
  { name: 'emote_only_andy', color: '#f5f5f5', badge: 'sub' },
  { name: 'lurker_supreme', color: '#888888', badge: null },
  { name: 'hype_train_conductor', color: '#ff1a1a', badge: 'founder' },
  { name: 'copium_dealer', color: '#ff6666', badge: null },
  { name: 'monkaMaster', color: '#dddddd', badge: 'sub' },
  { name: 'clip_it_clip_it', color: '#ffaaaa', badge: null },
  { name: 'modsAreAsleep', color: '#ff0000', badge: 'vip' },
  { name: 'firstTimeChatter', color: '#cccccc', badge: null },
  { name: 'chatGoesWild', color: '#ff5252', badge: 'sub' },
  { name: 'pepega_pilot', color: '#eeeeee', badge: null },
  { name: 'based_and_redpilled', color: '#ff2d2d', badge: 'mod' },
  { name: 'NPC_4231', color: '#b0b0b0', badge: null },
  { name: 'gigaChadViewer', color: '#ff4747', badge: 'sub' },
]

const e = (emoji: string) => ` ${emoji} `

export const MESSAGE_POOLS: Record<SceneMood, string[]> = {
  hype: [
    'LETS GOOOOO',
    'THIS IS INSANE',
    'CHAT IS MOVING',
    'HOLY',
    'NO WAY',
    'ACTUAL POGGERS',
    'I CANT BREATHE',
    'CLIP IT',
    'W CONTENT',
    e('😮'),
    e('⚡'),
    e('😂'),
    e('💀'),
    'chat we are so back',
    'peak content right here',
    'this is why I subbed',
    e('🎉'),
    'HYPE HYPE HYPE',
    'bro what',
    'INSANE TIMING',
    '💀💀💀',
    'nah im deceased',
  ],
  calm: [
    'chill vibes',
    'nice',
    'clean',
    'lowkey good',
    'cozy stream',
    'vibing',
    e('😊'),
    'this is relaxing ngl',
    'comfy',
    'just watching',
    e('👍'),
    'smooth',
    'ok this is nice',
    e('😊'),
    'good pace',
    e('✨'),
  ],
  dark: [
    'spooky',
    'why is it so dark',
    e('😰'),
    'turn on a light',
    'cant see anything',
    e('👀'),
    'nightmare fuel',
    'bro the shadows',
    e('🙏'),
    'this is creepy',
    'lights please',
    e('😧'),
    'horror game vibes',
    'my eyes',
    e('💀'),
    '☠️ vibes',
  ],
  bright: [
    'my eyes',
    'too bright',
    'flashbang',
    'white screen of death',
    e('😭'),
    'rip retina',
    'who turned the sun on',
    'blinding',
    e('🙄'),
    'need sunglasses',
    'bright af',
    e('💀'),
  ],
  action: [
    'RUN',
    'GO GO GO',
    'WATCH OUT',
    'CLUTCH',
    'HE ALMOST HAD IT',
    e('😬'),
    'INTENSE',
    'edge of my seat',
    e('😰'),
    'DONT DIE',
    'skill issue',
    e('😎'),
    'that was close',
    'PANIC',
    e('⚡'),
    e('💀'),
  ],
  funny: [
    e('🤣'),
    e('😂'),
    e('😆'),
    'IM DEAD',
    'BRO',
    e('💀'),
    'comedy gold',
    'why is this so funny',
    e('🧠'),
    'actual clown',
    e('😢'),
    'I cant',
    'lost it',
    e('💃'),
    '💀 im crying',
    'nahhh 💀',
    e('☠️'),
  ],
  confused: [
    'wait what',
    'huh',
    'did I miss something',
    e('🤷'),
    'explain?',
    'lost',
    e('🙄'),
    'what am I watching',
    'context?',
    e('👀'),
    'brain empty',
    '???',
    e('🤔'),
    e('💀'),
  ],
  wholesome: [
    'wholesome',
    'aww',
    e('😊'),
    'this is cute',
    e('🙏'),
    'love this',
    e('🫡'),
    'respect',
    'W human',
    e('😊'),
    'heartwarming',
    e('😁'),
    'good vibes only',
    e('✨'),
  ],
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export function pickUser(): ChatUser {
  return pickRandom(USERS)
}

export function pickEmoji(): string {
  return pickRandom(EMOJIS)
}

export function emoteSpam(): string {
  if (Math.random() < 0.18) {
    const count = 1 + Math.floor(Math.random() * 3)
    return Array.from({ length: count }, () => '💀').join(' ')
  }
  const count = 2 + Math.floor(Math.random() * 4)
  return Array.from({ length: count }, () => pickEmoji()).join(' ')
}
