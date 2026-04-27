# SQLite Database Integration Guide 🗄️

The Text-to-ASL-Video system now includes a SQLite database that automatically stores all user inputs, ASL gloss translations, video mappings, and generated videos.

## Overview

Every time a user translates text to ASL, the system stores:
- Original user input text
- ASL gloss translation
- Video URLs for each sign
- Similarity scores and matched words
- Generated video information
- Timestamps and success status

## Database Schema

### Tables

#### 1. `translations`
Main table storing each translation request.

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key (auto-increment) |
| user_input | TEXT | Original text from user |
| asl_gloss | TEXT | ASL gloss translation |
| created_at | TIMESTAMP | When translation was created |
| video_count | INTEGER | Number of videos found |
| success | BOOLEAN | Whether translation succeeded |

#### 2. `video_mappings`
Stores video URL mappings for each phrase in a translation.

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| translation_id | INTEGER | Foreign key to translations |
| phrase | TEXT | ASL phrase (e.g., "I", "LOVE", "YOU") |
| matched_word | TEXT | Actual word matched in database |
| video_url | TEXT | R2 storage URL for video |
| similarity | REAL | Similarity score (0.0-1.0) |
| sequence_order | INTEGER | Order in the sentence |

#### 3. `generated_videos`
Stores information about generated animation videos.

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| translation_id | INTEGER | Foreign key to translations |
| filename | TEXT | Generated video filename |
| file_path | TEXT | Full path to video file |
| duration_seconds | REAL | Video duration |
| frame_count | INTEGER | Total frames rendered |
| created_at | TIMESTAMP | When video was generated |

#### 4. `user_sessions`
Tracks user sessions (optional).

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| session_id | TEXT | Unique session identifier |
| first_access | TIMESTAMP | First access time |
| last_access | TIMESTAMP | Last access time |
| translation_count | INTEGER | Number of translations |

## API Endpoints

### Store Data (Automatic)

These endpoints automatically store data:

#### `POST /api/text-to-asl-complete`
Converts text and stores translation with video mappings.

```bash
curl -X POST http://localhost:5000/api/text-to-asl-complete \
  -H "Content-Type: application/json" \
  -d '{
    "text": "I love you",
    "session_id": "user123"
  }'
```

Response includes `translation_id`:
```json
{
  "success": true,
  "gloss": "[I] [LOVE] [YOU]",
  "videos": [...],
  "translation_id": 42
}
```

#### `POST /api/generate-asl-video`
Generates video and stores metadata.

```bash
curl -X POST http://localhost:5000/api/generate-asl-video \
  -H "Content-Type: application/json" \
  -d '{
    "video_urls": ["https://..."],
    "text": "I love you",
    "translation_id": 42
  }'
```

### Query Data

#### Get Recent Translations
```bash
GET /api/database/recent?limit=20
```

Response:
```json
{
  "success": true,
  "translations": [
    {
      "id": 42,
      "user_input": "I love you",
      "asl_gloss": "[I] [LOVE] [YOU]",
      "created_at": "2026-03-07 12:34:56",
      "video_count": 3,
      "success": 1
    }
  ],
  "count": 20
}
```

#### Search Translations
```bash
GET /api/database/search?q=love&limit=10
```

Response:
```json
{
  "success": true,
  "results": [...],
  "count": 5,
  "query": "love"
}
```

#### Get Translation Details
```bash
GET /api/database/translation/42
```

Response includes full details with video mappings and generated videos:
```json
{
  "success": true,
  "translation": {
    "id": 42,
    "user_input": "I love you",
    "asl_gloss": "[I] [LOVE] [YOU]",
    "video_mappings": [
      {
        "phrase": "I",
        "matched_word": "i",
        "video_url": "https://pub-xxx.r2.dev/i.mp4",
        "similarity": 1.0,
        "sequence_order": 0
      }
    ],
    "generated_videos": [
      {
        "filename": "asl_20260307_123456.mp4",
        "file_path": "generated_videos/asl_20260307_123456.mp4",
        "duration_seconds": 3.5,
        "frame_count": 105
      }
    ]
  }
}
```

#### Get Popular Phrases
```bash
GET /api/database/popular?limit=10
```

Response:
```json
{
  "success": true,
  "phrases": [
    {
      "user_input": "I love you",
      "count": 15,
      "last_used": "2026-03-07 12:34:56"
    }
  ]
}
```

#### Get Statistics
```bash
GET /api/database/statistics
```

Response:
```json
{
  "success": true,
  "statistics": {
    "total_translations": 150,
    "successful_translations": 145,
    "total_videos_generated": 120,
    "unique_phrases": 85,
    "avg_videos_per_translation": 2.8,
    "first_translation": "2026-03-01 10:00:00",
    "last_translation": "2026-03-07 12:34:56"
  }
}
```

