from flask import Flask, request, jsonify, Response
from flask_cors import CORS
import os
import tempfile
from werkzeug.utils import secure_filename
from src.backend.document_parsing import DocumentParser
from src.backend.asl_gloss_gemini import ASLGlossConverterGemini
from src.backend.local_vector_search import LocalVectorSearch
from src.backend.database import get_database
import logging
import requests
import json
import base64
from datetime import datetime
from urllib.parse import urlparse
import hashlib
import re
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Ollama API URL (for optional chat endpoint)
OLLAMA_CHAT_API_URL = os.getenv('OLLAMA_CHAT_API_URL', 'http://localhost:11434/api/chat')

# Optional: MoviePy for GIF conversion
try:
    from moviepy.editor import VideoFileClip
    MOVIEPY_AVAILABLE = True
except ImportError:
    MOVIEPY_AVAILABLE = False
    logger.warning("moviepy not installed - GIF conversion disabled")

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Instantiate Local Vector Search and ASL Gloss Converter (Gemini)
vectorizer = LocalVectorSearch()
asl_converter = ASLGlossConverterGemini()

# Initialize database
db = get_database()
logger.info("Database initialized successfully")

# Configure upload settings
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'pdf', 'txt', 'docx', 'doc', 'epub'}

# Create upload folder if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

def allowed_file(filename):
    """Check if the file extension is allowed."""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def query_language_model(prompt: str) -> dict:
    """
    Sends a user's prompt to the language model and gets a structured JSON response.
    This version uses the /api/chat endpoint with clear role separation for security.
    """
    system_message = """
    You are an intelligent assistant. Your job is to analyze the user's request and respond in a specific JSON format.
    First, classify the user's request into one of the following tasks: "definition", "sentence_example", "sentence_explanation", or "unrelated".
    Then, provide the data for that task in a "payload".

    Here are the rules for the JSON output:
    1.  For a "definition" task, the payload must contain "term", "phonetic", "definition", and "synonyms".
    2.  For a "sentence_example" task, the payload must contain a "sentence".
    3.  For a "sentence_explanation" task, the payload must contain an "explanation".
    4.  For an "unrelated" task, the payload must contain a "response" with a polite refusal.
    
    Respond ONLY with a single, valid JSON object and nothing else.
    """
    try:
        response = requests.post(
            OLLAMA_CHAT_API_URL,
            json={
                "model": "mistral",
                "messages": [
                    {"role": "system", "content": system_message},
                    {"role": "user", "content": prompt}
                ],
                "format": "json",
                "temperature": 0.0,
                "stream": False,
            },
            timeout=45
        )
        response.raise_for_status()
        
        # The /api/chat endpoint returns the JSON object in a different structure.
        raw_response_text = response.json().get("message", {}).get("content", "{}")
        
        return json.loads(raw_response_text)

    except requests.exceptions.RequestException as e:
        logger.error(f"Error calling Ollama API: {e}")
        return {"task": "unrelated", "payload": {"response": "I'm sorry, I'm having trouble connecting to my brain right now. Please try again in a moment."}}
    except json.JSONDecodeError:
        logger.error(f"Failed to decode JSON from response: {raw_response_text}")
        return {"task": "unrelated", "payload": {"response": "I'm having a little trouble thinking straight. Could you try asking in a different way?"}}
    except (KeyError, IndexError):
        logger.error(f"Incomplete response structure from Ollama: {response.json()}")
        return {"task": "unrelated", "payload": {"response": "I received an unexpected response. Please try again."}}

@app.route('/', methods=['GET'])
def index():
    """Simple homepage route to avoid 404 errors."""
    return jsonify({
        'message': 'Welcome to the ASL Translation API with Voice Support.',
        'routes': {
            '/api/health': 'Health check endpoint',
            '/api/extract-text': 'POST endpoint to extract text from documents',
            '/api/supported-formats': 'GET endpoint to list supported file types',
            '/api/chat': 'POST endpoint for all language-based chat tasks',
            '/api/text-to-asl-gloss': 'POST endpoint to convert English text to ASL gloss',

            '/api/word-to-video': 'POST endpoint to get ASL video for a word',
            '/api/words-to-videos': 'POST endpoint to get ASL videos for multiple words'
        },
'features': {
            'text_to_gloss': 'ASL gloss conversion with bracketed phrases',
            'gloss_to_videos': 'Automatic ASL video lookup for each phrase'
        }
    })

