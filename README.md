# YoChat

A Twitch-style live reaction chat that streams emotes and messages in response to your video content.

## Features

- **Screen share** or **upload a video** as the main content source
- Optional **webcam overlay** in the corner (PiP style)
- **Live chat simulation** that reacts to brightness, motion, and color in the video
- **Face detection** (BlazeFace) drives on-camera chat roasts
- **Animal & object detection** (COCO-SSD) triggers pet/object reaction lines
- **AI Chat** — optional GPT-4o-mini highlight messages (server-side API key)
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

### AI Chat setup

1. Copy `.env.example` to `.env`
2. Add your `OPENAI_API_KEY`
3. Run `npm run dev:full`
4. Toggle **AI Chat** in the toolbar

AI messages appear as highlighted chat lines every ~18–28s alongside the template chat. About 35% of AI requests include a screenshot for vision context.

### Production

```bash
npm run build
npm start
```

Serves the built app and API on port 3001 (set `PORT` in `.env`).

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
- Express API proxy for OpenAI (keeps API key off the client)
- face-api (lazy-loaded) for optional gender estimation

## Controls

| Control | Description |
|---------|-------------|
| Webcam | PiP webcam overlay |
| AI Chat | GPT highlight messages (needs API server + key) |
| Edgy Chat | Gender-specific face roasts |
| Vision Debug | Detection boxes — red face, yellow animal, blue object |
| Clear Chat | Reset the chat feed |
