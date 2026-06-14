import type { EntityBox } from '../types/vision'

export type AnimalModifier =
  | 'animal_dog'
  | 'animal_cat'
  | 'animal_bird'
  | 'animal_horse'
  | 'animal_bear'
  | 'animal_generic'

export type ObjectModifier =
  | 'object_phone'
  | 'object_laptop'
  | 'object_bottle'
  | 'object_food'
  | 'object_generic'

export const ANIMAL_LABEL_MAP: Record<string, AnimalModifier> = {
  dog: 'animal_dog',
  cat: 'animal_cat',
  bird: 'animal_bird',
  horse: 'animal_horse',
  bear: 'animal_bear',
  sheep: 'animal_generic',
  cow: 'animal_generic',
  elephant: 'animal_generic',
  zebra: 'animal_generic',
  giraffe: 'animal_generic',
}

export const OBJECT_LABEL_MAP: Record<string, ObjectModifier> = {
  'cell phone': 'object_phone',
  laptop: 'object_laptop',
  bottle: 'object_bottle',
  cup: 'object_bottle',
  pizza: 'object_food',
  banana: 'object_food',
  sandwich: 'object_food',
  'hot dog': 'object_food',
  donut: 'object_food',
  cake: 'object_food',
  book: 'object_generic',
  clock: 'object_generic',
  tv: 'object_generic',
  keyboard: 'object_laptop',
  mouse: 'object_laptop',
  remote: 'object_generic',
  scissors: 'object_generic',
  toothbrush: 'object_generic',
  tie: 'object_generic',
  backpack: 'object_generic',
  umbrella: 'object_generic',
  handbag: 'object_generic',
}

export const COCO_ANIMAL_LABELS = new Set(Object.keys(ANIMAL_LABEL_MAP))
export const COCO_OBJECT_LABELS = new Set(Object.keys(OBJECT_LABEL_MAP))

export function labelToAnimalModifier(label: string): AnimalModifier {
  return ANIMAL_LABEL_MAP[label] ?? 'animal_generic'
}

export function labelToObjectModifier(label: string): ObjectModifier {
  return OBJECT_LABEL_MAP[label] ?? 'object_generic'
}

export function toEntityBox(
  label: string,
  kind: 'animal' | 'object',
  bbox: [number, number, number, number],
  score: number,
  videoWidth: number,
  videoHeight: number,
): EntityBox {
  const [x, y, width, height] = bbox
  return {
    label,
    kind,
    x: x / videoWidth,
    y: y / videoHeight,
    width: width / videoWidth,
    height: height / videoHeight,
    confidence: score,
  }
}
