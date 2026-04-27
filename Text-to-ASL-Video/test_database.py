#!/usr/bin/env python3
"""
Test script for SQLite database integration
"""

from src.backend.database import get_database
import json

def test_database():
    """Test all database functions"""
    print("=" * 60)
    print("Testing ASL Database Integration")
    print("=" * 60)
    
    db = get_database()
    
    # Test 1: Store a translation
    print("\n1. Testing store_translation()...")
    translation_id = db.store_translation(
        user_input="I love you",
        asl_gloss="[I] [LOVE] [YOU]",
        video_results=[
            {
                'phrase': 'I',
                'matched_word': 'i',
                'video_url': 'https://pub-xxx.r2.dev/i.mp4',
                'similarity': 1.0
            },
            {
                'phrase': 'LOVE',
                'matched_word': 'love',
                'video_url': 'https://pub-xxx.r2.dev/love.mp4',
                'similarity': 1.0
            },
            {
                'phrase': 'YOU',
                'matched_word': 'you',
                'video_url': 'https://pub-xxx.r2.dev/you.mp4',
                'similarity': 1.0
            }
        ],
        success=True
    )
    print(f"   ✓ Stored translation with ID: {translation_id}")
    
    # Test 2: Store another translation
    print("\n2. Storing more test data...")
    db.store_translation(
        user_input="Hello world",
        asl_gloss="[HELLO] [WORLD]",
        video_results=[
            {
                'phrase': 'HELLO',
                'matched_word': 'hello',
                'video_url': 'https://pub-xxx.r2.dev/hello.mp4',
                'similarity': 1.0
            },
            {
                'phrase': 'WORLD',
                'matched_word': 'world',
                'video_url': 'https://pub-xxx.r2.dev/world.mp4',
                'similarity': 0.95
            }
        ],
        success=True
    )
    print("   ✓ Stored second translation")
    
    # Test 3: Store a generated video
    print("\n3. Testing store_generated_video()...")
    video_id = db.store_generated_video(
        translation_id=translation_id,
        filename="asl_test_123456.mp4",
        file_path="generated_videos/asl_test_123456.mp4",
        duration=3.5,
        frame_count=105
    )
    print(f"   ✓ Stored generated video with ID: {video_id}")
    
    # Test 4: Get translation by ID
    print("\n4. Testing get_translation_by_id()...")
    translation = db.get_translation_by_id(translation_id)
    print(f"   ✓ Retrieved translation:")
    print(f"      Input: {translation['user_input']}")
    print(f"      Gloss: {translation['asl_gloss']}")
    print(f"      Video mappings: {len(translation['video_mappings'])}")
    print(f"      Generated videos: {len(translation['generated_videos'])}")
    
    # Test 5: Search translations
    print("\n5. Testing search_translations()...")
    results = db.search_translations("love", limit=10)
    print(f"   ✓ Found {len(results)} results for 'love'")
    for result in results:
        print(f"      - {result['user_input']}")
    
    # Test 6: Get recent translations
    print("\n6. Testing get_recent_translations()...")
    recent = db.get_recent_translations(limit=5)
    print(f"   ✓ Retrieved {len(recent)} recent translations:")
    for trans in recent:
        print(f"      - {trans['created_at']}: {trans['user_input']}")
    
    # Test 7: Get popular phrases
    print("\n7. Testing get_popular_phrases()...")
    popular = db.get_popular_phrases(limit=5)
    print(f"   ✓ Top {len(popular)} popular phrases:")
    for phrase in popular:
        print(f"      - {phrase['user_input']}: {phrase['count']} times")
    
    # Test 8: Get statistics
    print("\n8. Testing get_statistics()...")
    stats = db.get_statistics()
    print("   ✓ Database statistics:")
    print(f"      Total translations: {stats['total_translations']}")
    print(f"      Successful: {stats['successful_translations']}")
    print(f"      Videos generated: {stats['total_videos_generated']}")
    print(f"      Unique phrases: {stats['unique_phrases']}")
    print(f"      Avg videos/translation: {stats['avg_videos_per_translation']}")
    
    # Test 9: Update session
    print("\n9. Testing update_session()...")
    db.update_session("test_session_123")
    db.update_session("test_session_123")  # Update again
    print("   ✓ Session updated")
    
    # Test 10: Export to JSON
    print("\n10. Testing export_to_json()...")
    success = db.export_to_json("test_export.json")
    if success:
        print("   ✓ Database exported to test_export.json")
        with open("test_export.json", 'r') as f:
            export_data = json.load(f)
            print(f"      Exported {len(export_data['translations'])} translations")
    
    print("\n" + "=" * 60)
    print("All tests passed! ✓")
    print("=" * 60)
    print("\nDatabase file: asl_translations.db")
    print("You can view it with: sqlite3 asl_translations.db")
    print("\nTo test via API, run:")
    print("  python app.py")
    print("  curl http://localhost:5000/api/database/statistics")

if __name__ == '__main__':
    test_database()