@app.route('/api/extract-text', methods=['POST'])
def extract_text():
    """
    API endpoint to extract text from uploaded documents.
    
    Expected request:
    - Content-Type: multipart/form-data
    - Body: file field containing the document
    
    Returns:
    - JSON response with extracted text or error message
    """
    try:
        # Check if file was uploaded
        if 'file' not in request.files:
            return jsonify({
                'success': False,
                'error': 'No file provided'
            }), 400
        
        file = request.files['file']
        
        # Check if file was selected
        if file.filename == '':
            return jsonify({
                'success': False,
                'error': 'No file selected'
            }), 400
        
        # Check if file type is allowed
        if not allowed_file(file.filename):
            return jsonify({
                'success': False,
                'error': f'File type not supported. Allowed types: {", ".join(ALLOWED_EXTENSIONS)}'
            }), 400
        
        # Save file temporarily
        filename = secure_filename(file.filename)
        temp_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(temp_path)
        
        try:
            # Extract text using the existing DocumentParser
            parser = DocumentParser()
            extracted_text = parser.extract_text(temp_path)
            
            if extracted_text is None:
                return jsonify({
                    'success': False,
                    'error': 'Failed to extract text from document'
                }), 500
            
            return jsonify({
                'success': True,
                'text': extracted_text,
                'filename': filename,
                'text_length': len(extracted_text)
            })
            
        finally:
            # Clean up temporary file
            if os.path.exists(temp_path):
                os.remove(temp_path)
                
    except Exception as e:
        logger.error(f"Error processing file: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Internal server error: {str(e)}'
        }), 500

@app.route('/api/chat', methods=['POST'])
def chat_handler():
    """
    Handles all general chat interactions by classifying the user's intent.
    """
    data = request.get_json()
    prompt = data.get("prompt", "").strip()
    
    if not prompt:
        return jsonify({"error": "A 'prompt' must be provided."}), 400

    logger.info(f"Received chat prompt: '{prompt}'")
    result = query_language_model(prompt)

    if "error" in result:
        return jsonify(result), 500
        
    return jsonify(result)

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'message': 'Text extraction API is running'
    })

@app.route('/api/supported-formats', methods=['GET'])
def get_supported_formats():
    """Get list of supported file formats."""
    return jsonify({
        'success': True,
        'formats': list(ALLOWED_EXTENSIONS),
        'max_file_size_mb': app.config['MAX_CONTENT_LENGTH'] // (1024 * 1024)
    })


@app.route('/api/word-to-video', methods=['POST'])
def convert_word_to_video():
    """
    Get video of ASL sign from local database based on embedding of word
    """
    try:
        data = request.get_json()
        query = data.get("query", "")
        # Use local vector search instead of Supabase
        result = vectorizer.search(query)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/words-to-videos', methods=['POST'])
def convert_words_to_videos():
    """
    Get videos of ASL signs from local database based on embeddings of a list of words.
    Expects JSON: { "queries": ["word1", "word2", ...] }
    """
    try:
        data = request.get_json()
        queries = data.get("queries", [])
        if not isinstance(queries, list) or not queries:
            return jsonify({"error": "A non-empty list of words must be provided as 'queries'."}), 400

        results = vectorizer.search_multiple(queries)
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/text-to-asl-gloss', methods=['POST'])
def convert_text_to_asl_gloss():
    """
    Convert English text to ASL gloss format.
    Expects JSON: { "text": "English text to convert" }
    Returns: { "success": true, "gloss": "ASL GLOSS FORMAT", "original_text": "..." }
    """
    try:
        data = request.get_json()
        text = data.get("text", "").strip()
        
        if not text:
            return jsonify({
                "success": False,
                "error": "No text provided for conversion"
            }), 400
        
        # Convert text to ASL gloss
        asl_gloss = asl_converter.convert_text(text)
        
        return jsonify({
            "success": True,
            "gloss": asl_gloss,
            "original_text": text
        })
        
    except Exception as e:
        logger.error(f"ASL gloss conversion error: {str(e)}")
        return jsonify({
            "success": False,
            "error": f"ASL gloss conversion failed: {str(e)}"
        }), 500


