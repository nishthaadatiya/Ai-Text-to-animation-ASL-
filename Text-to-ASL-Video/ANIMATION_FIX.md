# Animation Generation Fix

## Problem
Animation generation was failing because the required MediaPipe model files were missing.

## Root Cause
The video generation system (`src/video_generation/fixed_video_gen.py`) requires two MediaPipe `.task` model files:
- `pose_landmarker_lite.task` (5.8 MB) - for body pose detection
- `hand_landmarker.task` (7.8 MB) - for hand landmark detection

These files were not included in the repository and needed to be downloaded from Google's MediaPipe storage.

## Solution Applied
✓ Downloaded both required model files to `src/video_generation/models/`
✓ Created necessary directories: `temp_videos/` and `generated_videos/`
✓ Created test script: `test_animation.py`

## How to Test

### 1. Start the Flask server
```bash
python app.py
```

### 2. Run the test script (in a new terminal)
```bash
python test_animation.py
```

This will test:
- Text to ASL gloss conversion
- Video URL lookup
- Animation generation
- Full pipeline diagnostics

### 3. Test via web interface
1. Start the web app: `cd web-app && npm run dev`
2. Navigate to the Translate page
3. Enter text like "I love you" or "Hello"
4. Click "Translate to ASL"
5. The animation should generate and play

## API Endpoints

### Debug Pipeline (recommended for troubleshooting)
```bash
curl -X POST http://localhost:5000/api/debug-pipeline \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello"}'
```

### Generate Animation
```bash
curl -X POST http://localhost:5000/api/generate-asl-video \
  -H "Content-Type: application/json" \
  -d '{
    "video_urls": ["https://pub-xxx.r2.dev/hello.mp4"],
    "text": "hello"
  }'
```

## Common Issues & Solutions

### Issue: "No module named 'mediapipe'"
**Solution:** Install dependencies
```bash
pip install mediapipe>=0.10.0 opencv-python>=4.8.0
```

### Issue: "FileNotFoundError: pose_landmarker_lite.task"
**Solution:** Re-download models
```bash
python -c "
import urllib.request, os
os.makedirs('src/video_generation/models', exist_ok=True)
urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', 'src/video_generation/models/pose_landmarker_lite.task')
urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', 'src/video_generation/models/hand_landmarker.task')
print('Done')
"
```

### Issue: "No suitable video codec found"
**Solution:** Install ffmpeg (for H.264 codec support)
```bash
# Mac
brew install ffmpeg

# Linux
sudo apt-get install ffmpeg

# Windows
# Download from https://ffmpeg.org/download.html
```

### Issue: Video generation is slow
**Expected behavior:** 
- First frame processing: ~2-3 seconds (MediaPipe initialization)
- Subsequent frames: ~0.1 seconds per frame
- 3-word sentence: ~30-60 seconds total

## Architecture

```
User Input: "I love you"
    ↓
[Gemini API] → ASL Gloss: "[I] [LOVE] [YOU]"
    ↓
[Local Vector Search] → Find video URLs for each word
    ↓
[Download Videos] → temp_videos/
    ↓
[MediaPipe] → Extract pose + hand keypoints from each frame
    ↓
[OpenCV] → Render stick figure animation
    ↓
[Stitch Videos] → Interpolate transitions between signs
    ↓
Output: generated_videos/asl_TIMESTAMP.mp4
```

## Files Modified/Created
- ✓ `src/video_generation/models/pose_landmarker_lite.task` (downloaded)
- ✓ `src/video_generation/models/hand_landmarker.task` (downloaded)
- ✓ `temp_videos/` (directory created)
- ✓ `generated_videos/` (directory created)
- ✓ `test_animation.py` (test script created)
- ✓ `ANIMATION_FIX.md` (this file)

## Next Steps
1. Run `python test_animation.py` to verify everything works
2. If tests pass, animation generation is fully functional
3. Check `generated_videos/` folder for output files
4. Use the web interface for end-to-end testing
