import type { AIProvider, ChatGenerationContext } from './aiProviders.ts'
import { getActiveProvider } from './aiProviders.ts'

const DESCRIBE_PROMPT = `Describe this livestream screenshot in 2-3 concrete sentences.
Focus on what is actually visible: people, actions, objects, setting, on-screen text, game UI, facial expressions.
Do not write chat messages. Do not speculate wildly. No quotes around the whole description.`

const CHAT_FROM_SCENE_PROMPT = `Write 3 to 5 unique Twitch chat reactions to the scene.
Each message: max 12 words, casual/funny, sparse emoji.
Reply with JSON only: {"messages":["line one","line two","line three"]}`

function buildContextBlock(context: ChatGenerationContext): string {
  return [
    `scene mood: ${context.mood}`,
    `motion: ${context.motion}`,
    context.hasFace ? 'face visible' : null,
    context.primaryAnimal ? `animal: ${context.primaryAnimal}` : null,
    context.primaryObject ? `object: ${context.primaryObject}` : null,
    context.audioLevel ? `audio: ${context.audioLevel}` : null,
    context.soundHint ? `sound: ${context.soundHint}` : null,
    context.recentSpeech
      ? `recent speech: "${context.recentSpeech}"`
      : null,
  ]
    .filter(Boolean)
    .join('\n')
}

function cleanLine(text: string): string {
  return text
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^\d+[\).\s-]+/, '')
    .trim()
}

function stripThinking(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<\/?think>/gi, '')
    .trim()
}

const META_LINE =
  /\b(json array|system message|developer message|instruction|return only|chatgpt|enable_thinking|word count|max 12 words|let'?s parse|let'?s produce|check length|the user is|you are simulating|scene:)\b/i

function isChatWorthy(line: string): boolean {
  if (!line || line.length > 72) return false
  const words = line.split(/\s+/).filter(Boolean)
  if (words.length === 0 || words.length > 14) return false
  if (META_LINE.test(line)) return false
  if (/^scene:/i.test(line)) return false
  return true
}

function looksLikeReasoning(text: string): boolean {
  const lower = text.toLowerCase()
  return (
    lower.includes('<think') ||
    lower.includes('the user is giving') ||
    lower.includes('you are simulating') ||
    lower.includes('return only a json') ||
    lower.includes('developer message') ||
    lower.includes('we have system message')
  )
}

export function parseChatLines(raw: string): string[] {
  const trimmed = stripThinking(raw)
  if (looksLikeReasoning(trimmed) && !trimmed.trim().startsWith('[') && !trimmed.trim().startsWith('{')) {
    return []
  }

  const jsonSlice = trimmed.match(/\[[\s\S]*?\]|\{[\s\S]*\}/)
  const candidate = jsonSlice ? jsonSlice[0] : trimmed

  try {
    const parsed = JSON.parse(candidate) as unknown
    const list = Array.isArray(parsed)
      ? parsed
      : parsed &&
          typeof parsed === 'object' &&
          Array.isArray((parsed as { messages?: unknown }).messages)
        ? (parsed as { messages: unknown[] }).messages
        : null
    if (list) {
      return list
        .map((item) => cleanLine(String(item)))
        .filter(isChatWorthy)
        .slice(0, 5)
    }
  } catch {
    // ignore non-JSON
  }

  return []
}

function hasGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim()
  return Boolean(key) && key !== 'your-key-here'
}

export function getVisionProvider(): AIProvider {
  const raw = (process.env.VISION_PROVIDER ?? 'auto').toLowerCase()
  if (raw === 'gemini' || raw === 'groq' || raw === 'openai' || raw === 'ollama') {
    return raw
  }
  if (hasGeminiKey()) return 'gemini'
  return getActiveProvider()
}

function groqChatFallbacks(): string[] {
  return [
    process.env.GROQ_MODEL,
    'openai/gpt-oss-20b',
    'openai/gpt-oss-120b',
  ].filter((id, i, arr): id is string => Boolean(id) && arr.indexOf(id) === i)
}

function groqVisionFallbacks(): string[] {
  return [
    process.env.GROQ_VISION_MODEL,
    'qwen/qwen3.6-27b',
  ].filter((id, i, arr): id is string => Boolean(id) && arr.indexOf(id) === i)
}

let groqVisionBlockedUntil = 0
let groqVisionInFlight = false

interface GroqChatOptions {
  json?: boolean
}

