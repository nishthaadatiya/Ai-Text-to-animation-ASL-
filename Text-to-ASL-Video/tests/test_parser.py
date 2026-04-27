#!/usr/bin/env python3
"""
Test script for the DocumentParser to verify installation and basic functionality.
"""

import sys
import tempfile
import os
from pathlib import Path

# Add src to path for imports
sys.path.insert(0, str(Path(__file__).parent / "src"))

try:
    from document_parsing import DocumentParser
    print("✓ DocumentParser imported successfully")
except ImportError as e:
    print(f"✗ Failed to import DocumentParser: {e}")
    print("Please install dependencies with: pip install -r requirements.txt")
    sys.exit(1)


def test_dependencies():
    """Test if all required dependencies are available."""
    print("\nTesting dependencies...")
    
    dependencies = [
        ("PyPDF2", "PyPDF2"),
        ("python-docx", "docx"),
        ("ebooklib", "ebooklib"),
        ("beautifulsoup4", "bs4")
    ]
    
    all_good = True
    for dep_name, import_name in dependencies:
        try:
            __import__(import_name)
            print(f"✓ {dep_name} available")
        except ImportError:
            print(f"✗ {dep_name} not available")
            all_good = False
    
    return all_good


def test_text_file_creation():
    """Create a test text file."""
    test_content = """This is a test document.
It contains multiple lines of text.
This is used to test the document parser functionality.
"""
    
    with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False, encoding='utf-8') as f:
        f.write(test_content)
        return f.name, test_content


def test_parser_functionality():
    """Test basic parser functionality."""
    print("\nTesting parser functionality...")
    
    # Create test file
    test_file, expected_content = test_text_file_creation()
    
    try:
        # Initialize parser
        parser = DocumentParser()
        print("✓ Parser initialized")
        
        # Test file type detection
        mime_type = parser.get_file_type(test_file)
        print(f"✓ File type detected: {mime_type}")
        
        # Test text extraction
        extracted_text = parser.extract_text(test_file)
        if extracted_text:
            print("✓ Text extraction successful")
            print(f"  Extracted {len(extracted_text)} characters")
            
            # Verify content matches
            if extracted_text.strip() == expected_content.strip():
                print("✓ Content matches expected text")
            else:
                print("✗ Content does not match expected text")
                return False
        else:
            print("✗ Text extraction failed")
            return False
            
    except Exception as e:
        print(f"✗ Error during testing: {e}")
        return False
    finally:
        # Clean up test file
        try:
            os.unlink(test_file)
        except:
            pass
    
    return True


def main():
    """Run all tests."""
    print("Document Parser Test Suite")
    print("=" * 40)
    
    # Test dependencies
    if not test_dependencies():
        print("\n✗ Some dependencies are missing. Please install them first.")
        sys.exit(1)
    
    # Test parser functionality
    if test_parser_functionality():
        print("\n✓ All tests passed! The document parser is working correctly.")
        print("\nYou can now use the parser with:")
        print("  python src/document_parsing.py <file_path>")
        print("  python example_usage.py --interactive")
    else:
        print("\n✗ Some tests failed. Please check the error messages above.")
        sys.exit(1)


if __name__ == "__main__":
    main() 