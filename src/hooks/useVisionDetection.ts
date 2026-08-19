import { useCallback, useEffect, useRef, useState } from 'react'
import {
  COCO_ANIMAL_LABELS,
  COCO_OBJECT_LABELS,
  toEntityBox,
} from '../data/cocoLabels'
import type {
  EntityBox,
  FaceBox,
  GenderEstimate,
  VisionContext,
} from '../types/vision'
import { EMPTY_VISION } from '../types/vision'

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model'
const GENDER_CONFIDENCE = 0.62
const FACE_HISTORY = 3
const FACE_MIN_SCORE = 0.35
const ENTITY_HISTORY = 3
const ENTITY_DEBOUNCE_MIN = 1
const COCO_MIN_SCORE = 0.42

type BlazeModel = Awaited<
  ReturnType<(typeof import('@tensorflow-models/blazeface'))['load']>
>
type CocoModel = Awaited<
  ReturnType<(typeof import('@tensorflow-models/coco-ssd'))['load']>
>
type NormalizedFace = Awaited<
  ReturnType<BlazeModel['estimateFaces']>
>[number]

function toFaceBox(
  prediction: NormalizedFace,
  videoWidth: number,
  videoHeight: number,
): FaceBox {
  const [x1, y1] = prediction.topLeft as [number, number]
  const [x2, y2] = prediction.bottomRight as [number, number]
  const prob = prediction.probability
  const confidence =
    typeof prob === 'number'
      ? prob
      : Array.isArray(prob)
        ? prob[0]
        : 0.9
  return {
    x: x1 / videoWidth,
    y: y1 / videoHeight,
    width: (x2 - x1) / videoWidth,
    height: (y2 - y1) / videoHeight,
    confidence,
  }
}

function debouncedSignal(history: boolean[]): boolean {
  if (history.length === 0) return false
  const recent = history.slice(-ENTITY_HISTORY)
  return recent.filter(Boolean).length >= ENTITY_DEBOUNCE_MIN
}

function dominantGender(
  history: { gender: GenderEstimate; confidence: number }[],
): { gender: GenderEstimate; confidence: number } {
  const confident = history.filter(
    (h) => h.confidence >= GENDER_CONFIDENCE && h.gender !== 'unknown',
  )
  if (confident.length === 0) {
    return { gender: 'unknown', confidence: 0 }
  }

  const male = confident.filter((h) => h.gender === 'male').length
  const female = confident.filter((h) => h.gender === 'female').length
  if (male === female) return { gender: 'unknown', confidence: 0 }

  const gender: GenderEstimate = male > female ? 'male' : 'female'
  const avg =
    confident
      .filter((h) => h.gender === gender)
      .reduce((sum, h) => sum + h.confidence, 0) /
    Math.max(1, confident.filter((h) => h.gender === gender).length)

  return { gender, confidence: avg }
}

function pickPrimaryLabel(
  current: string[],
  history: string[][],
): string | null {
  if (current.length > 0) {
    return current[0]
  }
  const flat = history.flat()
  if (flat.length === 0) return null
  const counts = new Map<string, number>()
  for (const label of flat) {
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

let blazeModelPromise: Promise<BlazeModel> | null = null
let cocoModelPromise: Promise<CocoModel> | null = null
let genderModelPromise: Promise<typeof import('@vladmandic/face-api')> | null =
  null

async function loadBlazeModel(): Promise<BlazeModel> {
  if (!blazeModelPromise) {
    blazeModelPromise = (async () => {
      const [tf, blazeface] = await Promise.all([
        import('@tensorflow/tfjs'),
        import('@tensorflow-models/blazeface'),
      ])
      await tf.ready()
      return blazeface.load({
        maxFaces: 10,
        scoreThreshold: 0.45,
        iouThreshold: 0.3,
      })
    })()
  }
  return blazeModelPromise
}

async function loadCocoModel(): Promise<CocoModel> {
  if (!cocoModelPromise) {
    cocoModelPromise = (async () => {
      const [tf, cocoSsd] = await Promise.all([
        import('@tensorflow/tfjs'),
        import('@tensorflow-models/coco-ssd'),
      ])
      await tf.ready()
      return cocoSsd.load({ base: 'lite_mobilenet_v2' })
    })()
  }
  return cocoModelPromise
}

async function loadGenderModel(): Promise<typeof import('@vladmandic/face-api')> {
  if (!genderModelPromise) {
    genderModelPromise = (async () => {
      const faceapi = await import('@vladmandic/face-api')
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL),
      ])
      return faceapi
    })()
  }
  return genderModelPromise
}

