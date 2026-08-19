import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { existsSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import {
  type ChatGenerationContext,
  generateChatMessage,
  getActiveProvider,
  getProviderStatus,
} from './aiProviders.ts'
import { chatRateLimit, sceneRateLimit, transcribeRateLimit } from './rateLimit.ts'
import { generateSceneChats } from './sceneChat.ts'
import { isTranscriptionAvailable, transcribeWithGroq } from './transcription.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3001

const corsOrigin = process.env.CORS_ORIGIN
const app = express()
app.set('trust proxy', 1)
app.use(
  cors(
    corsOrigin
      ? { origin: corsOrigin.split(',').map((o) => o.trim()) }
      : undefined,
  ),
)
app.use(express.json({ limit: '4mb' }))

app.get('/api/health', async (_req, res) => {
  const status = await getProviderStatus()
  res.json({
    ok: true,
    ai: status.ready,
    provider: status.provider,
    configured: status.configured,
    transcription: isTranscriptionAvailable(),
  })
})

app.post('/api/transcribe', transcribeRateLimit, async (req, res) => {
  if (!isTranscriptionAvailable()) {
    res.status(503).json({ error: 'Transcription requires GROQ_API_KEY' })
    return
  }

  const { base64, mimeType } = req.body as {
    base64?: string
    mimeType?: string
  }

  if (!base64 || !mimeType) {
    res.status(400).json({ error: 'Missing audio payload' })
    return
  }

  try {
    const text = await transcribeWithGroq(base64, mimeType)
    res.json({ text })
  } catch (err) {
    console.error('Transcription error:', err)
    res.status(502).json({ error: 'Transcription failed' })
  }
})

app.post('/api/scene', sceneRateLimit, async (req, res) => {
  const status = await getProviderStatus()
  if (!status.ready) {
    res.status(503).json({
      error: `AI provider "${status.provider}" is not ready — check your .env`,
    })
    return
  }

  const body = req.body as ChatGenerationContext & { image?: string }
  const image =
    typeof body.image === 'string' && body.image.length > 80
      ? body.image
      : undefined

  try {
    const result = await generateSceneChats(body, image)
    res.json(result)
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Scene analysis failed'
    console.error('Scene API error:', err)
    res.status(502).json({ error: detail.slice(0, 400) })
  }
})

app.post('/api/chat', chatRateLimit, async (req, res) => {
  const status = await getProviderStatus()
  if (!status.ready) {
    res.status(503).json({
      error: `AI provider "${status.provider}" is not ready — check your .env`,
    })
    return
  }

  const body = req.body as ChatGenerationContext

  try {
    const message = await generateChatMessage(body)
    res.json({ message })
  } catch (err) {
    console.error('Chat API error:', err)
    res.status(502).json({ error: 'AI provider request failed' })
  }
})

if (existsSync(path.join(__dirname, '../dist'))) {
  const distPath = path.join(__dirname, '../dist')
  app.use(express.static(distPath))
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

app.listen(PORT, async () => {
  const status = await getProviderStatus()
  console.log(`YoChat API listening on http://localhost:${PORT}`)
  console.log(
    `AI chat: ${status.ready ? 'ready' : 'not ready'} (provider: ${getActiveProvider()})`,
  )
})
