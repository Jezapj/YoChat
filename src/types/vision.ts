export type GenderEstimate = 'male' | 'female' | 'unknown'

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
  confidence: number
}

export type FaceBox = BoundingBox

export interface EntityBox extends BoundingBox {
  label: string
  kind: 'animal' | 'object'
}

export interface VisionContext {
  faceCount: number
  hasFace: boolean
  faces: FaceBox[]
  gender: GenderEstimate
  genderConfidence: number
  animals: string[]
  hasAnimal: boolean
  primaryAnimal: string | null
  objects: string[]
  hasObject: boolean
  primaryObject: string | null
  entities: EntityBox[]
  isLoading: boolean
  modelReady: boolean
}

export const EMPTY_VISION: VisionContext = {
  faceCount: 0,
  hasFace: false,
  faces: [],
  gender: 'unknown',
  genderConfidence: 0,
  animals: [],
  hasAnimal: false,
  primaryAnimal: null,
  objects: [],
  hasObject: false,
  primaryObject: null,
  entities: [],
  isLoading: false,
  modelReady: false,
}
