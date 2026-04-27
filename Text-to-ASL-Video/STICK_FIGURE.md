# Stick Figure — Customization Guide

The animated character is drawn frame-by-frame in `src/video_generation/fixed_video_gen.py` using MediaPipe pose/hand keypoints mapped through OpenCV. Every visual property is controlled by plain variables — no external assets needed.

---

## How It Works

```
Source video (WLASL signer)
        │
        ▼
extract_keypoints_from_video()     ← MediaPipe Tasks API
  → pose  [33 landmarks, (x,y)]   ← body skeleton
  → left_hand  [21 landmarks]     ← left hand fingers
  → right_hand [21 landmarks]     ← right hand fingers
        │
        ▼
create_stitched_video() / create_multi_stitched_video()
  └─ per frame → render_person(frame, pose, left_hand, right_hand)
        │
        ▼
MP4 output via OpenCV VideoWriter
```

> **First-time setup — download MediaPipe model files:**
>
> **Windows:**
> ```bash
> venv\Scripts\python -c "
> import urllib.request, os
> os.makedirs('src/video_generation/models', exist_ok=True)
> urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', 'src/video_generation/models/pose_landmarker_lite.task')
> urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', 'src/video_generation/models/hand_landmarker.task')
> print('Done')
> "
> ```
>
> **Mac / Linux:**
> ```bash
> source venv/bin/activate
> python -c "
> import urllib.request, os
> os.makedirs('src/video_generation/models', exist_ok=True)
> urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', 'src/video_generation/models/pose_landmarker_lite.task')
> urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', 'src/video_generation/models/hand_landmarker.task')
> print('Done')
> "
> ```

---

## Color Palette

All colors are **BGR tuples** (Blue, Green, Red — OpenCV format, not RGB).

Find them at the top of `render_person()` (~line 148):

```python
skin_color    = (173, 216, 230)   # Light blue-ish bear skin
outline_color = (40,  40,  40)    # Dark outline/stroke on all shapes
shirt_color   = (205, 170, 125)   # Tan/khaki torso
pants_color   = (135, 206, 235)   # Light blue legs
bow_tie_color = (255, 255, 255)   # White bow tie
eye_color     = (255, 255, 255)   # White eyes
pupil_color   = (0,   0,   0)     # Black pupils
```

### Quick color swaps (common examples)

| Want | BGR value |
|------|-----------|
| Red skin | `(0, 0, 220)` |
| Dark skin | `(60, 100, 130)` |
| Black shirt | `(30, 30, 30)` |
| Green shirt | `(50, 180, 50)` |
| Blue pants | `(200, 80, 50)` |
| Purple skin | `(180, 60, 180)` |

---

## Body Part Reference

All body geometry uses **MediaPipe Pose landmark indices**. Coordinates come in as normalised floats (0.0–1.0) and are multiplied by frame `w`/`h` to get pixel positions.

```
Pose landmarks used:
  0  = NOSE              ← head center
  2  = LEFT_EYE
  5  = RIGHT_EYE
  7  = LEFT_EAR
  8  = RIGHT_EAR
  11 = LEFT_SHOULDER
  12 = RIGHT_SHOULDER
  13 = LEFT_ELBOW
  14 = RIGHT_ELBOW
  15 = LEFT_WRIST
  16 = RIGHT_WRIST
  23 = LEFT_HIP
  24 = RIGHT_HIP
  25 = LEFT_KNEE
  26 = RIGHT_KNEE
  27 = LEFT_ANKLE
  28 = RIGHT_ANKLE

Hand landmarks (both hands, 21 points each):
  0        = WRIST
  1–4      = THUMB (base → tip)
  5–8      = INDEX finger
  9–12     = MIDDLE finger
  13–16    = RING finger
  17–20    = PINKY finger
```

---

## What to Change and Where

### 1. Head size

```python
# Line ~173  — inside render_person()
head_radius = eye_distance * 1.8   # ← increase for bigger head, decrease for smaller
```

### 2. Ear size / position

```python
ear_radius = int(head_radius * 0.4)       # ← ear size relative to head
left_ear_x = int(head_center_x - head_radius * 0.6)   # ← horizontal offset
left_ear_y = int(head_center_y - head_radius * 0.8)   # ← vertical offset (negative = higher)
```
Set `ear_radius = 0` to hide ears entirely.

