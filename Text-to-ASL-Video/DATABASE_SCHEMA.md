# Database Schema Diagram

## Entity Relationship Diagram

```
┌─────────────────────────────────────┐
│         translations                │
├─────────────────────────────────────┤
│ id (PK)              INTEGER        │
│ user_input           TEXT           │
│ asl_gloss            TEXT           │
│ created_at           TIMESTAMP      │
│ video_count          INTEGER        │
│ success              BOOLEAN        │
└─────────────────────────────────────┘
           │
           │ 1:N
           │
           ├──────────────────────────────────────┐
           │                                      │
           ▼                                      ▼
┌─────────────────────────────────────┐  ┌─────────────────────────────────────┐
│       video_mappings                │  │      generated_videos               │
├─────────────────────────────────────┤  ├─────────────────────────────────────┤
│ id (PK)              INTEGER        │  │ id (PK)              INTEGER        │
│ translation_id (FK)  INTEGER        │  │ translation_id (FK)  INTEGER        │
│ phrase               TEXT           │  │ filename             TEXT           │
│ matched_word         TEXT           │  │ file_path            TEXT           │
│ video_url            TEXT           │  │ duration_seconds     REAL           │
│ similarity           REAL           │  │ frame_count          INTEGER        │
│ sequence_order       INTEGER        │  │ created_at           TIMESTAMP      │
└─────────────────────────────────────┘  └─────────────────────────────────────┘


┌─────────────────────────────────────┐
│        user_sessions                │
├─────────────────────────────────────┤
│ id (PK)              INTEGER        │
│ session_id           TEXT (UNIQUE)  │
│ first_access         TIMESTAMP      │
│ last_access          TIMESTAMP      │
│ translation_count    INTEGER        │
└─────────────────────────────────────┘
```

## Data Flow

```
User Input: "I love you"
        │
        ▼
┌───────────────────────────────────────────────────────────┐
│  1. Store in translations table                           │
│     - user_input: "I love you"                            │
│     - asl_gloss: "[I] [LOVE] [YOU]"                       │
│     - video_count: 3                                      │
│     - success: true                                       │
│     → Returns translation_id: 42                          │
└───────────────────────────────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────────────────────────────┐
│  2. Store in video_mappings table (3 rows)                │
│     Row 1: phrase="I", video_url="...i.mp4", order=0      │
│     Row 2: phrase="LOVE", video_url="...love.mp4", order=1│
│     Row 3: phrase="YOU", video_url="...you.mp4", order=2  │
└───────────────────────────────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────────────────────────────┐
│  3. Generate animation video                              │
│     → Creates: asl_20260307_123456.mp4                    │
└───────────────────────────────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────────────────────────────┐
│  4. Store in generated_videos table                       │
│     - translation_id: 42                                  │
│     - filename: "asl_20260307_123456.mp4"                 │
│     - duration: 3.5 seconds                               │
│     - frame_count: 105                                    │
└───────────────────────────────────────────────────────────┘
```

## Example Data

### translations table
```
id | user_input  | asl_gloss         | created_at          | video_count | success
---+-------------+-------------------+---------------------+-------------+--------
1  | I love you  | [I] [LOVE] [YOU]  | 2026-03-07 10:00:00 | 3           | 1
2  | Hello world | [HELLO] [WORLD]   | 2026-03-07 10:05:00 | 2           | 1
3  | Thank you   | [THANK_YOU]       | 2026-03-07 10:10:00 | 1           | 1
```

### video_mappings table
```
id | translation_id | phrase | matched_word | video_url                      | similarity | sequence_order
---+----------------+--------+--------------+--------------------------------+------------+---------------
1  | 1              | I      | i            | https://pub-xxx.r2.dev/i.mp4   | 1.0        | 0
2  | 1              | LOVE   | love         | https://pub-xxx.r2.dev/love.mp4| 1.0        | 1
3  | 1              | YOU    | you          | https://pub-xxx.r2.dev/you.mp4 | 1.0        | 2
4  | 2              | HELLO  | hello        | https://pub-xxx.r2.dev/hello.mp4| 1.0       | 0
5  | 2              | WORLD  | world        | https://pub-xxx.r2.dev/world.mp4| 0.95      | 1
```

### generated_videos table
```
id | translation_id | filename              | file_path                          | duration | frame_count | created_at
---+----------------+-----------------------+------------------------------------+----------+-------------+--------------------
1  | 1              | asl_20260307_100030.mp4| generated_videos/asl_20260307_...  | 3.5      | 105         | 2026-03-07 10:00:30
2  | 2              | asl_20260307_100530.mp4| generated_videos/asl_20260307_...  | 2.8      | 84          | 2026-03-07 10:05:30
```

### user_sessions table
```
id | session_id    | first_access        | last_access         | translation_count
---+---------------+---------------------+---------------------+------------------
1  | user_abc123   | 2026-03-07 10:00:00 | 2026-03-07 10:15:00 | 5
2  | user_xyz789   | 2026-03-07 10:05:00 | 2026-03-07 10:05:00 | 1
```

## Indexes

For optimal query performance:

```sql
-- Index on user input for search
CREATE INDEX idx_translations_input ON translations(user_input);

-- Index on creation date for recent queries
CREATE INDEX idx_translations_created ON translations(created_at);

-- Index on translation_id for joins
CREATE INDEX idx_video_mappings_translation ON video_mappings(translation_id);
```

## Relationships

- **translations → video_mappings**: One-to-Many (1:N)
  - One translation can have multiple video mappings (one per phrase)
  - CASCADE DELETE: Deleting a translation deletes all its video mappings

- **translations → generated_videos**: One-to-Many (1:N)
  - One translation can have multiple generated videos (if regenerated)
  - CASCADE DELETE: Deleting a translation deletes all its generated videos

- **user_sessions**: Independent table
  - Tracks user activity across multiple translations
  - No foreign key relationships

## Query Examples

### Get complete translation with all related data
```sql
SELECT 
    t.*,
    vm.phrase,
    vm.video_url,
    gv.filename
FROM translations t
LEFT JOIN video_mappings vm ON t.id = vm.translation_id
LEFT JOIN generated_videos gv ON t.id = gv.translation_id
WHERE t.id = 1
ORDER BY vm.sequence_order;
```

### Find most popular phrases
```sql
SELECT 
    user_input,
    COUNT(*) as count,
    MAX(created_at) as last_used
FROM translations
WHERE success = 1
GROUP BY LOWER(user_input)
ORDER BY count DESC
LIMIT 10;
```

### Get translations with video count
```sql
SELECT 
    t.id,
    t.user_input,
    t.asl_gloss,
    COUNT(vm.id) as actual_video_count
FROM translations t
LEFT JOIN video_mappings vm ON t.id = vm.translation_id
GROUP BY t.id
ORDER BY t.created_at DESC;
```

## Storage Estimates

Approximate storage per translation:

- **Translation record**: ~200 bytes
- **Video mapping** (per phrase): ~150 bytes
- **Generated video metadata**: ~100 bytes
- **Average translation** (3 phrases): ~700 bytes

For 1,000 translations:
- Database size: ~700 KB
- With indexes: ~1 MB

The database is very lightweight! 🎉
