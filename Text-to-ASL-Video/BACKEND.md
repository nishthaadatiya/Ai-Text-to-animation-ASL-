# Backend Guide

The backend is a Flask API (`app.py`) that connects a local ASL ML model → local vector search → MediaPipe video generation.

---

## Quick Start

### Windows
```bash
cd ai-sl
venv\Scripts\python app.py
# Runs on http://localhost:5000
```

### Mac / Linux
```bash
cd ai-sl
python3 -m venv venv          # create venv if not already done
source venv/bin/activate
pip install -r requirements.txt
python app.py
# Runs on http://localhost:5000
```

> **Mac note:** If MediaPipe or OpenCV fail to install, try:
> ```bash
> pip install --upgrade pip setuptools wheel
> pip install mediapipe opencv-python
> ```
> On Apple Silicon (M1/M2/M3), use `mediapipe>=0.10.30` — it ships native ARM wheels.

---

## Environment Variables

`.env` file in the project root:

```env
GEMINI_API_KEY=your_key_here
OLLAMA_CHAT_API_URL=http://localhost:11434/api/chat   # optional
```

> **Important:** No spaces around `=`. Use `KEY=VALUE` not `KEY = VALUE`.

---

## Architecture

```
User text
    │
    ▼
app.py  (/api/text-to-asl-gloss)
    │  Uses: src/backend/asl_gloss_gemini.py
    │  Model: Local ASL ML model (Gemini API in backend — not exposed to users)
    │  Output: "[I] [LOVE] [YOU]"
    │
    ▼
app.py  (/api/word-to-video)
    │  Uses: src/backend/local_vector_search.py
    │  Data: src/backend/wlasl_vectors.csv  (1,947 words + embeddings + R2 URLs)
    │  Step 1: Exact string match (instant)
    │  Step 2: Word2Vec similarity search (slow on first call, ~60s model load)
    │  Output: R2 video URL (https://pub-xxx.r2.dev/word.mp4)
    │
    ▼
app.py  (/api/generate-asl-video)
    │  Uses: src/video_generation/fixed_video_gen.py
    │  Downloads source clips → temp_videos/
    │  Extracts MediaPipe keypoints → renders stick-figure frames
    │  Stitches clips → generated_videos/asl_TIMESTAMP.mp4
    │  Output: /api/serve-generated-video/filename.mp4
    │
    ▼
app.py  (/api/serve-generated-video/<filename>)
    Streams the generated MP4 to the browser (supports range requests)
```

---

## Source Files

| File | Purpose |
|------|---------|
| `app.py` | Flask app — all API routes |
| `src/backend/asl_gloss_gemini.py` | `ASLGlossConverterGemini` class — calls Gemini to get ASL gloss |
| `src/backend/local_vector_search.py` | `LocalVectorSearch` class — CSV-backed word→video lookup |
| `src/backend/wlasl_vectors.csv` | 1,947 ASL words with Word2Vec embeddings and R2 video URLs |
| `src/video_generation/fixed_video_gen.py` | Full video pipeline: keypoint extraction → rendering → stitching |
| `src/video_generation/models/` | Downloaded MediaPipe `.task` model files |

---

## All API Endpoints

### `POST /api/text-to-asl-gloss`
Converts English text to ASL gloss using Gemini.

```json
// Request
{ "text": "I love you" }

// Response
{ "success": true, "gloss": "[I] [LOVE] [YOU]" }
```

### `POST /api/word-to-video`
Looks up a single word/phrase in the local vector database.

```json
// Request
{ "query": "love" }

// Response
{
  "match": true,
  "matching_word": "love",
  "video_url": "https://pub-xxx.r2.dev/love.mp4",
  "similarity": 1.0
}
```

### `POST /api/generate-asl-video`
Downloads source clips and generates a stitched output video.

```json
// Request
{ "video_urls": ["https://...i.mp4", "https://...love.mp4"], "text": "i love" }

// Response  
{ "success": true, "video_url": "/api/serve-generated-video/asl_20260226_123456.mp4", "sign_count": 2 }
```

### `POST /api/debug-pipeline`
Runs all 5 pipeline steps and returns detailed diagnostics — use this to troubleshoot.

```json
// Request
{ "text": "Hello" }

// Response
{
  "success": true,
  "steps": [
    { "step": 1, "name": "Check Gemini API Key", "status": "success" },
    { "step": 2, "name": "Text to ASL Gloss", "status": "success", "detail": "[HELLO]" },
    { "step": 3, "name": "Extract Phrases", "status": "success", "detail": ["HELLO"] },
    { "step": 4, "name": "Vector Search", "status": "success", "detail": "1/1 matched" },
    { "step": 5, "name": "Check Video URLs", "status": "success", "detail": "1/1 accessible" }
  ],
  "gloss": "[HELLO]",
  "video_urls": ["https://..."]
}
```

### `GET /api/health`
Simple health check.

```json
{ "status": "healthy", "message": "Text extraction API is running" }
```

---

## Local Vector Search

`src/backend/local_vector_search.py` — `LocalVectorSearch` class

**CSV format** (`wlasl_vectors.csv`):
```
word, video_path, embedding_dim_0, embedding_dim_1, ... embedding_dim_299
```

**Search priority:**
1. **Exact match** — `query.lower() == word` → returns instantly, similarity `1.0`
2. **Word2Vec similarity** — loads Google News 300d model (~1.5GB), finds closest word in vocab

> The Word2Vec model takes ~60 seconds to load on first call. Subsequent calls are instant (cached in memory).

---

## Known Limitations

| Issue | Notes |
|-------|-------|
| Compound ASL signs like `HOW_ARE_YOU` | Not in the 1,947-word database — use individual words |
| Word2Vec first call latency | ~60s — model loads from `~/gensim-data/` |
| `moviepy` not installed | GIF conversion disabled — MP4 only |
| `PyPDF2` not installed | Document parsing disabled |
