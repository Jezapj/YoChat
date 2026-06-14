# YoChat

A Twitch-style live reaction chat that streams emotes and messages in response to your video content.

## Features

- **Screen share** or **upload a video** as the main content source
- Optional **webcam overlay** in the corner (PiP style)
- **Live chat simulation** that reacts to brightness, motion, and color in the video
- **Face detection** (BlazeFace) drives on-camera chat roasts with debouncing and cooldowns
- **Edgy Chat** toggle — optional gender-specific templates when confidence is high (falls back to neutral)
- **Vision Debug** overlay to see face bounding boxes
- Twitch-inspired UI with red / white / black theming and subtle glow effects

## Getting Started

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## How It Works

### Pixel analysis (fast, ~800ms)
- **Brightness** — dark/bright scene reactions
- **Motion** — action/hype bursts
- **Red dominance** — hype messages

### Vision analysis (slower, ~2s — emulates chat latency)
- **BlazeFace** detects faces in the video frame
- Faces must appear in 2 of the last 3 scans before chat reacts (debounce)
- Face-modifier messages have a ~12s cooldown to avoid spam
- With **Edgy Chat** on, a gender model runs on the largest face crop; low confidence → neutral lines

### Chat modifiers
When a face is detected, chat may pull from modifier pools instead of mood pools:
- **Neutral** (default): "bro is on cam", "we can see you lol"
- **Male / Female** (Edgy Chat + high confidence): "L Mans", "M'lady", `SON KEKW`, etc.

## Tech

- React 19 + TypeScript + Vite
- TensorFlow.js + BlazeFace for face detection
- face-api (lazy-loaded) for optional gender estimation
- Canvas-based pixel analysis (no backend required)

## Controls

| Control | Description |
|---------|-------------|
| Webcam | PiP webcam overlay |
| Edgy Chat | Gender-specific face roasts (off by default) |
| Vision Debug | Show face detection boxes on video |
| Clear Chat | Reset the chat feed |