@app.route('/api/text-to-asl-complete', methods=['POST'])
def text_to_asl_complete():
    """
    Complete text-to-ASL conversion with videos.
    Converts text to gloss and returns videos for each phrase.
    Expects JSON: { "text": "English text to convert", "session_id": "optional" }
    Returns: { "success": true, "gloss": "ASL GLOSS", "videos": [...], "original_text": "...", "translation_id": 123 }
    """
    try:
        data = request.get_json()
        text = data.get("text", "").strip()
        session_id = data.get("session_id", None)
        
        if not text:
            return jsonify({
                "success": False,
                "error": "No text provided for conversion"
            }), 400
        
        # Convert text to ASL gloss
        asl_gloss = asl_converter.convert_text(text)
        
        # Get videos for each phrase in the gloss
        videos = get_asl_videos_for_gloss(asl_gloss)
        
        # Store in database
        translation_id = db.store_translation(
            user_input=text,
            asl_gloss=asl_gloss,
            video_results=videos,
            success=True
        )
        
        # Update session if provided
        if session_id:
            db.update_session(session_id)
        
        return jsonify({
            "success": True,
            "gloss": asl_gloss,
            "videos": videos,
            "original_text": text,
            "video_count": len([v for v in videos if v.get('video_url')]),
            "translation_id": translation_id
        })
        
    except Exception as e:
        logger.error(f"Complete ASL conversion error: {str(e)}")
        
        # Store failed translation
        try:
            db.store_translation(
                user_input=text if 'text' in locals() else '',
                asl_gloss='',
                video_results=[],
                success=False
            )
        except:
            pass
        
        return jsonify({
            "success": False,
            "error": f"ASL conversion failed: {str(e)}"
        }), 500


def get_asl_videos_for_gloss(asl_gloss):
    """
    Get ASL videos for each phrase in the gloss using local vector search
    """
    try:
        videos = []
        
        # Extract phrases from bracketed gloss: [PHRASE1] [PHRASE2] -> ["PHRASE1", "PHRASE2"]
        phrases = re.findall(r'\[([^\]]+)\]', asl_gloss)
        
        for phrase in phrases:
            # Use local vector search to find videos
            try:
                query = phrase.replace('_', ' ').lower()
                result = vectorizer.search(query)
                if result.get('match') and 'video_url' in result:
                    videos.append({
                        'phrase': phrase,
                        'query': query,
                        'video_url': result['video_url'],
                        'similarity': result.get('similarity', 0),
                        'matching_word': result.get('matching_word', phrase)
                    })
                else:
                    videos.append({
                        'phrase': phrase,
                        'query': query,
                        'video_url': None,
                        'error': result.get('error', 'No match found')
                    })
            except Exception as e:
                logger.warning(f"Failed to get video for phrase '{phrase}': {str(e)}")
                videos.append({
                    'phrase': phrase,
                    'query': phrase.replace('_', ' ').lower(),
                    'video_url': None,
                    'error': str(e)
                })
        
        return videos
        
    except Exception as e:
        logger.error(f"Error getting ASL videos: {str(e)}")
        return []

