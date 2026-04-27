# Database Quick Start 🚀

## Test the Database

```bash
# Run test script
python test_database.py
```

This will:
- Create the database file (`asl_translations.db`)
- Store sample translations
- Test all database functions
- Export data to JSON

## View the Database

```bash
# Open SQLite CLI
sqlite3 asl_translations.db

# List all tables
.tables

# View recent translations
SELECT * FROM translations ORDER BY created_at DESC LIMIT 5;

# View video mappings
SELECT * FROM video_mappings LIMIT 10;

# Exit
.quit
```

## API Examples

### Store a Translation (Automatic)
```bash
curl -X POST http://localhost:5000/api/text-to-asl-complete \
  -H "Content-Type: application/json" \
  -d '{"text": "I love you"}'
```

### Get Recent Translations
```bash
curl http://localhost:5000/api/database/recent?limit=10
```

### Search Translations
```bash
curl http://localhost:5000/api/database/search?q=love
```

### Get Statistics
```bash
curl http://localhost:5000/api/database/statistics
```

### Get Popular Phrases
```bash
curl http://localhost:5000/api/database/popular?limit=10
```

## What Gets Stored

Every translation automatically stores:
- ✅ User input text
- ✅ ASL gloss translation
- ✅ Video URLs for each sign
- ✅ Similarity scores
- ✅ Matched words
- ✅ Timestamps
- ✅ Success/failure status
- ✅ Generated video metadata

## Database Location

Default: `asl_translations.db` in project root

## Python Usage

```python
from src.backend.database import get_database

db = get_database()

# Get recent translations
recent = db.get_recent_translations(limit=10)

# Search
results = db.search_translations("hello")

# Get stats
stats = db.get_statistics()
print(f"Total translations: {stats['total_translations']}")
```

## Features

- 🔄 **Automatic storage** - No manual work needed
- 📊 **Analytics** - Track popular phrases, success rates
- 🔍 **Search** - Find past translations
- 📈 **Statistics** - Usage metrics and trends
- 💾 **Export** - Backup to JSON
- ⚡ **Fast** - Indexed queries
- 🔒 **Reliable** - ACID transactions

## Next Steps

1. Run `python test_database.py` to verify setup
2. Start Flask: `python app.py`
3. Make some translations via web interface
4. Check database: `curl http://localhost:5000/api/database/statistics`

See `DATABASE_GUIDE.md` for complete documentation.
