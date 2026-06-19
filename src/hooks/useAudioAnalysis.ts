import { useCallback, useEffect, useRef, useState } from 'react'
import {
  EMPTY_AUDIO,
  type AudioContext,
  type AudioLevel,
} from '../types/audio'

const ANALYSIS_INTERVAL_MS = 200
const TRANSCRIBE_INTERVAL_MS = 12_000
const CLIP_MS = 4500
const SPEECH_DECAY_MS = 45_000

interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: { transcript: string }
}

interface SpeechRecognitionEventLike {
  results: SpeechRecognitionResultLike[]
}

interface SpeechRecognitionLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

function levelFromRms(rms: number): AudioLevel {
  if (rms < 0.02) return 'silent'
  if (rms < 0.06) return 'quiet'
  if (rms < 0.14) return 'moderate'
  return 'loud'
}

function classifySound(
  rms: number,
  prevRms: number,
  bassRatio: number,
  variance: number,
): string | null {
  if (rms < 0.04) return null
  if (rms - prevRms > 0.12) return 'sudden loud noise or exclamation'
  if (rms > 0.2 && variance > 0.008) return 'intense chaotic audio moment'
  if (bassRatio > 0.42 && rms > 0.08) return 'bass-heavy audio, maybe music'
  if (rms > 0.07 && variance < 0.004) return 'steady background audio'
  if (rms > 0.1 && variance > 0.005) return 'active speech or dialogue'
  return null
}

async function recordClip(
  stream: MediaStream,
  durationMs: number,
): Promise<{ base64: string; mimeType: string } | null> {
  return new Promise((resolve) => {
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm'

    let recorder: MediaRecorder
    try {
      recorder = new MediaRecorder(stream, { mimeType })
    } catch {
      resolve(null)
      return
    }

    const chunks: Blob[] = []
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data)
    }
    recorder.onstop = async () => {
      if (chunks.length === 0) {
        resolve(null)
        return
      }
      const blob = new Blob(chunks, { type: mimeType })
      const buffer = await blob.arrayBuffer()
      const bytes = new Uint8Array(buffer)
      let binary = ''
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i])
      }
      resolve({ base64: btoa(binary), mimeType })
    }

    recorder.start()
    setTimeout(() => {
      if (recorder.state !== 'inactive') recorder.stop()
    }, durationMs)
  })
}