### 3. Eye size

```python
cv2.circle(frame, (eye_x, eye_y), 10, eye_color, -1)   # ← 10 = eye radius
cv2.circle(frame, (eye_x, eye_y), 6,  pupil_color, -1) # ← 6  = pupil radius
```

### 4. Arm thickness

```python
# Upper arm thickness (line ~258)
cv2.line(frame, shoulder_pt, elbow_pt, skin_color, 36)  # ← 36 = line thickness px

# Lower arm (forearm) thickness (line ~268)
cv2.line(frame, elbow_pt, wrist_pt, skin_color, 30)     # ← 30 = line thickness px
```

### 5. Leg thickness

```python
# Upper leg (thigh) — line ~307
cv2.line(frame, hip_pt, knee_pt, pants_color, 14)       # ← 14px

# Lower leg (shin) — line ~317
cv2.line(frame, knee_pt, ankle_pt, pants_color, 12)     # ← 12px
```

### 6. Neck width

```python
neck_width = shoulder_distance * 0.3   # ← 0.3 = 30% of shoulder width
neck_height = 25                        # ← pixel height
```

### 7. Smile / facial expression

```python
# Line ~234 — ellipse arc (0° to 180° = smile, 180° to 360° = frown)
cv2.ellipse(frame, (cx, cy), (smile_radius, smile_radius//2),
            0,    # rotation
            0,    # start angle
            180,  # end angle  ← change to 180→360 for a frown
            outline_color, 3)
```

### 8. Background color

Find `create_stitched_video()` or `create_multi_stitched_video()` and look for the blank frame creation:

```python
# Change the background color of rendered frames
frame = np.zeros((height, width, 3), dtype=np.uint8)   # ← (0,0,0) = black
# Example: white background
frame[:] = (255, 255, 255)
# Example: dark grey
frame[:] = (40, 40, 40)
```

### 9. Output video resolution

```python
# In get_video_writer() or create_stitched_video()
width  = 640   # ← change output width
height = 480   # ← change output height
```

---

## Transition Between Signs

When stitching multiple signs together, keypoints are interpolated between clips:

```python
# In create_multi_stitched_video() — line ~530+
transition_steps = 10   # ← number of blended frames between signs
                         #   increase for smoother transitions
                         #   set to 0 to cut hard between signs
```

Called from `app.py` as:
```python
create_multi_stitched_video(local_video_paths, output_path, transition_steps=10)
```

---

## Adding a Hat / Accessory

To draw a hat on top of the head, add this block inside `render_person()` after the head circle is drawn (~line 196):

```python
# Draw a simple top hat
hat_brim_y  = int(head_center_y - head_radius)
hat_width   = int(head_radius * 1.6)
hat_height  = int(head_radius * 1.2)
hat_color   = (20, 20, 20)   # near-black

# Brim (wide flat rectangle)
cv2.rectangle(frame,
    (int(head_center_x - hat_width//2), hat_brim_y - 6),
    (int(head_center_x + hat_width//2), hat_brim_y + 6),
    hat_color, -1)

# Crown (tall narrow rectangle)
cv2.rectangle(frame,
    (int(head_center_x - hat_width//3), hat_brim_y - hat_height),
    (int(head_center_x + hat_width//3), hat_brim_y),
    hat_color, -1)
```

---

## Removing the Bow Tie

Find the bow tie drawing block (~line 373) and delete or comment it out:

```python
# DELETE or comment out this whole section:
bow_center_x = ...
bow_center_y = ...
# ... (bow tie drawing code)
```

---

## File Location

```
src/video_generation/
├── fixed_video_gen.py        ← Everything is here
│   ├── extract_keypoints_from_video()   line ~42
│   ├── render_person()                  line ~101   ← EDIT THIS for appearance
│   ├── create_stitched_video()          line ~430   ← single video rendering
│   └── create_multi_stitched_video()    line ~510   ← multi-clip stitching
└── models/
    ├── pose_landmarker_lite.task        ← MediaPipe pose model (5.8 MB)
    └── hand_landmarker.task             ← MediaPipe hand model (7.8 MB)
```
