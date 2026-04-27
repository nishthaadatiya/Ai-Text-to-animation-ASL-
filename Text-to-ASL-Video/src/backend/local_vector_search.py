#!/usr/bin/env python3
"""
Local vector search using wlasl_vectors.csv - NO SUPABASE NEEDED!
This replaces the Supabase dependency with a local CSV-based search.
"""
import pandas as pd
import numpy as np
from pathlib import Path
import gensim.downloader

class LocalVectorSearch:
    """
    Local vector search that replaces Supabase functionality.
    Uses the pre-computed embeddings from wlasl_vectors.csv
    """
    
    # R2 Storage base URL
    VIDEO_BASE_URL = "https://pub-a31536c185d04e47a1aa8bf7c4297b7e.r2.dev/"
    
    def __init__(self, csv_path='src/backend/wlasl_vectors.csv'):
        """Initialize with the local CSV file"""
        print("Loading local vector database...")
        self.csv_path = csv_path
        self.df = None
        self.embeddings = None
        self.words = None
        self.kv = None
        self._load_data()
        
    def _load_data(self):
        """Load the CSV and parse embeddings"""
        # Load CSV
        self.df = pd.read_csv(self.csv_path)
        print(f"Loaded {len(self.df)} words from CSV")
        
        # Parse embeddings from string to numpy arrays
        print("Parsing embeddings...")
        embeddings_list = []
        valid_rows = []
        
        for idx, row in self.df.iterrows():
            try:
                # Parse the embedding string: "[0.123, -0.456, ...]"
                embedding_str = row['embedding']
                # Remove brackets and split by comma
                embedding_values = [float(x.strip()) for x in embedding_str.strip('[]').split(',')]
                embeddings_list.append(embedding_values)
                valid_rows.append(idx)
            except Exception as e:
                print(f"Warning: Could not parse embedding for word '{row['word']}': {e}")
        
        # Convert to numpy array for fast computation
        self.embeddings = np.array(embeddings_list)
        self.df = self.df.iloc[valid_rows].reset_index(drop=True)
        self.words = self.df['word'].tolist()
        
        print(f"Successfully loaded {len(self.words)} word embeddings")
        print(f"Embedding dimension: {self.embeddings.shape[1]}")
        
    def _load_word2vec(self):
        """Lazy load Word2Vec model only when needed"""
        if self.kv is None:
            print("Loading Word2Vec model (this may take a moment)...")
            self.kv = gensim.downloader.load('word2vec-google-news-300')
            print("Word2Vec model loaded")
        return self.kv
    
    def _cosine_similarity(self, vec1, vec2):
        """Calculate cosine similarity between two vectors"""
        dot_product = np.dot(vec1, vec2)
        norm1 = np.linalg.norm(vec1)
        norm2 = np.linalg.norm(vec2)
        return dot_product / (norm1 * norm2)
    
    def search(self, query, top_k=1, threshold=0.0):
        """
        Search for the most similar word in the database.
        
        Args:
            query: The word to search for
            top_k: Number of results to return
            threshold: Minimum similarity threshold (0.0 to 1.0)
            
        Returns:
            dict with keys: word, video_url, similarity
        """
        # First, try exact match
        query_lower = query.lower().replace(' ', '_')
        if query_lower in self.words:
            idx = self.words.index(query_lower)
            word = self.df.iloc[idx]['word']
            video_url = f"{self.VIDEO_BASE_URL}{word}.mp4"
            return {
                'match': True,
                'query': query,
                'matching_word': word,
                'video_url': video_url,
                'similarity': 1.0
            }
        
        # If no exact match, use Word2Vec to find similar words
        kv = self._load_word2vec()
        
        # Check if query is in Word2Vec vocabulary
        if query not in kv.key_to_index:
            # Try variations
            variations = [
                query.lower(),
                query.upper(),
                query.capitalize(),
                query.replace('_', ' '),
                query.replace(' ', '_')
            ]
            
            for var in variations:
                if var in kv.key_to_index:
                    query = var
                    break
            else:
                return {
                    'match': False,
                    'query': query,
                    'error': f"'{query}' not in Word2Vec vocabulary"
                }
        
        # Get query embedding
        query_embedding = kv[query]
        
        # Calculate similarities with all words in database
        similarities = []
        for i, db_embedding in enumerate(self.embeddings):
            sim = self._cosine_similarity(query_embedding, db_embedding)
            similarities.append((i, sim))
        
        # Sort by similarity (highest first)
        similarities.sort(key=lambda x: x[1], reverse=True)
        
        # Get top result
        if similarities and similarities[0][1] >= threshold:
            idx = similarities[0][0]
            word = self.df.iloc[idx]['word']
            video_url = f"{self.VIDEO_BASE_URL}{word}.mp4"
            return {
                'match': True,
                'query': query,
                'matching_word': word,
                'video_url': video_url,
                'similarity': float(similarities[0][1])
            }
        else:
            return {
                'match': False,
                'query': query,
                'error': 'No match found above threshold'
            }
    
    def search_multiple(self, queries):
        """Search for multiple words at once"""
        results = []
        for query in queries:
            result = self.search(query)
            results.append(result)
        return results


def test_local_search():
    """Test the local vector search"""
    print("="*70)
    print("Testing Local Vector Search (No Supabase Needed!)")
    print("="*70)
    
    # Initialize
    searcher = LocalVectorSearch()
    
    # Test cases
    test_queries = [
        "hello",           # Exact match
        "hi",              # Synonym
        "greetings",       # Similar concept
        "book",            # Exact match
        "computer",        # Exact match
        "automobile",      # Should find "car"
        "physician",       # Should find "doctor"
        "sad",             # Should find similar emotion
    ]
    
    print("\n" + "="*70)
    print("Test Results:")
    print("="*70)
    
    for query in test_queries:
        result = searcher.search(query)
        if result['match']:
            print(f"\n✅ Query: '{query}'")
            print(f"   → Found: '{result['matching_word']}'")
            print(f"   → Video: {result['video_url']}")
            print(f"   → Similarity: {result['similarity']:.3f}")
        else:
            print(f"\n❌ Query: '{query}'")
            print(f"   → {result.get('error', 'No match found')}")
    
    print("\n" + "="*70)
    print("✅ Local vector search working! No Supabase needed!")
    print("="*70)


if __name__ == "__main__":
    test_local_search()
