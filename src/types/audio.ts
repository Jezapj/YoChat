export type AudioLevel = 'silent' | 'quiet' | 'moderate' | 'loud'

export interface AudioContext {
  hasAudioTrack: boolean
  level: AudioLevel
  soundHint: string | null
  recentSpeech: string | null
  isTranscribing: boolean
}

export const EMPTY_AUDIO: AudioContext = {
  hasAudioTrack: false,
  level: 'silent',
  soundHint: null,
  recentSpeech: null,
  isTranscribing: false,
}
