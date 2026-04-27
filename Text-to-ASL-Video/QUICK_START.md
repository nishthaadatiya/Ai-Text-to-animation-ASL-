# Quick Start Guide

## Animation Generation is Now Fixed! ✓

The missing MediaPipe model files have been downloaded and the system is ready to use.

## Start the Application

### Terminal 1: Backend (Flask API)
```bash
python app.py
```
Server runs on: http://localhost:5000

### Terminal 2: Frontend (React Web App)
```bash
cd web-app
npm run dev
```
Web app runs on: http://localhost:5173

## Test Animation Generation

### Option 1: Web Interface (Recommended)
1. Open http://localhost:5173 in your browser
2. Go to "Translate" page
3. Enter text: "I love you" or "Hello"
4. Click "Translate to ASL"
5. Watch the animation generate and play!

### Option 2: Test Script
```bash
python test_animation.py
```

### Option 3: API Test
```bash
curl -X POST http://localhost:5000/api/debug-pipeline \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello"}'
```

## What Was Fixed

✓ Downloaded MediaPipe pose detection model (5.5 MB)
✓ Downloaded MediaPipe hand detection model (7.5 MB)
✓ Created temp_videos/ directory for downloaded clips
✓ Created generated_videos/ directory for output
✓ Verified all dependencies are installed

## Expected Behavior

When you translate text:
1. Text converts to ASL gloss (e.g., "I love you" → "[I] [LOVE] [YOU]")
2. System finds video clips for each sign
3. MediaPipe extracts keypoints from each video
4. Stick figure animation is rendered frame-by-frame
5. Videos are stitched together with smooth transitions
6. Final animation plays in the browser

**Timing:**
- Simple word (1 sign): ~10-15 seconds
- Short phrase (3 signs): ~30-45 seconds
- First generation is slower (model initialization)

## Troubleshooting

If animation still fails, check:
1. Flask server is running: `curl http://localhost:5000/api/health`
2. Models exist: `ls src/video_generation/models/`
3. Dependencies installed: `pip list | grep -E "(mediapipe|opencv)"`
4. Check server logs for detailed error messages

See ANIMATION_FIX.md for detailed troubleshooting.
