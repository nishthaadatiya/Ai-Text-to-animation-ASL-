#!/usr/bin/env python3
"""
Test script for the Flask text extraction API.
"""

import requests
import json
import os

def test_health_check():
    """Test the health check endpoint."""
    try:
        response = requests.get('http://localhost:5000/api/health')
        print("Health Check Test:")
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        print("-" * 50)
        return response.status_code == 200
    except Exception as e:
        print(f"Health check failed: {e}")
        return False

def test_supported_formats():
    """Test the supported formats endpoint."""
    try:
        response = requests.get('http://localhost:5000/api/supported-formats')
        print("Supported Formats Test:")
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        print("-" * 50)
        return response.status_code == 200
    except Exception as e:
        print(f"Supported formats test failed: {e}")
        return False

def test_text_extraction(file_path):
    """Test the text extraction endpoint with a file."""
    if not os.path.exists(file_path):
        print(f"Test file not found: {file_path}")
        return False
    
    try:
        with open(file_path, 'rb') as f:
            files = {'file': f}
            response = requests.post('http://localhost:5000/api/extract-text', files=files)
        
        print(f"Text Extraction Test ({file_path}):")
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"Success: {result['success']}")
            print(f"Filename: {result['filename']}")
            print(f"Text Length: {result['text_length']}")
            print(f"Text Preview: {result['text'][:200]}...")
        else:
            print(f"Error: {response.json()}")
        
        print("-" * 50)
        return response.status_code == 200
    except Exception as e:
        print(f"Text extraction test failed: {e}")
        return False

def main():
    """Run all tests."""
    print("Testing Flask Text Extraction API")
    print("=" * 50)
    
    # Test health check
    health_ok = test_health_check()
    
    # Test supported formats
    formats_ok = test_supported_formats()
    
    # Test text extraction (if you have a test file)
    # Uncomment and modify the path to test with an actual file
    # extraction_ok = test_text_extraction('path/to/your/test/file.pdf')
    
    print("Test Summary:")
    print(f"Health Check: {'✓' if health_ok else '✗'}")
    print(f"Supported Formats: {'✓' if formats_ok else '✗'}")
    # print(f"Text Extraction: {'✓' if extraction_ok else '✗'}")

if __name__ == '__main__':
    main() 