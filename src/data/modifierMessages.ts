import { EMOJIS, pickRandom } from './chatData'

export type FaceModifier = 'face_neutral' | 'face_male' | 'face_female'

export const FACE_MODIFIER_POOLS: Record<FaceModifier, string[]> = {
  face_neutral: [
    'bro is on cam',
    'we can see you lol',
    'face reveal Pog',
    'chat they know we are watching',
    'someone showed up on screen',
    'camera check W',
    'the streamer appeared',
    'look at this person {emote}',
    'on cam energy',
    'face cam lets go',
    'we see you',
    'hi chat {emote}',
    'streamer spotted',
    'camera moment',
    '💀 he really on cam',
    '{emote} caught in 4k',
  ],
  face_male: [
    'This dude…',
    'Lmao bro is…',
    "Isn't this guy …",
    'SON {emote} …',
    'Bro thinks we cant see him',
    'L Mans',
    'W Mans',
    'O MA GAWD',
    'bro really on cam like that',
    'this guy is something else',
    'dude {emote}',
    'mans is NOT slick',
    'bro woke up and chose chaos',
    'chat look at this guy',
    'W mans fr',
    'L mans behavior',
    'bro {emote} 💀',
    'nah this guy 💀',
  ],
  face_female: [
    'She seems like …',
    "M'lady",
    'DAUGHTER {emote}',
    'LMAO shes …',
    'O MA GAWD',
    'she really said let me show face',
    'queen behavior',
    'she knows chat is watching',
    'not her on cam like this',
    'she {emote}',
    'the confidence tho',
    'stream queen W',
    'queen {emote} 💀',
  ],
}

export function fillTemplate(text: string): string {
  return text.replace(/\{emote\}/g, () => pickRandom(EMOJIS))
}

export function pickFaceModifierMessage(
  modifier: FaceModifier,
): string {
  const pool = FACE_MODIFIER_POOLS[modifier]
  const template = pickRandom(pool)
  return fillTemplate(template)
}
