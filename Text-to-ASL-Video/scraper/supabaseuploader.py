import os
from supabase import create_client

# ========== CONFIG ==========
SUPABASE_URL = "https://vcohooclwcvohoiytgdw.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZjb2hvb2Nsd2N2b2hvaXl0Z2R3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA1MzczMTAsImV4cCI6MjA2NjExMzMxMH0.X81s3ybHS0y4Ag80N3kBkBKf_y240zwXIboKjmEvlg0"
VIDEO_BASE_URL = "https://pub-a31536c185d04e47a1aa8bf7c4297b7e.r2.dev/"
WORD_LIST_PATH = os.path.expanduser("~/Desktop/downloaded_words.txt")

# ========== INIT SUPABASE ==========
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# ========== LOAD WORDS ==========
with open(WORD_LIST_PATH, "r") as f:
    words = [line.strip().lower() for line in f if line.strip()]

# ========== INSERT INTO TABLE ==========
for word in words:
    url = f"{VIDEO_BASE_URL}{word}.mp4"
    try:
        response = supabase.table("videos").insert({"word": word, "url": url}).execute()
        print(f"[✓] Inserted: {word}")
    except Exception as e:
        print(f"[!] Failed to insert {word}: {e}")
