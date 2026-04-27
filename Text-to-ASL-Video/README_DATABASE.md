# 🗄️ SQLite Database Integration

## Overview

The Text-to-ASL-Video system now includes a complete SQLite database that automatically stores:
- ✅ User input text
- ✅ ASL gloss translations  
- ✅ Video URL mappings with similarity scores
- ✅ Generated animation metadata
- ✅ Usage statistics and analytics

## Quick Start

### 1. Test the Database
```bash
python test_database.py
```

### 2. Start the Server
```bash
python app.py
```

### 3. Make a Translation
```bash
curl -X POST http://localhost:5000/api/text-to-asl-complete \
  -H "Content-Type: application/json" \
  -d '{"text": "I love you"}'
```

### 4. View Statistics
```bash
curl http://localhost:5000/api/database/statistics
```

## What's Stored

```
User: "I love you"
    ↓
Database stores:
    ├─ Translation: "I love you" → "[I] [LOVE] [YOU]"
    ├─ Video Mapping 1: "I" → https://...i.mp4 (similarity: 1.0)
    ├─ Video Mapping 2: "LOVE" → https://...love.mp4 (similarity: 1.0)
    ├─ Video Mapping 3: "YOU" → https://...you.mp4 (similarity: 1.0)
    └─ Generated Video: asl_20260307_123456.mp4 (3.5s, 105 frames)
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/text-to-asl-complete` | POST | Translate text (auto-stores) |
| `/api/generate-asl-video` | POST | Generate video (auto-stores) |
| `/api/database/recent` | GET | Get recent translations |
| `/api/database/search` | GET | Search translations |
| `/api/database/translation/<id>` | GET | Get full details |
| `/api/database/popular` | GET | Get popular phrases |
| `/api/database/statistics` | GET | Get usage stats |
| `/api/database/export` | GET | Export to JSON |

## Database Schema

```
translations (main table)
├─ id, user_input, asl_gloss, created_at, video_count, success
│
├─ video_mappings (1:N relationship)
│  └─ phrase, matched_word, video_url, similarity, sequence_order
│
└─ generated_videos (1:N relationship)
   └─ filename, file_path, duration_seconds, frame_count
```

## Features

- 🔄 **Automatic** - No manual intervention needed
- 📊 **Analytics** - Track usage patterns and popular phrases
- 🔍 **Search** - Find past translations instantly
- 💾 **Export** - Backup to JSON anytime
- ⚡ **Fast** - Indexed queries in milliseconds
- 🎯 **Vector Tracking** - Stores similarity scores for analysis
- 📈 **Statistics** - Success rates, video counts, trends

## Documentation

- 📘 **DATABASE_GUIDE.md** - Complete documentation
- 🚀 **DATABASE_QUICK_START.md** - Quick reference
- 📊 **DATABASE_SCHEMA.md** - Schema diagrams
- ✅ **DATABASE_IMPLEMENTATION_SUMMARY.md** - Implementation details

## Example Usage

### Python
```python
from src.backend.database import get_database

db = get_database()

# Get recent translations
recent = db.get_recent_translations(limit=10)

# Search
results = db.search_translations("love")

# Statistics
stats = db.get_statistics()
print(f"Total: {stats['total_translations']}")
```

### JavaScript (Frontend)
```javascript
// Automatic storage
const response = await fetch('/api/text-to-asl-complete', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'Hello' })
});

const data = await response.json();
console.log('Translation ID:', data.translation_id);

// Get statistics
const stats = await fetch('/api/database/statistics');
const statsData = await stats.json();
console.log('Total translations:', statsData.statistics.total_translations);
```

## Database File

**Location**: `asl_translations.db` (project root)

**View**: `sqlite3 asl_translations.db`

**Backup**: `cp asl_translations.db backup.db`

**Reset**: `rm asl_translations.db && python app.py`

## Benefits

### For Users
- View translation history
- Search past translations
- See popular phrases
- Track favorites

### For Developers
- Debug with full request history
- Analyze usage patterns
- Optimize vector search
- Track success rates

### For Analytics
- Usage statistics
- Popular content
- Success/failure rates
- Growth trends

## Zero Configuration

The database:
- ✅ Creates automatically on first run
- ✅ Stores data automatically on every translation
- ✅ Requires no setup or configuration
- ✅ Works out of the box

## Production Ready

- ✅ ACID transactions
- ✅ Foreign key constraints
- ✅ Indexed queries
- ✅ Thread-safe
- ✅ Error handling
- ✅ Automatic backups via export

## Get Started

```bash
# Test it
python test_database.py

# Use it
python app.py

# Check it
curl http://localhost:5000/api/database/statistics
```

That's it! Your translations are now automatically stored with complete vector mapping information. 🎉