@app.route('/api/video-proxy')
def video_proxy():
    """Proxy video requests to handle CORS issues"""
    video_url = request.args.get('url')
    
    if not video_url:
        return jsonify({'error': 'No video URL provided'}), 400
    
    try:
        # Validate URL is from our trusted R2 domain
        if not video_url.startswith('https://pub-b647b3158de6415d84c147060a5cd091.r2.dev/'):
            return jsonify({'error': 'Invalid video URL'}), 400
        
        # Stream the video from R2
        response = requests.get(video_url, stream=True)
        
        if response.status_code != 200:
            return jsonify({'error': 'Video not found'}), 404
        
        # Create a generator to stream the video content
        def generate():
            for chunk in response.iter_content(chunk_size=8192):
                yield chunk
        
        # Return video with proper headers
        flask_response = Response(
            generate(),
            status=200,
            headers={
                'Content-Type': response.headers.get('Content-Type', 'video/mp4'),
                'Content-Length': response.headers.get('Content-Length'),
                'Accept-Ranges': 'bytes',
                'Cache-Control': 'public, max-age=3600',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
                'Access-Control-Allow-Headers': 'Range, Content-Type',
            }
        )
        
        return flask_response
        
    except Exception as e:
        print(f"Video proxy error: {e}")
        return jsonify({'error': 'Failed to fetch video'}), 500

