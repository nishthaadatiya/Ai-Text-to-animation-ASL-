#!/usr/bin/env python3
"""
SQLite Database Manager for Text-to-ASL Video System
Stores user inputs, ASL gloss translations, and video mappings
"""

import sqlite3
import json
from datetime import datetime
from pathlib import Path
import logging

logger = logging.getLogger(__name__)


class ASLDatabase:
    """Manages SQLite database for storing user translations and video mappings"""
    
    def __init__(self, db_path='asl_translations.db'):
        """Initialize database connection and create tables if needed"""
        self.db_path = db_path
        self.conn = None
        self.cursor = None
        self._connect()
        self._create_tables()
    
    def _connect(self):
        """Establish database connection"""
        try:
            self.conn = sqlite3.connect(self.db_path, check_same_thread=False)
            self.conn.row_factory = sqlite3.Row  # Enable column access by name
            self.cursor = self.conn.cursor()
            logger.info(f"Connected to database: {self.db_path}")
        except sqlite3.Error as e:
            logger.error(f"Database connection error: {e}")
            raise
    
    def _create_tables(self):
        """Create database tables if they don't exist"""
        try:
            # Main translations table
            self.cursor.execute('''
                CREATE TABLE IF NOT EXISTS translations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_input TEXT NOT NULL,
                    asl_gloss TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    video_count INTEGER DEFAULT 0,
                    success BOOLEAN DEFAULT 1
                )
            ''')
            
            # Video mappings table (one-to-many with translations)
            self.cursor.execute('''
                CREATE TABLE IF NOT EXISTS video_mappings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    translation_id INTEGER NOT NULL,
                    phrase TEXT NOT NULL,
                    matched_word TEXT,
                    video_url TEXT,
                    similarity REAL DEFAULT 1.0,
                    sequence_order INTEGER NOT NULL,
                    FOREIGN KEY (translation_id) REFERENCES translations(id) ON DELETE CASCADE
                )
            ''')
            
            # Generated videos table
            self.cursor.execute('''
                CREATE TABLE IF NOT EXISTS generated_videos (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    translation_id INTEGER NOT NULL,
                    filename TEXT NOT NULL,
                    file_path TEXT NOT NULL,
                    duration_seconds REAL,
                    frame_count INTEGER,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (translation_id) REFERENCES translations(id) ON DELETE CASCADE
                )
            ''')
            
            # User sessions table (optional - for tracking usage)
            self.cursor.execute('''
                CREATE TABLE IF NOT EXISTS user_sessions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT UNIQUE,
                    first_access TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    last_access TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    translation_count INTEGER DEFAULT 0
                )
            ''')
            
            # Create indexes for better query performance
            self.cursor.execute('''
                CREATE INDEX IF NOT EXISTS idx_translations_input 
                ON translations(user_input)
            ''')
            
            self.cursor.execute('''
                CREATE INDEX IF NOT EXISTS idx_translations_created 
                ON translations(created_at)
            ''')
            
            self.cursor.execute('''
                CREATE INDEX IF NOT EXISTS idx_video_mappings_translation 
                ON video_mappings(translation_id)
            ''')
            
            self.conn.commit()
            logger.info("Database tables created/verified successfully")
            
        except sqlite3.Error as e:
            logger.error(f"Error creating tables: {e}")
            raise
    
    def store_translation(self, user_input, asl_gloss, video_results, success=True):
        """
        Store a complete translation with video mappings
        
        Args:
            user_input (str): Original text from user
            asl_gloss (str): ASL gloss translation
            video_results (list): List of dicts with phrase, matched_word, video_url, similarity
            success (bool): Whether translation was successful
            
        Returns:
            int: Translation ID
        """
        try:
            # Insert main translation record
            self.cursor.execute('''
                INSERT INTO translations (user_input, asl_gloss, video_count, success)
                VALUES (?, ?, ?, ?)
            ''', (user_input, asl_gloss, len(video_results), success))
            
            translation_id = self.cursor.lastrowid
            
            # Insert video mappings
            for idx, result in enumerate(video_results):
                self.cursor.execute('''
                    INSERT INTO video_mappings 
                    (translation_id, phrase, matched_word, video_url, similarity, sequence_order)
                    VALUES (?, ?, ?, ?, ?, ?)
                ''', (
                    translation_id,
                    result.get('phrase', ''),
                    result.get('matched_word', result.get('matching_word', '')),
                    result.get('video_url', ''),
                    result.get('similarity', 1.0),
                    idx
                ))
            
            self.conn.commit()
            logger.info(f"Stored translation ID {translation_id}: '{user_input}' -> '{asl_gloss}'")
            return translation_id
            
        except sqlite3.Error as e:
            logger.error(f"Error storing translation: {e}")
            self.conn.rollback()
            return None
    
    def store_generated_video(self, translation_id, filename, file_path, duration=None, frame_count=None):
        """
        Store information about a generated video
        
        Args:
            translation_id (int): ID of the translation
            filename (str): Generated video filename
            file_path (str): Full path to video file
            duration (float): Video duration in seconds
            frame_count (int): Total number of frames
            
        Returns:
            int: Generated video ID
        """
        try:
            self.cursor.execute('''
                INSERT INTO generated_videos 
                (translation_id, filename, file_path, duration_seconds, frame_count)
                VALUES (?, ?, ?, ?, ?)
            ''', (translation_id, filename, file_path, duration, frame_count))
            
            self.conn.commit()
            video_id = self.cursor.lastrowid
            logger.info(f"Stored generated video ID {video_id}: {filename}")
            return video_id
            
        except sqlite3.Error as e:
            logger.error(f"Error storing generated video: {e}")
            self.conn.rollback()
            return None
    
    def get_translation_by_id(self, translation_id):
        """Get a translation record by ID with all video mappings"""
        try:
            # Get translation
            self.cursor.execute('''
                SELECT * FROM translations WHERE id = ?
            ''', (translation_id,))
            translation = dict(self.cursor.fetchone())
            
            # Get video mappings
            self.cursor.execute('''
                SELECT * FROM video_mappings 
                WHERE translation_id = ?
                ORDER BY sequence_order
            ''', (translation_id,))
            translation['video_mappings'] = [dict(row) for row in self.cursor.fetchall()]
            
            # Get generated videos
            self.cursor.execute('''
                SELECT * FROM generated_videos 
                WHERE translation_id = ?
                ORDER BY created_at DESC
            ''', (translation_id,))
            translation['generated_videos'] = [dict(row) for row in self.cursor.fetchall()]
            
            return translation
            
        except sqlite3.Error as e:
            logger.error(f"Error retrieving translation: {e}")
            return None
    
    def search_translations(self, query, limit=10):
        """
        Search for translations by user input text
        
        Args:
            query (str): Search query
            limit (int): Maximum results to return
            
        Returns:
            list: List of matching translation records
        """
        try:
            self.cursor.execute('''
                SELECT id, user_input, asl_gloss, created_at, video_count, success
                FROM translations
                WHERE user_input LIKE ?
                ORDER BY created_at DESC
                LIMIT ?
            ''', (f'%{query}%', limit))
            
            return [dict(row) for row in self.cursor.fetchall()]
            
        except sqlite3.Error as e:
            logger.error(f"Error searching translations: {e}")
            return []
    
    def get_recent_translations(self, limit=20):
        """Get most recent translations"""
        try:
            self.cursor.execute('''
                SELECT id, user_input, asl_gloss, created_at, video_count, success
                FROM translations
                ORDER BY created_at DESC
                LIMIT ?
            ''', (limit,))
            
            return [dict(row) for row in self.cursor.fetchall()]
            
        except sqlite3.Error as e:
            logger.error(f"Error getting recent translations: {e}")
            return []
    
    def get_popular_phrases(self, limit=10):
        """Get most frequently translated phrases"""
        try:
            self.cursor.execute('''
                SELECT user_input, COUNT(*) as count, 
                       MAX(created_at) as last_used
                FROM translations
                WHERE success = 1
                GROUP BY LOWER(user_input)
                ORDER BY count DESC, last_used DESC
                LIMIT ?
            ''', (limit,))
            
            return [dict(row) for row in self.cursor.fetchall()]
            
        except sqlite3.Error as e:
            logger.error(f"Error getting popular phrases: {e}")
            return []
    
    def get_statistics(self):
        """Get database statistics"""
        try:
            stats = {}
            
            # Total translations
            self.cursor.execute('SELECT COUNT(*) as count FROM translations')
            stats['total_translations'] = self.cursor.fetchone()['count']
            
            # Successful translations
            self.cursor.execute('SELECT COUNT(*) as count FROM translations WHERE success = 1')
            stats['successful_translations'] = self.cursor.fetchone()['count']
            
            # Total videos generated
            self.cursor.execute('SELECT COUNT(*) as count FROM generated_videos')
            stats['total_videos_generated'] = self.cursor.fetchone()['count']
            
            # Unique phrases
            self.cursor.execute('SELECT COUNT(DISTINCT LOWER(user_input)) as count FROM translations')
            stats['unique_phrases'] = self.cursor.fetchone()['count']
            
            # Average video count per translation
            self.cursor.execute('SELECT AVG(video_count) as avg FROM translations WHERE success = 1')
            stats['avg_videos_per_translation'] = round(self.cursor.fetchone()['avg'] or 0, 2)
            
            # Date range
            self.cursor.execute('SELECT MIN(created_at) as first, MAX(created_at) as last FROM translations')
            row = self.cursor.fetchone()
            stats['first_translation'] = row['first']
            stats['last_translation'] = row['last']
            
            return stats
            
        except sqlite3.Error as e:
            logger.error(f"Error getting statistics: {e}")
            return {}
    
    def update_session(self, session_id):
        """Update or create user session"""
        try:
            self.cursor.execute('''
                INSERT INTO user_sessions (session_id, translation_count)
                VALUES (?, 1)
                ON CONFLICT(session_id) DO UPDATE SET
                    last_access = CURRENT_TIMESTAMP,
                    translation_count = translation_count + 1
            ''', (session_id,))
            
            self.conn.commit()
            
        except sqlite3.Error as e:
            logger.error(f"Error updating session: {e}")
    
    def export_to_json(self, output_file='asl_database_export.json'):
        """Export entire database to JSON file"""
        try:
            data = {
                'translations': self.get_recent_translations(limit=1000),
                'statistics': self.get_statistics(),
                'export_date': datetime.now().isoformat()
            }
            
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            
            logger.info(f"Database exported to {output_file}")
            return True
            
        except Exception as e:
            logger.error(f"Error exporting database: {e}")
            return False
    
    def close(self):
        """Close database connection"""
        if self.conn:
            self.conn.close()
            logger.info("Database connection closed")
    
    def __enter__(self):
        """Context manager entry"""
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit"""
        self.close()


# Singleton instance
_db_instance = None

def get_database():
    """Get or create database singleton instance"""
    global _db_instance
    if _db_instance is None:
        _db_instance = ASLDatabase()
    return _db_instance
