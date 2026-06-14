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

export const EMOTES = [
  'KEKW',
  'LUL',
  'POG',
  'PogChamp',
  'OMEGALUL',
  'monkaS',
  'PepeHands',
  'Sadge',
  'catJAM',
  'EZ',
  'Clap',
  'W',
  'L',
  'BASED',
  'Cope',
  'Prayge',
  'PauseChamp',
  'HYPERS',
  'D:',
  'o7',
  '5Head',
  '4Head',
  'Kappa',
  'BibleThump',
  'FeelsGoodMan',
  'FeelsBadMan',
  'WidePeepoHappy',
  'AYAYA',
  'BOOBA',
  'GIGACHAD',
  'Aware',
  'ICANT',
  'NODDERS',
  'SHRUG',
  'modCheck',
  'peepoHappy',
  'peepoSad',
  'pepeD',
  'ratJAM',
  'sus',
  'widepeepoHappy',
] as const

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

const wrapEmote = (e: string) => ` ${e} `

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
    wrapEmote('POG'),
    wrapEmote('HYPERS'),
    wrapEmote('KEKW'),
    'chat we are so back',
    'peak content right here',
    'this is why I subbed',
    wrapEmote('catJAM'),
    'HYPE HYPE HYPE',
    'bro what',
    'INSANE TIMING',
  ],
  calm: [
    'chill vibes',
    'nice',
    'clean',
    'lowkey good',
    'cozy stream',
    'vibing',
    wrapEmote('peepoHappy'),
    'this is relaxing ngl',
    'comfy',
    'just watching',
    wrapEmote('NODDERS'),
    'smooth',
    'ok this is nice',
    wrapEmote('FeelsGoodMan'),
    'good pace',
  ],
  dark: [
    'spooky',
    'why is it so dark',
    wrapEmote('monkaS'),
    'turn on a light',
    'cant see anything',
    wrapEmote('Aware'),
    'nightmare fuel',
    'bro the shadows',
    wrapEmote('PepeHands'),
    'this is creepy',
    'lights please',
    wrapEmote('D:'),
    'horror game vibes',
    'my eyes',
  ],
  bright: [
    'my eyes',
    'too bright',
    'flashbang',
    'white screen of death',
    wrapEmote('ICANT'),
    'rip retina',
    'who turned the sun on',
    'blinding',
    wrapEmote('4Head'),
    'need sunglasses',
    'bright af',
  ],
  action: [
    'RUN',
    'GO GO GO',
    'WATCH OUT',
    'CLUTCH',
    'HE ALMOST HAD IT',
    wrapEmote('PauseChamp'),
    'INTENSE',
    'edge of my seat',
    wrapEmote('monkaS'),
    'DONT DIE',
    'skill issue',
    wrapEmote('EZ'),
    'that was close',
    'PANIC',
    wrapEmote('HYPERS'),
  ],
  funny: [
    wrapEmote('OMEGALUL'),
    wrapEmote('KEKW'),
    wrapEmote('LUL'),
    'IM DEAD',
    'BRO',
    wrapEmote('ICANT'),
    'comedy gold',
    'why is this so funny',
    wrapEmote('5Head'),
    'actual clown',
    wrapEmote('PepeHands'),
    'I cant',
    'lost it',
    wrapEmote('AYAYA'),
  ],
  confused: [
    'wait what',
    'huh',
    'did I miss something',
    wrapEmote('SHRUG'),
    'explain?',
    'lost',
    wrapEmote('4Head'),
    'what am I watching',
    'context?',
    wrapEmote('Aware'),
    'brain empty',
    '???',
    wrapEmote('sus'),
  ],
  wholesome: [
    'wholesome',
    'aww',
    wrapEmote('peepoHappy'),
    'this is cute',
    wrapEmote('Prayge'),
    'love this',
    wrapEmote('o7'),
    'respect',
    'W human',
    wrapEmote('FeelsGoodMan'),
    'heartwarming',
    wrapEmote('widepeepoHappy'),
    'good vibes only',
  ],
}

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export function pickUser(): ChatUser {
  return pickRandom(USERS)
}

export function emoteSpam(): string {
  const count = 2 + Math.floor(Math.random() * 4)
  const emotes = Array.from({ length: count }, () => pickRandom([...EMOTES]))
  return emotes.join(' ')
}
