#!/usr/bin/env python3
"""
Quick test script to verify animation generation is working
"""
import requests
import json

API_BASE_URL = 'http://localhost:5000'

def test_debug_pipeline():
    """Test the full pipeline with debug endpoint"""
    print("Testing animation generation pipeline...")
    print("-" * 50)
    
    test_text = "Hello"
    
    try:
        response = requests.post(
            f'{API_BASE_URL}/api/debug-pipeline',
            json={'text': test_text},
            timeout=60
        )
        
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Pipeline test successful!")
            print(f"\nOriginal text: {data.get('original_text')}")
            print(f"ASL Gloss: {data.get('gloss')}")
            print(f"Phrases: {data.get('phrases')}")
            print(f"Video count: {data.get('video_count')}")
            
            print("\nPipeline steps:")
            for step in data.get('steps', []):
                status_icon = "✓" if step['status'] == 'success' else "✗"
                print(f"  {status_icon} Step {step['step']}: {step['name']}")
                if step.get('detail'):
                    print(f"     → {step['detail']}")
            
            return True
        else:
            print(f"✗ Pipeline test failed: {response.status_code}")
            print(response.text)
            return False
            
    except Exception as e:
        print(f"✗ Error: {e}")
        return False

def test_video_generation():
    """Test actual video generation"""
    print("\n" + "=" * 50)
    print("Testing video generation...")
    print("-" * 50)
    
    test_text = "I love you"
    
    try:
        # Step 1: Get gloss
        print("Step 1: Converting to ASL gloss...")
        gloss_response = requests.post(
            f'{API_BASE_URL}/api/text-to-asl-gloss',
            json={'text': test_text},
            timeout=30
        )
        
        if gloss_response.status_code != 200:
            print(f"✗ Gloss conversion failed: {gloss_response.status_code}")
            return False
            
        gloss_data = gloss_response.json()
        gloss = gloss_data.get('gloss', '')
        print(f"✓ Gloss: {gloss}")
        
        # Step 2: Get video URLs
        print("\nStep 2: Finding video URLs...")
        import re
        phrases = re.findall(r'\[([^\]]+)\]', gloss)
        video_urls = []
        
        for phrase in phrases:
            query = phrase.replace('_', ' ').lower()
            video_response = requests.post(
                f'{API_BASE_URL}/api/word-to-video',
                json={'query': query},
                timeout=30
            )
            
            if video_response.status_code == 200:
                video_data = video_response.json()
                if video_data.get('match'):
                    video_urls.append(video_data.get('video_url'))
                    print(f"  ✓ Found video for '{phrase}': {video_data.get('matching_word')}")
                else:
                    print(f"  ✗ No video found for '{phrase}'")
        
        if not video_urls:
            print("✗ No videos found")
            return False
        
        # Step 3: Generate animation
        print(f"\nStep 3: Generating animation from {len(video_urls)} videos...")
        gen_response = requests.post(
            f'{API_BASE_URL}/api/generate-asl-video',
            json={'video_urls': video_urls, 'text': test_text},
            timeout=120
        )
        
        if gen_response.status_code == 200:
            gen_data = gen_response.json()
            if gen_data.get('success'):
                print(f"✓ Animation generated successfully!")
                print(f"  Video URL: {gen_data.get('video_url')}")
                print(f"  Filename: {gen_data.get('filename')}")
                print(f"  Sign count: {gen_data.get('sign_count')}")
                return True
            else:
                print(f"✗ Generation failed: {gen_data.get('error')}")
                return False
        else:
            print(f"✗ Generation request failed: {gen_response.status_code}")
            print(gen_response.text)
            return False
            
    except Exception as e:
        print(f"✗ Error: {e}")
        return False

if __name__ == '__main__':
    print("=" * 50)
    print("ASL Animation Generation Test")
    print("=" * 50)
    print("\nMake sure the Flask server is running on http://localhost:5000")
    print("Run: python app.py\n")
    
    # Test debug pipeline first
    if test_debug_pipeline():
        # If debug passes, test full video generation
        test_video_generation()
    else:
        print("\n⚠ Debug pipeline failed. Fix issues before testing video generation.")
