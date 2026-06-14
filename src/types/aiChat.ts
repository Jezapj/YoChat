export interface AIChatPayload {
  mood: string
  motion: string
  hasFace: boolean
  primaryAnimal: string | null
  primaryObject: string | null
  image?: string
}

export interface AIChatResponse {
  message: string
}

export interface AIHealthResponse {
  ok: boolean
  ai: boolean
}