async function groqChatOnce(
  messages: unknown[],
  model: string,
  maxTokens: number,
  options: GroqChatOptions = {},
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('GROQ_API_KEY is not set')

  const isQwen = model.includes('qwen')
  const isGptOss = model.includes('gpt-oss')

  const body: Record<string, unknown> = {
    model,
    max_completion_tokens: maxTokens,
    temperature: 0.9,
    messages,
  }

  if (isQwen) {
    body.reasoning_effort = 'none'
    body.reasoning_format = 'hidden'
  }
  if (isGptOss) {
    body.include_reasoning = false
    body.reasoning_effort = 'low'
  }
  if (options.json) {
    body.response_format = { type: 'json_object' }
    if (isQwen) body.reasoning_format = 'hidden'
  }

  const response = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  )

  if (!response.ok) {
    const body = await response.text()
    if (response.status === 429) {
      const waitMatch = body.match(/try again in ([\d.]+)s/i)
      const waitSec = waitMatch ? Number(waitMatch[1]) : 8
      groqVisionBlockedUntil = Date.now() + Math.ceil((waitSec + 1) * 1000)
    }
    throw new Error(`Groq error (${response.status}): ${body}`)
  }

  const data = (await response.json()) as {
    choices?: {
      message?: { content?: string; reasoning?: string }
    }[]
  }
  const text = stripThinking(data.choices?.[0]?.message?.content?.trim() ?? '')
  if (!text) throw new Error('Empty Groq response')
  return text
}

async function groqChat(
  messages: unknown[],
  models: string[],
  maxTokens: number,
  options: GroqChatOptions = {},
): Promise<string> {
  let lastError: unknown
  for (const model of models) {
    try {
      return await groqChatOnce(messages, model, maxTokens, options)
    } catch (err) {
      lastError = err
      const message = err instanceof Error ? err.message : String(err)
      if (
        !message.includes('model_not_found') &&
        !message.includes('(404)') &&
        !message.includes('reasoning_') &&
        !message.includes('include_reasoning') &&
        !message.includes('response_format')
      ) {
        throw err
      }
      console.warn(`Groq request failed (${model}): ${message.slice(0, 180)}`)
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('All Groq models failed')
}

async function openaiChat(
  messages: unknown[],
  model: string,
  maxTokens: number,
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set')

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature: 0.9,
      messages,
    }),
  })

  if (!response.ok) {
    throw new Error(
      `OpenAI error (${response.status}): ${await response.text()}`,
    )
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('Empty OpenAI response')
  return text
}

function geminiModelFallbacks(): string[] {
  return [
    process.env.GEMINI_MODEL,
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.6-flash',
  ].filter((id, i, arr): id is string => Boolean(id) && arr.indexOf(id) === i)
}

async function geminiGenerateOnce(
  model: string,
  parts: { text?: string; inlineData?: { mimeType: string; data: string } }[],
  maxTokens: number,
  system?: string,
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set')

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(system
          ? { systemInstruction: { parts: [{ text: system }] } }
          : {}),
        contents: [{ role: 'user', parts }],
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.9 },
      }),
    },
  )

  if (!response.ok) {
    throw new Error(
      `Gemini error (${response.status}): ${await response.text()}`,
    )
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
  if (!text) throw new Error('Empty Gemini response')
  return text
}

async function geminiGenerate(
  parts: { text?: string; inlineData?: { mimeType: string; data: string } }[],
  maxTokens: number,
  system?: string,
): Promise<string> {
  let lastError: unknown
  for (const model of geminiModelFallbacks()) {
    try {
      return await geminiGenerateOnce(model, parts, maxTokens, system)
    } catch (err) {
      lastError = err
      const message = err instanceof Error ? err.message : String(err)
      if (
        !message.includes('(503)') &&
        !message.includes('(429)') &&
        !message.includes('(404)') &&
        !message.includes('UNAVAILABLE') &&
        !message.includes('high demand')
      ) {
        throw err
      }
      console.warn(`Gemini ${model} unavailable, trying next: ${message.slice(0, 160)}`)
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('Gemini request failed')
}

async function ollamaChat(
  messages: { role: string; content: string; images?: string[] }[],
  model: string,
): Promise<string> {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434'
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      options: { temperature: 0.9, num_predict: 160 },
    }),
  })

  if (!response.ok) {
    throw new Error(
      `Ollama error (${response.status}): ${await response.text()}`,
    )
  }

  const data = (await response.json()) as { message?: { content?: string } }
  const text = data.message?.content?.trim()
  if (!text) throw new Error('Empty Ollama response')
  return text
}

