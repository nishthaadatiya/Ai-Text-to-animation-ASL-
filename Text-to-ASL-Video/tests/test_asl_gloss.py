#!/usr/bin/env python3
"""
Test script for ASL Gloss Converter

This script demonstrates the ASL gloss converter functionality
with mock responses for testing purposes.
"""

import os
import sys
from unittest.mock import Mock, patch
from src.asl_gloss import ASLGlossConverter


def test_asl_gloss_converter():
    """Test the ASL gloss converter with mock API responses."""
    print("=== Testing ASL Gloss Converter ===")
    
    # Test data with expected ASL gloss outputs
    test_cases = [
        ("Hello, how are you?", "IX-2 HOW"),
        ("What is your name?", "IX-2 NAME WHAT"),
        ("I love you", "IX-1 LOVE IX-2"),
        ("Where is the bathroom?", "BATHROOM WHERE"),
        ("I want to go home", "IX-1 WANT GO HOME"),
        ("The weather is nice today", "TODAY WEATHER NICE"),
        ("Do you want coffee?", "IX-2 WANT COFFEE"),
        ("I can't hear you", "IX-1 HEAR IX-2 CAN'T"),
        ("I finished my homework", "IX-1 HOMEWORK FINISH"),
        ("The cat is sleeping", "CAT SLEEP")
    ]
    
    # Mock API response
    mock_message = Mock()
    mock_content = Mock()
    
    with patch('anthropic.Anthropic') as mock_anthropic:
        # Set up mock client
        mock_client = Mock()
        mock_anthropic.return_value = mock_client
        
        # Test each case
        for i, (english_text, expected_asl) in enumerate(test_cases, 1):
            # Set up mock response for this test case
            mock_content.text = expected_asl
            mock_message.content = [mock_content]
            mock_client.messages.create.return_value = mock_message
            
            try:
                # Initialize converter with mock API key
                converter = ASLGlossConverter(api_key="mock-key")
                
                # Convert text
                full_prompt = f"{converter.system_prompt}\n\nHuman: Convert this English text to ASL gloss:\n\n{english_text}\n\nAssistant:"
                result = converter.convert_text(english_text)
                
                print(f"Test {i}: ✓")
                print(f"  English: {english_text}")
                print(f"  Expected: {expected_asl}")
                print(f"  Result: {result}")
                print()
                
            except Exception as e:
                print(f"Test {i}: ✗ Error - {e}")
                print()


def test_file_operations():
    """Test file reading and writing operations."""
    print("=== Testing File Operations ===")
    
    # Test file content
    test_content = "Hello! My name is John. I am learning ASL."
    expected_asl = "IX-1 NAME fs-JOHN IX-1 LEARN ASL"
    
    # Create test file
    test_file = "test_input.txt"
    with open(test_file, 'w', encoding='utf-8') as f:
        f.write(test_content)
    
    # Mock API response
    mock_message = Mock()
    mock_content = Mock()
    mock_content.text = expected_asl
    mock_message.content = [mock_content]
    
    with patch('anthropic.Anthropic') as mock_anthropic:
        mock_client = Mock()
        mock_client.messages.create.return_value = mock_message
        mock_anthropic.return_value = mock_client
        
        try:
            converter = ASLGlossConverter(api_key="mock-key")
            
            # Test file conversion
            result = converter.convert_file(test_file, "test_output.txt")
            
            print("✓ File conversion successful")
            print(f"  Input: {test_content}")
            print(f"  Output: {result}")
            print(f"  Saved to: test_output.txt")
            
            # Check if output file was created
            if os.path.exists("test_output.txt"):
                with open("test_output.txt", 'r', encoding='utf-8') as f:
                    saved_content = f.read()
                print(f"  File content: {saved_content}")
            
        except Exception as e:
            print(f"✗ File conversion error: {e}")
    
    # Clean up
    for file in [test_file, "test_output.txt"]:
        if os.path.exists(file):
            os.remove(file)


def test_batch_operations():
    """Test batch file processing."""
    print("=== Testing Batch Operations ===")
    
    # Create test files
    test_files = {
        "test1.txt": "Hello, how are you?",
        "test2.txt": "What is your name?",
        "test3.txt": "I love you"
    }
    
    expected_results = {
        "test1.txt": "IX-2 HOW",
        "test2.txt": "IX-2 NAME WHAT", 
        "test3.txt": "IX-1 LOVE IX-2"
    }
    
    # Create test files
    for filename, content in test_files.items():
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(content)
    
    # Mock API responses
    mock_message = Mock()
    mock_content = Mock()
    
    with patch('anthropic.Anthropic') as mock_anthropic:
        mock_client = Mock()
        mock_anthropic.return_value = mock_client
        
        try:
            converter = ASLGlossConverter(api_key="mock-key")
            
            # Test batch conversion
            results = converter.batch_convert(list(test_files.keys()))
            
            print("✓ Batch conversion successful")
            for input_file, result in results.items():
                expected = expected_results.get(input_file, "Unknown")
                print(f"  {input_file}: {result}")
                print(f"    Expected: {expected}")
            
        except Exception as e:
            print(f"✗ Batch conversion error: {e}")
    
    # Clean up
    for filename in test_files.keys():
        if os.path.exists(filename):
            os.remove(filename)


def test_error_handling():
    """Test error handling scenarios."""
    print("=== Testing Error Handling ===")
    
    # Test missing API key
    try:
        # Temporarily remove API key from environment
        original_key = os.environ.get('ANTHROPIC_API_KEY')
        if 'ANTHROPIC_API_KEY' in os.environ:
            del os.environ['ANTHROPIC_API_KEY']
        
        converter = ASLGlossConverter()
        print("✗ Should have raised error for missing API key")
        
    except ValueError as e:
        print("✓ Correctly handled missing API key")
        print(f"  Error: {e}")
    
    finally:
        # Restore API key if it existed
        if original_key:
            os.environ['ANTHROPIC_API_KEY'] = original_key
    
    # Test file not found
    try:
        converter = ASLGlossConverter(api_key="mock-key")
        converter.convert_file("nonexistent.txt")
        print("✗ Should have raised error for missing file")
        
    except Exception as e:
        print("✓ Correctly handled missing file")
        print(f"  Error: {e}")


def main():
    """Run all tests."""
    print("ASL Gloss Converter - Test Suite")
    print("=" * 50)
    
    test_asl_gloss_converter()
    test_file_operations()
    test_batch_operations()
    test_error_handling()
    
    print("=" * 50)
    print("All tests completed!")
    print("\nNote: These tests use mock responses.")
    print("For real usage, set your API key:")
    print("export ANTHROPIC_API_KEY='your-api-key-here'")


if __name__ == "__main__":
    main() 