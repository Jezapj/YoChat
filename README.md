# YoChat

A Twitch-style live reaction chat that streams emotes and messages in response to your video content.

## Features

- **Screen share** or **upload a video** as the main content source
- Optional **webcam overlay** in the corner (PiP style)
- **Live chat simulation** that reacts to brightness, motion, and color in the video
- **Face detection** (BlazeFace) drives on-camera chat roasts
- **Animal & object detection** (COCO-SSD) triggers pet/object reaction lines
- **AI Chat** — optional highlight messages via Groq, Ollama, Gemini, or OpenAI
- **Edgy Chat** toggle — optional gender-specific face roasts
- **Vision Debug** overlay with color-coded bounding boxes
- Twitch-inspired red / white / black UI

## Getting Started

```bash
npm install
npm run dev:full
```

Open **http://localhost:5173**

- `npm run dev` — frontend only (templates + vision, no AI)
- `npm run dev:full` — frontend + API server (required for AI Chat)

### AI Chat setup (Groq recommended — free tier)

1. Copy `.env.example` to `.env`
2. Set `AI_PROVIDER=groq` and add your `GROQ_API_KEY` from [console.groq.com](https://console.groq.com)
3. Run `npm run dev:full`
4. Toggle **AI Chat** in the toolbar

AI messages appear as highlighted chat lines every ~18–28s. The model receives text context from mood, vision detections (face, animal, object), and **audio** (volume, sound hints, and transcribed speech).

### Audio context

- **Screen share** — enable "Share tab/system audio" when prompted
- **Uploaded videos** — uses the video's audio track automatically
- **Sound analysis** — detects loud moments, bass-heavy audio, dialogue-like activity
- **Speech transcription** — Groq Whisper (`GROQ_API_KEY`) records ~4.5s clips every 12s
- **Fallback** — browser speech recognition (mic) when Groq transcription isn't available

### Other AI providers

Set `AI_PROVIDER` in `.env`:

| Provider | Key / setup | Cost |
|----------|-------------|------|
| `groq` (default) | `GROQ_API_KEY` | Free tier |
| `ollama` | Run `ollama pull llama3.2` locally | Free |
| `gemini` | `GEMINI_API_KEY` | Free tier |
| `openai` | `OPENAI_API_KEY` | Paid |

### Production (Render / Railway)

```bash
npm run build
npm start
```

Serves the built app and API on `PORT` (Render sets this automatically).

**Render setup:**
1. New **Web Service** → connect repo
2. Build command: `npm install && npm run build`
3. Start command: `npm start`
4. Add env vars from `.env.example` (`GROQ_API_KEY`, `AI_PROVIDER`, etc.)

### Rate limiting

AI routes are rate-limited **per IP** to protect your API keys:

| Route | Default limit |
|-------|----------------|
| `POST /api/chat` | 12 requests / minute |
| `POST /api/transcribe` | 8 requests / minute |

Tune via env: `RATE_LIMIT_CHAT_MAX`, `RATE_LIMIT_TRANSCRIBE_MAX`, and `*_WINDOW_MS`.

429 responses include `Retry-After` and `X-RateLimit-*` headers. Normal single-user AI Chat stays well under these limits.

Optional: set `CORS_ORIGIN` to your Render URL in production.
## How It Works

### Pixel analysis (~800ms)
Brightness, motion, and red dominance drive mood-based template chat.

### Vision analysis (~1.2s)
- **BlazeFace** — faces every scan
- **COCO-SSD** — animals/objects every other scan

### Chat modifier priority
1. Face → 2. Animal → 3. Object → 4. Mood templates → 5. AI highlights (optional)

## Tech

- React 19 + TypeScript + Vite
- TensorFlow.js (BlazeFace + COCO-SSD)
- Express API with pluggable AI providers (keys stay server-side)
- face-api (lazy-loaded) for optional gender estimation

## Controls

| Control | Description |
|---------|-------------|
| Webcam | PiP webcam overlay |
| AI Chat | AI highlight messages (needs API server + provider key) |
| Edgy Chat | Gender-specific face roasts |
| Vision Debug | Detection boxes — red face, yellow animal, blue object |
| Clear Chat | Reset the chat feed |
