# YoChat

A Twitch-style live reaction chat that streams emotes and messages in response to your video content.

## Features

- **Screen share** or **upload a video** as the main content source
- Optional **webcam overlay** in the corner (PiP style)
- **Live chat simulation** that reacts to brightness, motion, and color in the video
- **Face detection** (BlazeFace) drives on-camera chat roasts with debouncing and cooldowns
- **Animal & object detection** (COCO-SSD) triggers pet/object reaction lines
- **Edgy Chat** toggle — optional gender-specific templates when confidence is high (falls back to neutral)
- **Vision Debug** overlay to see face, animal, and object bounding boxes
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

### Vision analysis (slower, ~1.2s — emulates chat latency)
- **BlazeFace** detects faces every scan
- **COCO-SSD** detects animals and objects every other scan (~2.4s)
- Debouncing prevents flickering detections from spamming chat

### Chat modifier priority
1. **Face** — person on cam lines
2. **Animal** — dog/cat/bird/etc. reactions (when no face)
3. **Object** — phone/laptop/food/etc. (when no face or animal)
4. **Mood** — brightness/motion-based fallback pools

### Chat modifiers
- **Neutral face** (default): "bro is on cam", "we can see you lol"
- **Male / Female** (Edgy Chat + high confidence): "L Mans", "M'lady", etc.
- **Animals**: "IS THAT A DOG", "CAT", "birb detected"
- **Objects**: "bro on his phone", "hydration check", "mukbang arc"

## Tech

- React 19 + TypeScript + Vite
- TensorFlow.js + BlazeFace + COCO-SSD for vision
- face-api (lazy-loaded) for optional gender estimation
- Canvas-based pixel analysis (no backend required)

## Controls

| Control | Description |
|---------|-------------|
| Webcam | PiP webcam overlay |
| Edgy Chat | Gender-specific face roasts (off by default) |
| Vision Debug | Show detection boxes on video |
| Clear Chat | Reset the chat feed |
