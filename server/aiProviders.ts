export type AIProvider = 'groq' | 'ollama' | 'gemini' | 'openai'

export interface ChatGenerationContext {
  mood: string
  motion: string
  hasFace: boolean
  primaryAnimal: string | null
  primaryObject: string | null
  audioLevel?: string
  soundHint?: string | null
  recentSpeech?: string | null
}

export interface ProviderStatus {
  provider: AIProvider
  configured: boolean
  ready: boolean
}

const SYSTEM_PROMPT = `You are one chaotic Twitch chat viewer reacting to a live stream.
Write exactly ONE short chat message (max 14 words).
Style: casual, funny, sometimes hyped CAPS, sparse emoji ok, no quotes, no explanation.
Sound like real chat — incomplete sentences are fine.`

export function getActiveProvider(): AIProvider {
  const raw = (process.env.AI_PROVIDER ?? 'groq').toLowerCase()
  if (raw === 'ollama' || raw === 'gemini' || raw === 'openai' || raw === 'groq') {
    return raw
  }
  return 'groq'
}

function hasCredentials(provider: AIProvider): boolean {
  switch (provider) {
    case 'groq':
      return Boolean(process.env.GROQ_API_KEY)
    case 'gemini':
      return Boolean(process.env.GEMINI_API_KEY)
    case 'openai':
      return Boolean(process.env.OPENAI_API_KEY)
    case 'ollama':
      return true
  }
}

async function isOllamaReachable(): Promise<boolean> {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434'
  try {
    const res = await fetch(`${baseUrl}/api/tags`, {
      signal: AbortSignal.timeout(2500),
    })
    return res.ok
  } catch {
    return false
  }
}

export async function getProviderStatus(): Promise<ProviderStatus> {
  const provider = getActiveProvider()
  const configured = hasCredentials(provider)
  let ready = configured

  if (provider === 'ollama') {
    ready = await isOllamaReachable()
  }

  return { provider, configured, ready }
}

function buildUserPrompt(context: ChatGenerationContext): string {
  const contextLines = [
    `scene mood: ${context.mood}`,
    `motion level: ${context.motion}`,
    context.hasFace ? 'a face is visible on screen' : 'no face detected',
    context.primaryAnimal ? `animal visible: ${context.primaryAnimal}` : null,
    context.primaryObject ? `object visible: ${context.primaryObject}` : null,
    context.audioLevel ? `audio level: ${context.audioLevel}` : null,
    context.soundHint ? `sound event: ${context.soundHint}` : null,
    context.recentSpeech
      ? `recent speech or dialogue heard: "${context.recentSpeech}"`
      : null,
  ]
    .filter(Boolean)
    .join('\n')

  return `React to the stream like Twitch chat.\n\nContext:\n${contextLines}`
}

function cleanMessage(text: string): string {
  return text.replace(/^["']|["']$/g, '').trim()
}

async function callOpenAICompatible(
  url: string,
  apiKey: string,
  model: string,
  userPrompt: string,
): Promise<string> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
        max_completion_tokens: 40,
      temperature: 1.1,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Provider error (${response.status}): ${err}`)
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('Empty AI response')
  return cleanMessage(text)
}

async function generateWithGroq(userPrompt: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('GROQ_API_KEY is not set')

  const model = process.env.GROQ_MODEL ?? 'openai/gpt-oss-20b'
  return callOpenAICompatible(
    'https://api.groq.com/openai/v1/chat/completions',
    apiKey,
    model,
    userPrompt,
  )
}

async function generateWithOpenAI(userPrompt: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set')

  const model = process.env.OPENAI_MODEL ?? 'gpt-4o-mini'
  return callOpenAICompatible(
    'https://api.openai.com/v1/chat/completions',
    apiKey,
    model,
    userPrompt,
  )
}

async function generateWithOllama(userPrompt: string): Promise<string> {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434'
  const model = process.env.OLLAMA_MODEL ?? 'llama3.2'

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      stream: false,
      options: { temperature: 1.1, num_predict: 40 },
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Ollama error (${response.status}): ${err}`)
  }

  const data = (await response.json()) as { message?: { content?: string } }
  const text = data.message?.content?.trim()
  if (!text) throw new Error('Empty Ollama response')
  return cleanMessage(text)
}

async function generateWithGemini(userPrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set')

  const model = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite'
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          maxOutputTokens: 40,
          temperature: 1.1,
        },
      }),
    },
  )

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Gemini error (${response.status}): ${err}`)
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
  if (!text) throw new Error('Empty Gemini response')
  return cleanMessage(text)
}

export async function generateChatMessage(
  context: ChatGenerationContext,
): Promise<string> {
  const userPrompt = buildUserPrompt(context)
  const provider = getActiveProvider()

  switch (provider) {
    case 'groq':
      return generateWithGroq(userPrompt)
    case 'ollama':
      return generateWithOllama(userPrompt)
    case 'gemini':
      return generateWithGemini(userPrompt)
    case 'openai':
      return generateWithOpenAI(userPrompt)
  }
}
