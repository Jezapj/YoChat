import { EMOJIS, pickRandom } from './chatData'
import type { AnimalModifier, ObjectModifier } from './cocoLabels'
import { labelToAnimalModifier, labelToObjectModifier } from './cocoLabels'

export type FaceModifier = 'face_neutral' | 'face_male' | 'face_female'

export type { AnimalModifier, ObjectModifier }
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

export const ANIMAL_MODIFIER_POOLS: Record<AnimalModifier, string[]> = {
  animal_dog: [
    'IS THAT A DOG',
    'good boy spotted',
    'dog on stream Pog',
    'who invited the dog',
    'chat its a dog {emote}',
    'DOG DETECTED',
    'woof woof',
    'bro brought his dog',
    'the dog is watching too',
    'dog stream now',
    '{emote} dog era',
  ],
  animal_cat: [
    'CAT',
    'is that a cat',
    'cat on cam',
    'meow',
    'chat we got a cat',
    'cat distribution system',
    'kitty spotted {emote}',
    'the cat knows',
    'purr',
    'cat stole the stream',
  ],
  animal_bird: [
    'BIRD',
    'is that a bird',
    'bird on screen',
    'chat look a bird',
    'birb detected {emote}',
    'fly little guy',
    'nature stream',
    'bird era',
  ],
  animal_horse: [
    'HORSE??',
    'is that a horse',
    'horse on stream',
    'chat what is that horse doing here',
    'neigh {emote}',
    'absolute unit',
  ],
  animal_bear: [
    'BEAR',
    'bro is that a bear',
    'RUN',
    'bear on cam {emote}',
    'chat thats a whole bear',
    'nah im out',
  ],
  animal_generic: [
    'wait is that an animal',
    'ANIMAL SPOTTED',
    'chat theres something alive on screen',
    'nature documentary arc',
    'who let that in here',
    'animal stream {emote}',
    'zoo stream',
    'creature detected',
  ],
}

export const OBJECT_MODIFIER_POOLS: Record<ObjectModifier, string[]> = {
  object_phone: [
    'phone check',
    'bro on his phone',
    'put the phone down',
    'chat hes texting',
    'phone stream {emote}',
    'not the phone',
  ],
  object_laptop: [
    'laptop stream',
    'bro on the laptop',
    'coding arc',
    'laptop spotted',
    'tech stream {emote}',
    'keyboard warrior',
  ],
  object_bottle: [
    'hydration check',
    'drink water chat',
    'bottle spotted',
    'stay hydrated {emote}',
    'thirsty stream',
  ],
  object_food: [
    'FOOD',
    'bro is eating on stream',
    'food reveal',
    'chat im hungry now',
    'mukbang arc {emote}',
    'snack break',
  ],
  object_generic: [
    'what is that thing',
    'object detected {emote}',
    'chat whats on screen',
    'item spotted',
    'random object lore',
  ],
}

export function fillTemplate(text: string): string {
  return text.replace(/\{emote\}/g, () => pickRandom(EMOJIS))
}

export function pickFaceModifierMessage(modifier: FaceModifier): string {
  const pool = FACE_MODIFIER_POOLS[modifier]
  return fillTemplate(pickRandom(pool))
}

export function pickAnimalModifierMessage(label: string): string {
  const modifier = labelToAnimalModifier(label)
  return fillTemplate(pickRandom(ANIMAL_MODIFIER_POOLS[modifier]))
}

export function pickObjectModifierMessage(label: string): string {
  const modifier = labelToObjectModifier(label)
  return fillTemplate(pickRandom(OBJECT_MODIFIER_POOLS[modifier]))
}
