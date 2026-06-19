import type { FrameAnalysis } from '../hooks/useVideoAnalysis'
import type { AudioContext } from './audio'
import type { VisionContext } from './vision'

export interface ChatContext {
  frame: FrameAnalysis
  vision: VisionContext
  audio: AudioContext
}
