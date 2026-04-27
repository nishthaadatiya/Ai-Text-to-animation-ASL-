# Frontend Guide

The frontend lives in two places — a **legacy plain HTML/JS** version and the main **React web-app**. Use the React web-app (`web-app/`) for all new work.

---

## Quick Start

### Windows
```bash
# 1. Start the Flask backend first (port 5000)
cd ai-sl
venv\Scripts\python app.py

# 2. Start the React dev server (port 8080)
cd web-app
npm run dev
```

### Mac / Linux
```bash
# 1. Start the Flask backend
cd ai-sl
source venv/bin/activate
python app.py

# 2. Start the React dev server
cd web-app
npm install        # only needed first time
npm run dev
```

Open **http://localhost:8080/translate** in your browser.

---

## Project Structure

```
web-app/
├── src/
│   ├── pages/
│   │   ├── Translate.tsx     ← Main ASL translator page (text → video)
│   │   ├── Index.tsx         ← Landing page
│   │   ├── About.tsx
│   │   ├── Practice.tsx
│   │   └── Extension.tsx
│   ├── components/
│   │   ├── Header.tsx        ← Nav bar with Translate link
│   │   └── Footer.tsx
│   └── App.tsx               ← Routes config
│
frontend/                     ← Legacy HTML/JS (for debugging only)
├── index.html
├── app.js
└── style.css
```

---

## Translate Page (`/translate`)

The main page — type English text, get a stitched ASL animation video.

### What it does (in order):

| Step | What happens |
|------|-------------|
| 1 | POST `/api/text-to-asl-gloss` → Gemini converts English → ASL gloss like `[I] [LOVE] [YOU]` |
| 2 | For each `[PHRASE]`, POST `/api/word-to-video` → local vector search finds the R2 video URL |
| 3 | POST `/api/generate-asl-video` → Flask stitches clips → returns local video URL |
| 4 | Video player renders the result |

### Quick-test chips

The page has 6 example buttons pre-tested for maximum word coverage:

| Chip | Text | Signs matched |
|------|------|--------------|
| 🐕 Girl & Dog | "Girl see dog run fast. She laugh happy." | 8/8 (100%) |
| 🍳 Family Meal | "Mother cook food. Family eat together happy." | 7/7 (100%) |
| 🧒 Boy & Dog | "Boy play outside. Find dog bring home together." | 8/8 (100%) |
| ❤️ I love you | "I love you" | 3/3 (100%) |

### Adding / changing example stories

Edit the `EXAMPLE_PHRASES` array at the top of `web-app/src/pages/Translate.tsx`:

```tsx
const EXAMPLE_PHRASES = [
  { label: '🐕 Girl & Dog', text: 'Girl see dog run fast. She laugh happy.' },
  // Add more here — keep phrases short and use common words
];
```

> **Tip:** Only use words from the 1,947-word database. Run a debug check at `POST /api/debug-pipeline` to see which phrases match before adding.

---

## API Base URL

The frontend points to `http://localhost:5000` (hardcoded in `Translate.tsx` line 14). Change this if you deploy the backend elsewhere.

```tsx
const API_BASE_URL = 'http://localhost:5000';
```

---

## Key API Endpoints (called from frontend)

| Method | Endpoint | Payload | Returns |
|--------|----------|---------|---------|
| POST | `/api/text-to-asl-gloss` | `{ text }` | `{ gloss, success }` |
| POST | `/api/word-to-video` | `{ query }` | `{ match, video_url, matching_word, similarity }` |
| POST | `/api/generate-asl-video` | `{ video_urls[], text }` | `{ video_url, sign_count }` |
| POST | `/api/debug-pipeline` | `{ text }` | Step-by-step diagnostic results |
| GET | `/api/health` | — | `{ status: "healthy" }` |