function visionUserContent(prompt: string, image?: string) {
  if (!image) return prompt
  return [
    { type: 'text', text: prompt },
    {
      type: 'image_url',
      image_url: { url: `data:image/jpeg;base64,${image}` },
    },
  ]
}

async function describeScene(
  provider: AIProvider,
  context: ChatGenerationContext,
  image?: string,
): Promise<string> {
  const extra = buildContextBlock(context)
  const prompt = image
    ? `${DESCRIBE_PROMPT}\n\nExtra detector hints:\n${extra}`
    : `No screenshot available. Infer a short scene description from these detector hints only:\n${extra}`

  switch (provider) {
    case 'groq':
      return groqChat(
        [{ role: 'user', content: visionUserContent(prompt, image) }],
        image ? groqVisionFallbacks() : groqChatFallbacks(),
        160,
      )
    case 'openai': {
      const model = image
        ? (process.env.OPENAI_VISION_MODEL ?? 'gpt-4o-mini')
        : (process.env.OPENAI_MODEL ?? 'gpt-4o-mini')
      return openaiChat(
        [{ role: 'user', content: visionUserContent(prompt, image) }],
        model,
        180,
      )
    }
    case 'gemini':
      return geminiGenerate(
        image
          ? [
              { text: prompt },
              { inlineData: { mimeType: 'image/jpeg', data: image } },
            ]
          : [{ text: prompt }],
        180,
      )
    case 'ollama': {
      const visionModel =
        process.env.OLLAMA_VISION_MODEL ?? 'llava'
      const textModel = process.env.OLLAMA_MODEL ?? 'llama3.2'
      return ollamaChat(
        [
          {
            role: 'user',
            content: prompt,
            ...(image ? { images: [image] } : {}),
          },
        ],
        image ? visionModel : textModel,
      )
    }
  }
}

async function chatsFromScene(
  provider: AIProvider,
  scene: string,
  context: ChatGenerationContext,
): Promise<string[]> {
  const userPrompt = `Scene:\n${scene}\n\nDetector hints:\n${buildContextBlock(context)}`

  let raw: string
  switch (provider) {
    case 'groq':
      raw = await groqChat(
        [
          { role: 'system', content: CHAT_FROM_SCENE_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        groqChatFallbacks(),
        180,
        { json: true },
      )
      break
    case 'openai':
      raw = await openaiChat(
        [
          { role: 'system', content: CHAT_FROM_SCENE_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
        220,
      )
      break
    case 'gemini':
      raw = await geminiGenerate(
        [{ text: userPrompt }],
        220,
        CHAT_FROM_SCENE_PROMPT,
      )
      break
    case 'ollama':
      raw = await ollamaChat(
        [
          { role: 'system', content: CHAT_FROM_SCENE_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        process.env.OLLAMA_MODEL ?? 'llama3.2',
      )
      break
  }

  const lines = parseChatLines(raw)
  if (lines.length === 0) {
    throw new Error('Scene chat produced no messages')
  }
  return lines
}

export interface SceneChatResult {
  scene: string
  messages: string[]
}

export async function generateSceneChats(
  context: ChatGenerationContext,
  image?: string,
): Promise<SceneChatResult> {
  const provider = getActiveProvider()
  const visionProvider = image ? getVisionProvider() : provider
  const skipGroqVision =
    Boolean(image) &&
    visionProvider === 'groq' &&
    (groqVisionInFlight || Date.now() < groqVisionBlockedUntil)
  const frame = skipGroqVision ? undefined : image

  let scene: string
  try {
    if (visionProvider === 'groq' && frame) groqVisionInFlight = true
    scene = await describeScene(visionProvider, context, frame)
  } catch (err) {
    if (!frame) throw err
    console.warn(
      'Vision describe failed, falling back to text context:',
      err instanceof Error ? err.message.slice(0, 220) : err,
    )
    scene = await describeScene(provider, context, undefined)
  } finally {
    if (visionProvider === 'groq' && frame) groqVisionInFlight = false
  }
  if (looksLikeReasoning(scene)) {
    console.warn('Scene description looked like model reasoning; using detector hints')
    scene = `Livestream moment. ${buildContextBlock(context)}`
  }

  const messages = await chatsFromScene(provider, scene, context)
  if (messages.length === 0) {
    throw new Error('Scene chat produced no usable messages')
  }
  return { scene, messages }
}