interface UseVisionDetectionOptions {
  genderEnabled: boolean
  intervalMs?: number
}

export function useVisionDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  active: boolean,
  { genderEnabled, intervalMs = 1200 }: UseVisionDetectionOptions,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const genderCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const blazeModelRef = useRef<BlazeModel | null>(null)
  const cocoModelRef = useRef<CocoModel | null>(null)
  const contextRef = useRef<VisionContext>({ ...EMPTY_VISION })
  const [vision, setVision] = useState<VisionContext>({ ...EMPTY_VISION })
  const [modelReady, setModelReady] = useState(false)
  const faceHistoryRef = useRef<boolean[]>([])
  const animalHistoryRef = useRef<boolean[]>([])
  const objectHistoryRef = useRef<boolean[]>([])
  const animalLabelHistoryRef = useRef<string[][]>([])
  const objectLabelHistoryRef = useRef<string[][]>([])
  const genderHistoryRef = useRef<
    { gender: GenderEstimate; confidence: number }[]
  >([])
  const scanCountRef = useRef(0)
  const genderEnabledRef = useRef(genderEnabled)

  genderEnabledRef.current = genderEnabled

  const analyze = useCallback(async () => {
    const video = videoRef.current
    if (!video || video.readyState < 2 || !blazeModelRef.current) {
      return contextRef.current
    }

    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) return contextRef.current

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas')
    }
    const canvas = canvasRef.current
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return contextRef.current

    ctx.drawImage(video, 0, 0, w, h)

    const predictions = await blazeModelRef.current.estimateFaces(video, false)
    const faces: FaceBox[] = predictions
      .filter((p) => {
        const prob = p.probability
        const score =
          typeof prob === 'number'
            ? prob
            : Array.isArray(prob)
              ? prob[0]
              : 1
        return score >= FACE_MIN_SCORE
      })
      .map((p) => toFaceBox(p, w, h))

    const detectedFace = faces.length > 0
    faceHistoryRef.current.push(detectedFace)
    if (faceHistoryRef.current.length > FACE_HISTORY) {
      faceHistoryRef.current.shift()
    }
    const hasFace = detectedFace || debouncedSignal(faceHistoryRef.current)

    let entities: EntityBox[] = []
    let animals: string[] = []
    let objects: string[] = []

    scanCountRef.current += 1
    if (cocoModelRef.current && scanCountRef.current % 2 === 0) {
      const detections = await cocoModelRef.current.detect(canvas)
      for (const d of detections) {
        if (d.score < COCO_MIN_SCORE) continue
        if (COCO_ANIMAL_LABELS.has(d.class)) {
          animals.push(d.class)
          entities.push(
            toEntityBox(d.class, 'animal', d.bbox, d.score, w, h),
          )
        } else if (COCO_OBJECT_LABELS.has(d.class)) {
          objects.push(d.class)
          entities.push(
            toEntityBox(d.class, 'object', d.bbox, d.score, w, h),
          )
        }
      }
      animals = [...new Set(animals)]
      objects = [...new Set(objects)]
    } else {
      animals = contextRef.current.animals
      objects = contextRef.current.objects
      entities = contextRef.current.entities
    }

    const detectedAnimal = animals.length > 0
    animalHistoryRef.current.push(detectedAnimal)
    if (animalHistoryRef.current.length > ENTITY_HISTORY) {
      animalHistoryRef.current.shift()
    }
    const hasAnimal =
      detectedAnimal || debouncedSignal(animalHistoryRef.current)

    if (detectedAnimal) {
      animalLabelHistoryRef.current.push(animals)
      if (animalLabelHistoryRef.current.length > ENTITY_HISTORY) {
        animalLabelHistoryRef.current.shift()
      }
    }
    const primaryAnimal = hasAnimal
      ? pickPrimaryLabel(animals, animalLabelHistoryRef.current)
      : null

    const detectedObject = objects.length > 0
    objectHistoryRef.current.push(detectedObject)
    if (objectHistoryRef.current.length > ENTITY_HISTORY) {
      objectHistoryRef.current.shift()
    }
    const hasObject =
      detectedObject || debouncedSignal(objectHistoryRef.current)

    if (detectedObject) {
      objectLabelHistoryRef.current.push(objects)
      if (objectLabelHistoryRef.current.length > ENTITY_HISTORY) {
        objectLabelHistoryRef.current.shift()
      }
    }
    const primaryObject = hasObject
      ? pickPrimaryLabel(objects, objectLabelHistoryRef.current)
      : null

    let gender: GenderEstimate = 'unknown'
    let genderConfidence = 0

    if (genderEnabledRef.current && hasFace && faces.length > 0) {
      try {
        const faceapi = await loadGenderModel()
        if (!genderCanvasRef.current) {
          genderCanvasRef.current = document.createElement('canvas')
        }
        const gCanvas = genderCanvasRef.current
        const largest = faces.reduce((a, b) =>
          a.width * a.height > b.width * b.height ? a : b,
        )
        const px = Math.max(0, Math.floor(largest.x * w))
        const py = Math.max(0, Math.floor(largest.y * h))
        const pw = Math.min(w - px, Math.ceil(largest.width * w))
        const ph = Math.min(h - py, Math.ceil(largest.height * h))
        gCanvas.width = Math.max(pw, 48)
        gCanvas.height = Math.max(ph, 48)
        const gCtx = gCanvas.getContext('2d')
        if (gCtx) {
          gCtx.drawImage(canvas, px, py, pw, ph, 0, 0, gCanvas.width, gCanvas.height)
          const result = await faceapi
            .detectSingleFace(gCanvas, new faceapi.TinyFaceDetectorOptions())
            .withAgeAndGender()
          if (result) {
            gender = result.gender as GenderEstimate
            genderConfidence = result.genderProbability
          }
        }
      } catch {
        gender = 'unknown'
        genderConfidence = 0
      }

      genderHistoryRef.current.push({ gender, confidence: genderConfidence })
      if (genderHistoryRef.current.length > FACE_HISTORY) {
        genderHistoryRef.current.shift()
      }
      const settled = dominantGender(genderHistoryRef.current)
      gender = settled.gender
      genderConfidence = settled.confidence
    } else if (!genderEnabledRef.current) {
      genderHistoryRef.current = []
      gender = 'unknown'
      genderConfidence = 0
    }

    contextRef.current = {
      faceCount: faces.length,
      hasFace,
      faces,
      gender,
      genderConfidence,
      animals,
      hasAnimal,
      primaryAnimal,
      objects,
      hasObject,
      primaryObject,
      entities,
      isLoading: false,
      modelReady: true,
    }
    setVision(contextRef.current)

    return contextRef.current
  }, [videoRef])

  useEffect(() => {
    if (!active) {
      contextRef.current = { ...EMPTY_VISION }
      setVision({ ...EMPTY_VISION })
      setModelReady(false)
      faceHistoryRef.current = []
      animalHistoryRef.current = []
      objectHistoryRef.current = []
      animalLabelHistoryRef.current = []
      objectLabelHistoryRef.current = []
      genderHistoryRef.current = []
      scanCountRef.current = 0
      return
    }

    let cancelled = false

    const init = async () => {
      const loading = { ...EMPTY_VISION, isLoading: true }
      contextRef.current = loading
      setVision(loading)
      try {
        const [blaze, coco] = await Promise.all([
          loadBlazeModel(),
          loadCocoModel(),
        ])
        if (cancelled) return
        blazeModelRef.current = blaze
        cocoModelRef.current = coco
        contextRef.current = {
          ...EMPTY_VISION,
          isLoading: false,
          modelReady: true,
        }
        setVision(contextRef.current)
        setModelReady(true)
      } catch {
        if (!cancelled) {
          contextRef.current = { ...EMPTY_VISION, isLoading: false }
          setVision(contextRef.current)
        }
      }
    }

    void init()

    return () => {
      cancelled = true
      blazeModelRef.current = null
      cocoModelRef.current = null
      contextRef.current = { ...EMPTY_VISION }
      setVision({ ...EMPTY_VISION })
      setModelReady(false)
      faceHistoryRef.current = []
      animalHistoryRef.current = []
      objectHistoryRef.current = []
      animalLabelHistoryRef.current = []
      objectLabelHistoryRef.current = []
      genderHistoryRef.current = []
      scanCountRef.current = 0
    }
  }, [active])

  useEffect(() => {
    if (!active || !modelReady) return
    void analyze()
    const id = setInterval(() => void analyze(), intervalMs)
    return () => clearInterval(id)
  }, [active, modelReady, analyze, intervalMs])

  useEffect(() => {
    if (genderEnabled) void loadGenderModel()
  }, [genderEnabled])

  const getVision = useCallback(() => contextRef.current, [])

  return { getVision, analyze, vision }
}
