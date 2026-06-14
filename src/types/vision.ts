export type GenderEstimate = 'male' | 'female' | 'unknown'

export interface FaceBox {
  x: number
  y: number
  width: number
  height: number
  confidence: number
}

export interface VisionContext {
  faceCount: number
  hasFace: boolean
  faces: FaceBox[]
  gender: GenderEstimate
  genderConfidence: number
  isLoading: boolean
  modelReady: boolean
}

export const EMPTY_VISION: VisionContext = {
  faceCount: 0,
  hasFace: false,
  faces: [],
  gender: 'unknown',
  genderConfidence: 0,
  isLoading: false,
  modelReady: false,
}
