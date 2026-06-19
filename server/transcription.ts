export interface TranscriptionResult {
  text: string | null
}

export async function transcribeWithGroq(
  audioBase64: string,
  mimeType: string,
): Promise<string | null> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return null

  const model = process.env.GROQ_WHISPER_MODEL ?? 'whisper-large-v3-turbo'
  const buffer = Buffer.from(audioBase64, 'base64')
  const ext = mimeType.includes('webm') ? 'webm' : 'wav'

  const form = new FormData()
  form.append('file', new Blob([buffer], { type: mimeType }), `clip.${ext}`)
  form.append('model', model)
  form.append('response_format', 'json')
  form.append('temperature', '0')

  const response = await fetch(
    'https://api.groq.com/openai/v1/audio/transcriptions',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    },
  )

  if (!response.ok) {
    const err = await response.text()
    console.error('Groq transcription error:', err)
    return null
  }

  const data = (await response.json()) as { text?: string }
  const text = data.text?.trim()
  return text || null
}

export function isTranscriptionAvailable(): boolean {
  return Boolean(process.env.GROQ_API_KEY)
}
