#!/usr/bin/env python3
"""
ASL Gloss Converter using Gemini API (Free Alternative to Claude)

This script converts English text input and convert it to ASL gloss format.
ASL gloss is a written representation of sign language
that preserves the spatial and grammatical structure of ASL.
"""

import os
import sys
from typing import Optional

try:
    from google import genai
    from google.genai import types
except ImportError:
    print("Error: google-genai package not found. Please install it with:")
    print("pip install google-genai")
    sys.exit(1)


class ASLGlossConverterGemini:
    """
    Converts English text to ASL gloss using Gemini's API.
    
    ASL gloss preserves the spatial and grammatical structure of American Sign Language,
    including features like:
    - Topic-comment structure
    - Spatial referencing
    - Non-manual markers (facial expressions, head movements)
    - Classifier predicates
    - Time indicators
    """
    
    def __init__(self, api_key: Optional[str] = None):
        """
        Initialize the ASL gloss converter.
        
        Args:
            api_key: Gemini API key. If not provided, will look for GEMINI_API_KEY env var.
        """
        self.api_key = api_key or os.getenv('GEMINI_API_KEY')
        if not self.api_key:
            raise ValueError(
                "API key not provided. Set GEMINI_API_KEY environment variable "
                "or pass api_key parameter. Get free key at: https://makersuite.google.com/app/apikey"
            )
        
        # Configure Gemini client
        self.client = genai.Client(api_key=self.api_key)
        
        # System prompt that defines ASL gloss conversion rules
        self.system_prompt = """You are an expert in American Sign Language (ASL) and ASL gloss. Your task is to convert English text to ASL gloss format with bracketed phrases.

ASL GLOSS RULES:
1. Use ALL CAPS for all signs
2. Group related words/concepts into bracketed phrases [PHRASE]
3. Use underscores (_) to connect words within a phrase that are signed together
4. Use classifiers (CL:1, CL:3, CL:C, etc.) for spatial relationships
5. Use pronouns: I (first person), YOU (second person), HE/SHE/THEY (third person)
6. Use time indicators: PAST, FUTURE, NOW, ALWAYS, NEVER
7. Use topic-comment structure: TOPIC COMMENT
8. Use rhetorical questions: RHQ
9. Use conditional markers: IF-THEN
10. Use negation: NOT, NONE, CAN'T, DON'T-WANT
11. Use aspect markers: FINISH, CONTINUE, REPEAT
12. Use directional verbs: GIVE-TO, TELL-TO, ASK-TO
13. Use location markers: HERE, THERE, WHERE
14. Use manner adverbs: FAST, SLOW, CAREFUL, HARD

PHRASE GROUPING GUIDELINES:
- Group compound expressions: [GOOD_MORNING], [THANK_YOU], [HOW_ARE_YOU]
- Keep names as single phrases: [JOHN], [NATALIIA], [CHRISTOPHER_ROBIN]
- Group related concepts: [MY_NAME], [YOUR_HOUSE], [LAST_WEEK]
- Keep simple words separate: [I] [LOVE] [YOU]

IMPORTANT: Output ONLY the bracketed ASL phrases. Each phrase should be in ALL CAPS with underscores connecting related words.

EXAMPLES:
- "Good morning, Brian" → [GOOD_MORNING] [BRIAN]
- "My name is Nataliia" → [I] [NAME] [NATALIIA]
- "I love you" → [I] [LOVE] [YOU]
- "What is your name?" → [YOU] [NAME] [WHAT]
- "I don't understand" → [I] [UNDERSTAND] [NOT]
- "Where is the bathroom?" → [BATHROOM] [WHERE]
- "I want to go home" → [I] [WANT] [GO] [HOME]
- "The cat is sleeping" → [CAT] [SLEEP]
- "I finished my homework" → [I] [HOMEWORK] [FINISH]
- "Do you want coffee?" → [YOU] [WANT] [COFFEE]
- "I can't hear you" → [I] [HEAR] [YOU] [CAN'T]
- "The weather is nice today" → [TODAY] [WEATHER] [NICE]
- "Thank you very much" → [THANK_YOU] [VERY_MUCH]
- "How are you doing?" → [HOW_ARE_YOU] [DOING]
- "See you later" → [SEE_YOU_LATER]
- "I work at Google" → [I] [WORK] [GOOGLE]

Convert the given English text to proper ASL gloss format with bracketed phrases, maintaining the meaning and intent while following ASL grammar and structure."""

    def convert_text(self, english_text: str) -> str:
        """
        Convert English text to ASL gloss using Gemini API.
        
        Args:
            english_text: The English text to convert
            
        Returns:
            ASL gloss string with bracketed phrases
        """
        try:
            # Combine system prompt with user query
            full_prompt = f"{self.system_prompt}\n\nConvert this English text to ASL gloss:\n\n{english_text}"
            
            # Generate response using Gemini API
            response = self.client.models.generate_content(
                model='models/gemini-2.5-flash',
                contents=full_prompt
            )
            
            return response.text.strip()
            
        except Exception as e:
            raise Exception(f"Error converting text to ASL gloss: {str(e)}")

    def convert_file(self, input_file: str, output_file: Optional[str] = None) -> str:
        """
        Convert text from a file to ASL gloss.
        
        Args:
            input_file: Path to input text file
            output_file: Path to output file (optional)
            
        Returns:
            The ASL gloss text
        """
        try:
            # Read input file
            with open(input_file, 'r', encoding='utf-8') as f:
                english_text = f.read().strip()
            
            if not english_text:
                raise ValueError("Input file is empty")
            
            # Convert to ASL gloss
            asl_gloss = self.convert_text(english_text)
            
            # Write to output file if specified
            if output_file:
                with open(output_file, 'w', encoding='utf-8') as f:
                    f.write(asl_gloss)
                print(f"ASL gloss saved to: {output_file}")
            
            return asl_gloss
            
        except FileNotFoundError:
            raise Exception(f"Input file not found: {input_file}")
        except Exception as e:
            raise Exception(f"Error processing file: {str(e)}")


def test_gemini_converter():
    """Test the Gemini ASL converter"""
    print("="*70)
    print("Testing ASL Gloss Converter with Gemini API")
    print("="*70)
    
    # Check for API key
    api_key = os.getenv('GEMINI_API_KEY')
    if not api_key:
        print("\n❌ GEMINI_API_KEY not found in environment variables")
        print("\nTo get a free API key:")
        print("1. Go to: https://makersuite.google.com/app/apikey")
        print("2. Click 'Create API Key'")
        print("3. Set it: export GEMINI_API_KEY='your-key-here'")
        print("\nOr pass it directly: converter = ASLGlossConverterGemini(api_key='your-key')")
        return
    
    try:
        # Initialize converter
        converter = ASLGlossConverterGemini()
        print("✅ Gemini API initialized\n")
        
        # Test cases
        test_sentences = [
            "Hello, how are you?",
            "I love you",
            "What is your name?",
            "Good morning, have a nice day",
            "I want to go home",
            "Thank you very much",
        ]
        
        print("Converting English to ASL gloss:")
        print("="*70)
        
        for sentence in test_sentences:
            print(f"\n📝 English: {sentence}")
            asl_gloss = converter.convert_text(sentence)
            print(f"🤟 ASL Gloss: {asl_gloss}")
        
        print("\n" + "="*70)
        print("✅ Gemini ASL converter working perfectly!")
        print("="*70)
        
    except Exception as e:
        print(f"\n❌ Error: {e}")


if __name__ == "__main__":
    test_gemini_converter()
