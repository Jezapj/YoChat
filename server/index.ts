import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { existsSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3001
const OPENAI_API_KEY = process.env.OPENAI_API_KEY

interface ChatRequestBody {
  mood: string
  motion: string
  hasFace: boolean
  primaryAnimal: string | null
  primaryObject: string | null
  image?: string
}

const app = express()
app.use(cors())
app.use(express.json({ limit: '2mb' }))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ai: Boolean(OPENAI_API_KEY) })
})

app.post('/api/chat', async (req, res) => {
  if (!OPENAI_API_KEY) {
    res.status(503).json({ error: 'OPENAI_API_KEY is not configured on the server' })
    return
  }

  const body = req.body as ChatRequestBody
  const {
    mood,
    motion,
    hasFace,
    primaryAnimal,
    primaryObject,
    image,
  } = body

  const contextLines = [
    `scene mood: ${mood}`,
    `motion level: ${motion}`,
    hasFace ? 'a face is visible on screen' : 'no face detected',
    primaryAnimal ? `animal visible: ${primaryAnimal}` : null,
    primaryObject ? `object visible: ${primaryObject}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  const systemPrompt = `You are one chaotic Twitch chat viewer reacting to a live stream.
Write exactly ONE short chat message (max 14 words).
Style: casual, funny, sometimes hyped CAPS, sparse emoji ok, no quotes, no explanation.
Sound like real chat — incomplete sentences are fine.`

  const userText = image
    ? `React to this stream screenshot like Twitch chat.\n\nContext:\n${contextLines}`
    : `React to the stream like Twitch chat.\n\nContext:\n${contextLines}`

  const userContent: Array<
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string } }
  > = [{ type: 'text', text: userText }]

  if (image) {
    userContent.push({
      type: 'image_url',
      image_url: { url: `data:image/jpeg;base64,${image}` },
    })
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: 40,
        temperature: 1.1,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      }),
    })

    if (!response.ok) {
      const err = await response.text()
      console.error('OpenAI error:', err)
      res.status(502).json({ error: 'AI provider request failed' })
      return
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const text = data.choices?.[0]?.message?.content?.trim()

    if (!text) {
      res.status(502).json({ error: 'Empty AI response' })
      return
    }

    res.json({ message: text.replace(/^["']|["']$/g, '') })
  } catch (err) {
    console.error('Chat API error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

if (existsSync(path.join(__dirname, '../dist'))) {
  const distPath = path.join(__dirname, '../dist')
  app.use(express.static(distPath))
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`YoChat API listening on http://localhost:${PORT}`)
  console.log(`AI chat: ${OPENAI_API_KEY ? 'enabled' : 'disabled (set OPENAI_API_KEY)'}`)
})