export function useAudioAnalysis(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  active: boolean,
) {
  const contextRef = useRef<AudioContext>({ ...EMPTY_AUDIO })
  const [audio, setAudio] = useState<AudioContext>({ ...EMPTY_AUDIO })
  const webAudioCtxRef = useRef<globalThis.AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const audioStreamRef = useRef<MediaStream | null>(null)
  const speechRef = useRef<string | null>(null)
  const speechAtRef = useRef(0)
  const rmsHistoryRef = useRef<number[]>([])
  const prevRmsRef = useRef(0)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const transcribeAvailableRef = useRef(false)

  const updateContext = useCallback((patch: Partial<AudioContext>) => {
    contextRef.current = { ...contextRef.current, ...patch }
    setAudio(contextRef.current)
  }, [])

  const setSpeech = useCallback(
    (text: string) => {
      speechRef.current = text
      speechAtRef.current = Date.now()
      updateContext({ recentSpeech: text })
    },
    [updateContext],
  )

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { transcription?: boolean } | null) => {
        transcribeAvailableRef.current = Boolean(data?.transcription)
      })
      .catch(() => {
        transcribeAvailableRef.current = false
      })
  }, [])

  useEffect(() => {
    if (!active) {
      recognitionRef.current?.stop()
      recognitionRef.current = null
      sourceRef.current?.disconnect()
      sourceRef.current = null
      analyserRef.current = null
      webAudioCtxRef.current?.close().catch(() => {})
      webAudioCtxRef.current = null
      audioStreamRef.current = null
      speechRef.current = null
      contextRef.current = { ...EMPTY_AUDIO }
      setAudio({ ...EMPTY_AUDIO })
      return
    }

    const video = videoRef.current
    if (!video) return

    let cancelled = false

    const setup = () => {
      if (cancelled) return

      try {
        const capture = (
          video as HTMLVideoElement & { captureStream?: () => MediaStream }
        ).captureStream?.()
        const audioTracks = capture?.getAudioTracks() ?? []
        const hasAudioTrack = audioTracks.length > 0

        if (hasAudioTrack) {
          if (audioStreamRef.current) return

          const stream = new MediaStream(audioTracks)
          audioStreamRef.current = stream
          const ctx = new globalThis.AudioContext()
          webAudioCtxRef.current = ctx
          const source = ctx.createMediaStreamSource(stream)
          const analyser = ctx.createAnalyser()
          analyser.fftSize = 512
          source.connect(analyser)
          sourceRef.current = source
          analyserRef.current = analyser
          updateContext({ hasAudioTrack: true })
        } else {
          updateContext({ hasAudioTrack: false })
        }

        if (
          !recognitionRef.current &&
          !transcribeAvailableRef.current
        ) {
          const SpeechRecognition = getSpeechRecognition()
          if (SpeechRecognition) {
            const recognition = new SpeechRecognition()
            recognition.continuous = true
            recognition.interimResults = true
            recognition.lang = 'en-US'
            recognition.onresult = (event) => {
              const last = event.results[event.results.length - 1]
              if (last?.isFinal) {
                const text = last[0]?.transcript?.trim()
                if (text) setSpeech(text)
              }
            }
            recognition.onerror = () => {}
            recognition.start()
            recognitionRef.current = recognition
          }
        }
      } catch {
        updateContext({ hasAudioTrack: false })
      }
    }

    video.addEventListener('loadedmetadata', setup)
    setup()

    return () => {
      cancelled = true
      video.removeEventListener('loadedmetadata', setup)
      recognitionRef.current?.stop()
      recognitionRef.current = null
      sourceRef.current?.disconnect()
      sourceRef.current = null
      analyserRef.current = null
      void webAudioCtxRef.current?.close()
      webAudioCtxRef.current = null
      audioStreamRef.current = null
    }
  }, [active, videoRef, setSpeech, updateContext])

  useEffect(() => {
    if (!active) return

    const id = setInterval(() => {
      const analyser = analyserRef.current
      if (!analyser) return

      const data = new Uint8Array(analyser.frequencyBinCount)
      analyser.getByteFrequencyData(data)

      let sum = 0
      let bass = 0
      const bassEnd = Math.floor(data.length * 0.15)
      for (let i = 0; i < data.length; i++) {
        const v = data[i] / 255
        sum += v * v
        if (i < bassEnd) bass += v
      }
      const rms = Math.sqrt(sum / data.length)
      const bassRatio = bass / Math.max(bassEnd, 1)

      rmsHistoryRef.current.push(rms)
      if (rmsHistoryRef.current.length > 20) rmsHistoryRef.current.shift()
      const mean =
        rmsHistoryRef.current.reduce((a, b) => a + b, 0) /
        rmsHistoryRef.current.length
      const variance =
        rmsHistoryRef.current.reduce((a, b) => a + (b - mean) ** 2, 0) /
        rmsHistoryRef.current.length

      const level = levelFromRms(rms)
      const soundHint = classifySound(
        rms,
        prevRmsRef.current,
        bassRatio,
        variance,
      )
      prevRmsRef.current = rms

      let recentSpeech = speechRef.current
      if (recentSpeech && Date.now() - speechAtRef.current > SPEECH_DECAY_MS) {
        speechRef.current = null
        recentSpeech = null
      }

      updateContext({ level, soundHint, recentSpeech })
    }, ANALYSIS_INTERVAL_MS)

    return () => clearInterval(id)
  }, [active, updateContext])

  useEffect(() => {
    if (!active) return

    const transcribe = async () => {
      const stream = audioStreamRef.current
      if (!stream || !transcribeAvailableRef.current) return
      if (contextRef.current.level === 'silent') return

      updateContext({ isTranscribing: true })
      try {
        const clip = await recordClip(stream, CLIP_MS)
        if (!clip) return

        const response = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(clip),
        })

        if (!response.ok) return
        const data = (await response.json()) as { text?: string | null }
        if (data.text) setSpeech(data.text)
      } catch {
        // optional pipeline
      } finally {
        updateContext({ isTranscribing: false })
      }
    }

    const id = setInterval(() => void transcribe(), TRANSCRIBE_INTERVAL_MS)
    return () => clearInterval(id)
  }, [active, setSpeech, updateContext])

  const getAudio = useCallback(() => contextRef.current, [])

  return { audio, getAudio }
}