#### Export Database
```bash
GET /api/database/export?filename=my_export.json
```

Exports entire database to JSON file.

## Python API Usage

### Direct Database Access

```python
from src.backend.database import get_database

# Get database instance
db = get_database()

# Store a translation
translation_id = db.store_translation(
    user_input="Hello world",
    asl_gloss="[HELLO] [WORLD]",
    video_results=[
        {
            'phrase': 'HELLO',
            'matched_word': 'hello',
            'video_url': 'https://...',
            'similarity': 1.0
        }
    ],
    success=True
)

# Get translation details
translation = db.get_translation_by_id(translation_id)

# Search translations
results = db.search_translations("hello", limit=10)

# Get statistics
stats = db.get_statistics()

# Export to JSON
db.export_to_json('backup.json')
```

### Context Manager

```python
from src.backend.database import ASLDatabase

with ASLDatabase('my_database.db') as db:
    # Database operations
    translations = db.get_recent_translations(limit=10)
    # Connection automatically closed
```

## Database File Location

Default location: `asl_translations.db` in the project root.

To use a different location:
```python
from src.backend.database import ASLDatabase

db = ASLDatabase('path/to/custom.db')
```

## Data Analysis Examples

### Most Popular Words
```python
db = get_database()
popular = db.get_popular_phrases(limit=20)

for phrase in popular:
    print(f"{phrase['user_input']}: {phrase['count']} times")
```

### Success Rate
```python
stats = db.get_statistics()
success_rate = (stats['successful_translations'] / stats['total_translations']) * 100
print(f"Success rate: {success_rate:.1f}%")
```

### Recent Activity
```python
recent = db.get_recent_translations(limit=10)
for trans in recent:
    print(f"{trans['created_at']}: {trans['user_input']} -> {trans['asl_gloss']}")
```

## Backup & Maintenance

### Backup Database
```bash
# Copy SQLite file
cp asl_translations.db backups/asl_translations_$(date +%Y%m%d).db

# Or export to JSON
curl http://localhost:5000/api/database/export?filename=backup_$(date +%Y%m%d).json
```

### View Database
```bash
# Using SQLite CLI
sqlite3 asl_translations.db

# List tables
.tables

# Query translations
SELECT * FROM translations ORDER BY created_at DESC LIMIT 10;

# Get video mappings for a translation
SELECT * FROM video_mappings WHERE translation_id = 1;
```

### Database Size
```bash
# Check database file size
ls -lh asl_translations.db

# Get record counts
sqlite3 asl_translations.db "SELECT 
  (SELECT COUNT(*) FROM translations) as translations,
  (SELECT COUNT(*) FROM video_mappings) as video_mappings,
  (SELECT COUNT(*) FROM generated_videos) as generated_videos;"
```

## Performance

- **Indexes:** Automatically created on frequently queried columns
- **Connection pooling:** Single connection reused across requests
- **Transactions:** Automatic commit/rollback for data integrity
- **Thread-safe:** Uses `check_same_thread=False` for Flask

## Privacy & Data Management

### Clear Old Data
```python
# Delete translations older than 30 days
db.cursor.execute('''
    DELETE FROM translations 
    WHERE created_at < datetime('now', '-30 days')
''')
db.conn.commit()
```

### Anonymize Data
```python
# Remove user input but keep gloss and mappings
db.cursor.execute('''
    UPDATE translations 
    SET user_input = '[REDACTED]'
    WHERE created_at < datetime('now', '-90 days')
''')
db.conn.commit()
```

## Troubleshooting

### Database Locked
If you get "database is locked" errors:
```python
# Increase timeout
db.conn.execute("PRAGMA busy_timeout = 5000")
```

### Corrupted Database
```bash
# Check integrity
sqlite3 asl_translations.db "PRAGMA integrity_check;"

# Recover data
sqlite3 asl_translations.db ".dump" | sqlite3 new_database.db
```

### Reset Database
```bash
# Delete and recreate
rm asl_translations.db
python app.py  # Will recreate tables automatically
```

## Integration with Frontend

The frontend can now track translation IDs and retrieve history:

```javascript
// Store translation
const response = await fetch('/api/text-to-asl-complete', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    text: 'Hello',
    session_id: localStorage.getItem('sessionId')
  })
});

const data = await response.json();
const translationId = data.translation_id;

// Later, retrieve translation details
const details = await fetch(`/api/database/translation/${translationId}`);
```

## Benefits

✅ **Automatic storage** - No manual intervention needed
✅ **Complete history** - Track all translations and videos
✅ **Analytics ready** - Query popular phrases, success rates
✅ **Debugging** - Trace issues with full request history
✅ **User experience** - Show recent translations, suggestions
✅ **Performance** - Indexed queries for fast retrieval
✅ **Portable** - Single SQLite file, easy to backup

The database is now fully integrated and working! 🎉
