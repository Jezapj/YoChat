import { useCallback, useEffect, useRef } from 'react'
import type { SceneMood } from '../data/chatData'

export interface FrameAnalysis {
  brightness: number
  motion: number
  redDominance: number
  mood: SceneMood
}

function classifyMood(
  brightness: number,
  motion: number,
  redDominance: number,
): SceneMood {
  if (motion > 0.12) return 'action'
  if (brightness < 0.14) return 'dark'
  if (brightness > 0.78) return 'bright'
  if (redDominance > 0.38) return 'hype'
  if (motion > 0.05) return 'hype'
  if (brightness > 0.45 && brightness < 0.65 && motion < 0.03) return 'calm'
  if (Math.random() < 0.15) return 'funny'
  if (Math.random() < 0.1) return 'confused'
  return 'wholesome'
}

export function useVideoAnalysis(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  active: boolean,
  intervalMs = 800,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const prevFrameRef = useRef<ImageData | null>(null)
  const analysisRef = useRef<FrameAnalysis>({
    brightness: 0.5,
    motion: 0,
    redDominance: 0,
    mood: 'calm',
  })

  const analyze = useCallback(() => {
    const video = videoRef.current
    if (!video || video.readyState < 2) return analysisRef.current

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas')
    }
    const canvas = canvasRef.current
    const w = 64
    const h = 36
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return analysisRef.current

    ctx.drawImage(video, 0, 0, w, h)
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data

    let totalBrightness = 0
    let totalRed = 0
    let totalGreen = 0
    let totalBlue = 0
    let motion = 0
    const pixelCount = w * h

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      totalBrightness += (r + g + b) / (3 * 255)
      totalRed += r
      totalGreen += g
      totalBlue += b
    }

    const prev = prevFrameRef.current
    if (prev && prev.data.length === data.length) {
      let diff = 0
      for (let i = 0; i < data.length; i += 4) {
        diff +=
          Math.abs(data[i] - prev.data[i]) +
          Math.abs(data[i + 1] - prev.data[i + 1]) +
          Math.abs(data[i + 2] - prev.data[i + 2])
      }
      motion = diff / (pixelCount * 3 * 255)
    }

    prevFrameRef.current = imageData

    const brightness = totalBrightness / pixelCount
    const colorSum = totalRed + totalGreen + totalBlue || 1
    const redDominance = totalRed / colorSum

    const mood = classifyMood(brightness, motion, redDominance)

    analysisRef.current = { brightness, motion, redDominance, mood }
    return analysisRef.current
  }, [videoRef])

  useEffect(() => {
    if (!active) return
    const id = setInterval(analyze, intervalMs)
    return () => clearInterval(id)
  }, [active, analyze, intervalMs])

  const getAnalysis = useCallback(() => analysisRef.current, [])

  return { getAnalysis, analyze }
}
