export interface AIChatPayload {
  mood: string
  motion: string
  hasFace: boolean
  primaryAnimal: string | null
  primaryObject: string | null
  audioLevel?: string
  soundHint?: string | null
  recentSpeech?: string | null
  image?: string
}

export interface AIChatResponse {
  message: string
}

export type AIProvider = 'groq' | 'ollama' | 'gemini' | 'openai'

export interface AIHealthResponse {
  ok: boolean
  ai: boolean
  provider?: AIProvider
  configured?: boolean
  transcription?: boolean
}
