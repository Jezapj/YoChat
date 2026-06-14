import type { FrameAnalysis } from '../hooks/useVideoAnalysis'
import type { VisionContext } from './vision'

export interface ChatContext {
  frame: FrameAnalysis
  vision: VisionContext
}
