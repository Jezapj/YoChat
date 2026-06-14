# YoChat

A Twitch-style live reaction chat that streams emotes and messages in response to your video content.

## Features

- **Screen share** or **upload a video** as the main content source
- Optional **webcam overlay** in the corner (PiP style)
- **Live chat simulation** that reacts to brightness, motion, and color in the video
- Twitch-inspired UI with red / white / black theming and subtle glow effects

## Getting Started

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## How It Works

The app samples video frames on a low-res canvas and analyzes:

- **Brightness** — dark scenes trigger spooky/confused reactions; bright scenes get flashbang jokes
- **Motion** — fast movement triggers hype/action chat bursts
- **Red dominance** — red-heavy frames amp up hype messages

Chat messages are drawn from mood-specific pools with randomized usernames, badges, and emotes.

## Tech

- React 19 + TypeScript + Vite
- Canvas-based frame analysis (no backend required)