def download_video_locally(video_url, local_dir="downloads"):
    """Download video from URL to local storage and return local path"""
    try:
        # Create downloads directory if it doesn't exist
        os.makedirs(local_dir, exist_ok=True)
        
        # Generate a unique filename based on URL hash
        url_hash = hashlib.md5(video_url.encode()).hexdigest()
        filename = f"{url_hash}.mp4"
        local_path = os.path.join(local_dir, filename)
        
        # Check if file already exists
        if os.path.exists(local_path):
            return local_path
        
        # Download the video
        print(f"Downloading video from {video_url}")
        response = requests.get(video_url, stream=True, timeout=30)
        response.raise_for_status()
        
        # Save to local file
        with open(local_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        
        print(f"Video saved to {local_path}")
        return local_path
        
    except Exception as e:
        print(f"Error downloading video: {e}")
        return None

@app.route('/api/download-video', methods=['POST'])
def download_video():
    """Download video from R2 URL and return local path"""
    try:
        data = request.get_json()
        video_url = data.get('video_url') or data.get('url')  # Support both parameter names
        
        if not video_url:
            return jsonify({'success': False, 'error': 'No URL provided'}), 400
            
        local_path = download_video_locally(video_url)
        
        if local_path:
            # Return the filename that can be served
            filename = os.path.basename(local_path)
            return jsonify({
                'success': True,
                'filename': filename,
                'local_url': f"/api/serve-video/{filename}",
                'original_url': video_url
            })
        else:
            return jsonify({'success': False, 'error': 'Failed to download video'}), 500
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/serve-video/<filename>')
def serve_video(filename):
    """Serve downloaded video files with proper byte range support"""
    try:
        local_dir = "downloads"
        file_path = os.path.join(local_dir, filename)
        
        if not os.path.exists(file_path):
            return "File not found", 404
            
        file_size = os.path.getsize(file_path)
        
        # Handle range requests (crucial for video playback)
        range_header = request.headers.get('Range', None)
        
        if range_header:
            # Parse range header (e.g., "bytes=0-1023")
            byte_start = 0
            byte_end = file_size - 1
            
            if range_header:
                match = re.search(r'bytes=(\d+)-(\d*)', range_header)
                if match:
                    byte_start = int(match.group(1))
                    if match.group(2):
                        byte_end = int(match.group(2))
            
            content_length = byte_end - byte_start + 1
            
            def generate_range():
                with open(file_path, 'rb') as f:
                    f.seek(byte_start)
                    remaining = content_length
                    while remaining:
                        chunk_size = min(8192, remaining)
                        chunk = f.read(chunk_size)
                        if not chunk:
                            break
                        remaining -= len(chunk)
                        yield chunk
            
            response = Response(
                generate_range(),
                206,  # Partial Content
                mimetype='video/mp4',
                direct_passthrough=True
            )
            
            response.headers['Content-Range'] = f'bytes {byte_start}-{byte_end}/{file_size}'
            response.headers['Accept-Ranges'] = 'bytes'
            response.headers['Content-Length'] = str(content_length)
            response.headers['Cache-Control'] = 'no-cache'
            
        else:
            # Serve full file
            def generate_full():
                with open(file_path, 'rb') as f:
                    while True:
                        chunk = f.read(8192)
                        if not chunk:
                            break
                        yield chunk
            
            response = Response(
                generate_full(),
                mimetype='video/mp4',
                direct_passthrough=True
            )
            
            response.headers['Content-Length'] = str(file_size)
            response.headers['Accept-Ranges'] = 'bytes'
            response.headers['Cache-Control'] = 'no-cache'
        
        response.headers['Content-Disposition'] = f'inline; filename={filename}'
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Access-Control-Allow-Methods'] = 'GET, HEAD, OPTIONS'
        response.headers['Access-Control-Allow-Headers'] = 'Range, Content-Type'
        response.headers['Access-Control-Expose-Headers'] = 'Content-Length, Content-Range, Accept-Ranges'
        return response
        
    except Exception as e:
        print(f"Error serving video: {e}")
        return f"Error serving video: {e}", 500

@app.route('/api/convert-to-gif', methods=['POST'])
def convert_video_to_gif():
    """Convert video to GIF using MoviePy"""
    if not MOVIEPY_AVAILABLE:
        return jsonify({
            'success': False,
            'error': 'MoviePy not installed. Install with: pip install moviepy'
        }), 501
    
    try:
        data = request.get_json()
        video_url = data.get('video_url') or data.get('url')
        
        if not video_url:
            return jsonify({'success': False, 'error': 'No video URL provided'}), 400
        
        # First download the video locally
        local_video_path = download_video_locally(video_url)
        
        if not local_video_path:
            return jsonify({'success': False, 'error': 'Failed to download video'}), 500
        
        # Generate GIF filename
        video_filename = os.path.basename(local_video_path)
        gif_filename = video_filename.replace('.mp4', '.gif')
        gif_path = os.path.join('downloads', gif_filename)
        
        # Check if GIF already exists
        if os.path.exists(gif_path):
            return jsonify({
                'success': True,
                'gif_filename': gif_filename,
                'gif_url': f"/api/serve-gif/{gif_filename}",
                'original_url': video_url
            })
        
        # Convert video to GIF using MoviePy
        try:
            # Load video clip
            clip = VideoFileClip(local_video_path)
            
            # Optimize for web: resize and reduce frame rate
            # Resize to max width of 320px while maintaining aspect ratio
            if clip.w > 320:
                clip = clip.resize(width=320)
            
            # Reduce frame rate to 10 FPS for smaller file size
            clip = clip.set_fps(10)
            
            # Limit duration to 10 seconds max to prevent huge GIFs
            if clip.duration > 10:
                clip = clip.subclip(0, 10)
            
            # Write GIF with optimized settings
            clip.write_gif(
                gif_path,
                fps=10,
                opt='nq',  # No quantization (better quality)
                program='ffmpeg',
                verbose=False,
                logger=None
            )
            
            # Clean up video clip
            clip.close()
            
            # Check if GIF was created successfully
            if os.path.exists(gif_path):
                gif_size = os.path.getsize(gif_path)
                return jsonify({
                    'success': True,
                    'gif_filename': gif_filename,
                    'gif_url': f"/api/serve-gif/{gif_filename}",
                    'gif_size': gif_size,
                    'original_url': video_url
                })
            else:
                return jsonify({'success': False, 'error': 'GIF file was not created'}), 500
                
        except Exception as e:
            logger.error(f"MoviePy conversion error: {str(e)}")
            return jsonify({'success': False, 'error': f'Conversion failed: {str(e)}'}), 500
            
    except Exception as e:
        logger.error(f"GIF conversion error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/serve-gif/<filename>')
def serve_gif(filename):
    """Serve GIF files"""
    try:
        local_dir = "downloads"
        file_path = os.path.join(local_dir, filename)
        
        if not os.path.exists(file_path):
            return "GIF not found", 404
            
        file_size = os.path.getsize(file_path)
        
        def generate_gif():
            with open(file_path, 'rb') as f:
                while True:
                    chunk = f.read(8192)
                    if not chunk:
                        break
                    yield chunk
        
        response = Response(
            generate_gif(),
            mimetype='image/gif',
            direct_passthrough=True
        )
        
        response.headers['Content-Length'] = str(file_size)
        response.headers['Content-Disposition'] = f'inline; filename={filename}'
        response.headers['Cache-Control'] = 'public, max-age=3600'
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Access-Control-Allow-Methods'] = 'GET, HEAD, OPTIONS'
        response.headers['Access-Control-Allow-Headers'] = 'Range, Content-Type'
        
        return response
        
    except Exception as e:
        logger.error(f"Error serving GIF: {e}")
        return f"Error serving GIF: {e}", 500

@app.route('/api/generate-asl-video', methods=['POST'])
def generate_asl_video():
    """
    Generate a combined ASL video from multiple video URLs
    """
    try:
        data = request.get_json()
        video_urls = data.get('video_urls', [])
        text = data.get('text', 'asl_translation')
        translation_id = data.get('translation_id', None)
        
        if not video_urls:
            return jsonify({'success': False, 'error': 'No video URLs provided'}), 400
        
        # Import video generation module
        from src.video_generation.fixed_video_gen import create_multi_stitched_video
        
        # Download videos locally
        local_video_paths = []
        for url in video_urls:
            local_path = _download_video_for_generation(url)
            if local_path:
                local_video_paths.append(local_path)
        
        if not local_video_paths:
            return jsonify({'success': False, 'error': 'Failed to download videos'}), 500
        
        # Generate output filename
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        output_filename = f"asl_{timestamp}.mp4"
        output_path = os.path.join("generated_videos", output_filename)
        os.makedirs("generated_videos", exist_ok=True)
        
        # Handle single video (just copy it) or multiple videos (stitch them)
        if len(local_video_paths) == 1:
            # For single video, just copy it to output
            import shutil
            shutil.copy(local_video_paths[0], output_path)
            logger.info(f"Single video copied to {output_path}")
            frame_count = None
            duration = None
        else:
            # Create stitched video for multiple signs
            create_multi_stitched_video(local_video_paths, output_path, transition_steps=10)
            # Estimate frame count and duration
            frame_count = len(local_video_paths) * 30  # Rough estimate
            duration = frame_count / 30.0
        
        # Store generated video in database if translation_id provided
        if translation_id:
            db.store_generated_video(
                translation_id=translation_id,
                filename=output_filename,
                file_path=output_path,
                duration=duration,
                frame_count=frame_count
            )
        
        # Return video URL
        video_url = f"/api/serve-generated-video/{output_filename}"
        
        return jsonify({
            'success': True,
            'video_url': video_url,
            'filename': output_filename,
            'sign_count': len(local_video_paths)
        })
        
    except Exception as e:
        logger.error(f"Video generation error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

def _download_video_for_generation(video_url, local_dir="temp_videos"):
    """Download video from URL to local storage for video generation"""
    try:
        os.makedirs(local_dir, exist_ok=True)
        
        # Generate filename from URL
        url_hash = hashlib.md5(video_url.encode()).hexdigest()
        filename = f"{url_hash}.mp4"
        local_path = os.path.join(local_dir, filename)
        
        # Check if already downloaded
        if os.path.exists(local_path):
            return local_path
        
        # Download video
        logger.info(f"Downloading video from {video_url}")
        response = requests.get(video_url, stream=True, timeout=30)
        response.raise_for_status()
        
        with open(local_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        
        logger.info(f"Video saved to {local_path}")
        return local_path
        
    except Exception as e:
        logger.error(f"Error downloading video: {e}")
        return None

@app.route('/api/serve-generated-video/<filename>')
def serve_generated_video(filename):
    """Serve generated ASL videos"""
    try:
        file_path = os.path.join("generated_videos", filename)
        
        if not os.path.exists(file_path):
            return "Video not found", 404
            
        file_size = os.path.getsize(file_path)
        
        # Handle range requests for video playback
        range_header = request.headers.get('Range', None)
        
        if range_header:
            byte_start = 0
            byte_end = file_size - 1
            
            match = re.search(r'bytes=(\d+)-(\d*)', range_header)
            if match:
                byte_start = int(match.group(1))
                if match.group(2):
                    byte_end = int(match.group(2))
            
            content_length = byte_end - byte_start + 1
            
            def generate_range():
                with open(file_path, 'rb') as f:
                    f.seek(byte_start)
                    remaining = content_length
                    while remaining:
                        chunk_size = min(8192, remaining)
                        chunk = f.read(chunk_size)
                        if not chunk:
                            break
                        remaining -= len(chunk)
                        yield chunk
            
            response = Response(generate_range(), 206, mimetype='video/mp4', direct_passthrough=True)
            response.headers['Content-Range'] = f'bytes {byte_start}-{byte_end}/{file_size}'
            response.headers['Accept-Ranges'] = 'bytes'
            response.headers['Content-Length'] = str(content_length)
        else:
            def generate_full():
                with open(file_path, 'rb') as f:
                    while True:
                        chunk = f.read(8192)
                        if not chunk:
                            break
                        yield chunk
            
            response = Response(generate_full(), mimetype='video/mp4', direct_passthrough=True)
            response.headers['Content-Length'] = str(file_size)
            response.headers['Accept-Ranges'] = 'bytes'
        
        response.headers['Content-Disposition'] = f'inline; filename={filename}'
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Cache-Control'] = 'public, max-age=3600'
        
        return response
        
    except Exception as e:
        logger.error(f"Error serving generated video: {e}")
        return f"Error: {e}", 500

@app.route('/api/debug-pipeline', methods=['POST'])
def debug_pipeline():
    """
    Debug endpoint that runs the full pipeline step by step and returns
    detailed results for each stage. This helps identify where failures occur.
    """
    steps = []
    try:
        data = request.get_json()
        text = data.get('text', '').strip()
        
        if not text:
            return jsonify({'success': False, 'error': 'No text provided'}), 400
        
        # Step 1: Check Gemini API key
        api_key = os.getenv('GEMINI_API_KEY')
        steps.append({
            'step': 1,
            'name': 'Check Gemini API Key',
            'status': 'success' if api_key else 'error',
            'detail': f'Key present: {bool(api_key)}, length: {len(api_key) if api_key else 0}'
        })
        
        if not api_key:
            return jsonify({'success': False, 'steps': steps, 'error': 'GEMINI_API_KEY not set'}), 500
        
        # Step 2: Convert text to ASL gloss
        try:
            asl_gloss = asl_converter.convert_text(text)
            steps.append({
                'step': 2,
                'name': 'Text to ASL Gloss (Gemini)',
                'status': 'success',
                'detail': asl_gloss
            })
        except Exception as e:
            steps.append({
                'step': 2,
                'name': 'Text to ASL Gloss (Gemini)',
                'status': 'error',
                'detail': str(e)
            })
            return jsonify({'success': False, 'steps': steps, 'error': f'Gloss conversion failed: {str(e)}'}), 500
        
        # Step 3: Extract phrases from gloss
        phrases = re.findall(r'\[([^\]]+)\]', asl_gloss)
        steps.append({
            'step': 3,
            'name': 'Extract Phrases from Gloss',
            'status': 'success' if phrases else 'warning',
            'detail': phrases if phrases else 'No bracketed phrases found in gloss'
        })
        
        if not phrases:
            return jsonify({'success': False, 'steps': steps, 'error': 'No phrases extracted from gloss'}), 500
        
        # Step 4: Vector search for each phrase
        video_results = []
        for phrase in phrases:
            query = phrase.replace('_', ' ').lower()
            try:
                result = vectorizer.search(query)
                video_results.append({
                    'phrase': phrase,
                    'query': query,
                    'match': result.get('match', False),
                    'matching_word': result.get('matching_word', ''),
                    'video_url': result.get('video_url', ''),
                    'similarity': result.get('similarity', 0),
                    'error': result.get('error', '')
                })
            except Exception as e:
                video_results.append({
                    'phrase': phrase,
                    'query': query,
                    'match': False,
                    'error': str(e)
                })
        
        matched = [v for v in video_results if v.get('match')]
        steps.append({
            'step': 4,
            'name': 'Vector Search for Videos',
            'status': 'success' if matched else 'error',
            'detail': f'{len(matched)}/{len(video_results)} phrases matched',
            'results': video_results
        })
        
        # Step 5: Check video URLs are accessible
        video_urls = [v['video_url'] for v in matched if v.get('video_url')]
        accessible_urls = []
        for url in video_urls:
            try:
                resp = requests.head(url, timeout=5)
                accessible = resp.status_code in [200, 206]
                accessible_urls.append({'url': url, 'accessible': accessible, 'status_code': resp.status_code})
            except Exception as e:
                accessible_urls.append({'url': url, 'accessible': False, 'error': str(e)})
        
        ok_urls = [u for u in accessible_urls if u.get('accessible')]
        steps.append({
            'step': 5,
            'name': 'Check Video URL Accessibility',
            'status': 'success' if ok_urls else 'error',
            'detail': f'{len(ok_urls)}/{len(accessible_urls)} videos accessible',
            'results': accessible_urls
        })
        
        return jsonify({
            'success': bool(ok_urls),
            'steps': steps,
            'original_text': text,
            'gloss': asl_gloss,
            'phrases': phrases,
            'video_urls': [u['url'] for u in ok_urls],
            'video_count': len(ok_urls)
        })
        
    except Exception as e:
        steps.append({
            'step': 0,
            'name': 'Pipeline Error',
            'status': 'error', 
            'detail': str(e)
        })
        return jsonify({'success': False, 'steps': steps, 'error': str(e)}), 500

# ═══════════════════════════════════════════════════════════════════════════
# DATABASE API ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@app.route('/api/database/recent', methods=['GET'])
def get_recent_translations():
    """Get recent translations from database"""
    try:
        limit = request.args.get('limit', 20, type=int)
        translations = db.get_recent_translations(limit=limit)
        return jsonify({
            'success': True,
            'translations': translations,
            'count': len(translations)
        })
    except Exception as e:
        logger.error(f"Error getting recent translations: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/database/search', methods=['GET'])
def search_translations():
    """Search translations by text"""
    try:
        query = request.args.get('q', '')
        limit = request.args.get('limit', 10, type=int)
        
        if not query:
            return jsonify({'success': False, 'error': 'No search query provided'}), 400
        
        results = db.search_translations(query, limit=limit)
        return jsonify({
            'success': True,
            'results': results,
            'count': len(results),
            'query': query
        })
    except Exception as e:
        logger.error(f"Error searching translations: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/database/translation/<int:translation_id>', methods=['GET'])
def get_translation_details(translation_id):
    """Get detailed information about a specific translation"""
    try:
        translation = db.get_translation_by_id(translation_id)
        
        if not translation:
            return jsonify({'success': False, 'error': 'Translation not found'}), 404
        
        return jsonify({
            'success': True,
            'translation': translation
        })
    except Exception as e:
        logger.error(f"Error getting translation details: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/database/popular', methods=['GET'])
def get_popular_phrases():
    """Get most popular/frequently translated phrases"""
    try:
        limit = request.args.get('limit', 10, type=int)
        popular = db.get_popular_phrases(limit=limit)
        return jsonify({
            'success': True,
            'phrases': popular,
            'count': len(popular)
        })
    except Exception as e:
        logger.error(f"Error getting popular phrases: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/database/statistics', methods=['GET'])
def get_database_statistics():
    """Get database statistics"""
    try:
        stats = db.get_statistics()
        return jsonify({
            'success': True,
            'statistics': stats
        })
    except Exception as e:
        logger.error(f"Error getting statistics: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/database/export', methods=['GET'])
def export_database():
    """Export database to JSON file"""
    try:
        output_file = request.args.get('filename', 'asl_database_export.json')
        success = db.export_to_json(output_file)
        
        if success:
            return jsonify({
                'success': True,
                'message': f'Database exported to {output_file}',
                'filename': output_file
            })
        else:
            return jsonify({'success': False, 'error': 'Export failed'}), 500
            
    except Exception as e:
        logger.error(f"Error exporting database: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)