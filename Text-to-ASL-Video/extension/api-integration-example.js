// Example API Integration for ASL Translator Extension
// Replace the mockTranslation function in background.js with this implementation

class ASLAPIIntegration {
  constructor() {
    // Replace with your actual API endpoint
    this.apiEndpoint = 'https://your-asl-api.com/translate';
    this.apiKey = '';
  }

  async translateText(text) {
    if (!text || text.trim().length === 0) {
      throw new Error('No text provided for translation');
    }

    if (!this.apiKey) {
      throw new Error('API key not configured');
    }

    try {
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'X-API-Key': this.apiKey,
          'User-Agent': 'ASL-Translator-Extension/1.0.0'
        },
        body: JSON.stringify({
          text: text,
          target_language: 'asl',
          include_video: true,
          include_gif: true,
          format: 'gloss'
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API request failed: ${response.status} ${response.statusText} - ${errorData.message || ''}`);
      }

      const data = await response.json();
      
      // Validate response structure
      if (!data.gloss) {
        throw new Error('Invalid API response: missing gloss field');
      }

      return {
        gloss: data.gloss,
        videoUrl: data.videoUrl || data.video_url || null,
        gifUrl: data.gifUrl || data.gif_url || null,
        note: data.note || data.message || null,
        confidence: data.confidence || null,
        alternatives: data.alternatives || []
      };

    } catch (error) {
      console.error('API translation error:', error);
      
      // Return fallback response for network errors
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return {
          gloss: `[NETWORK ERROR: ${text.toUpperCase()}]`,
          videoUrl: null,
          gifUrl: null,
          note: 'Network error. Please check your internet connection and try again.'
        };
      }
      
      throw error;
    }
  }

  // Alternative implementation for different API structures
  async translateTextAlternative(text) {
    // Example for a different API structure
    const response = await fetch(`${this.apiEndpoint}/asl/translate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey
      },
      body: JSON.stringify({
        input_text: text,
        output_format: 'gloss',
        include_media: true
      })
    });

    const data = await response.json();
    
    return {
      gloss: data.asl_gloss,
      videoUrl: data.sign_video_url,
      gifUrl: data.sign_gif_url,
      note: data.translation_notes
    };
  }

  // Batch translation for multiple texts
  async translateBatch(texts) {
    const response = await fetch(`${this.apiEndpoint}/batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        texts: texts,
        target_language: 'asl'
      })
    });

    const data = await response.json();
    return data.translations;
  }

  // Health check for API
  async checkAPIHealth() {
    try {
      const response = await fetch(`${this.apiEndpoint}/health`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });
      
      return response.ok;
    } catch (error) {
      return false;
    }
  }
}

// Usage in background.js:
/*
// Replace the mockTranslation method with:
async translateText(text) {
  const api = new ASLAPIIntegration();
  api.apiKey = this.apiKey;
  return await api.translateText(text);
}
*/

// Example API response formats your backend should return:

/*
Format 1 (Recommended):
{
  "gloss": "HELLO",
  "videoUrl": "https://example.com/videos/hello.mp4",
  "gifUrl": "https://example.com/gifs/hello.gif",
  "note": "Standard greeting sign",
  "confidence": 0.95,
  "alternatives": [
    {
      "gloss": "HI",
      "videoUrl": "https://example.com/videos/hi.mp4"
    }
  ]
}

Format 2:
{
  "asl_gloss": "HELLO",
  "sign_video_url": "https://example.com/videos/hello.mp4",
  "sign_gif_url": "https://example.com/gifs/hello.gif",
  "translation_notes": "Standard greeting sign"
}

Format 3 (Minimal):
{
  "gloss": "HELLO",
  "videoUrl": "https://example.com/videos/hello.mp4"
}
*/

// Error handling examples:
/*
{
  "error": "Invalid API key",
  "message": "Please provide a valid API key",
  "code": "AUTH_ERROR"
}

{
  "error": "Text too long",
  "message": "Maximum text length is 500 characters",
  "code": "VALIDATION_ERROR"
}

{
  "error": "Translation not available",
  "message": "No ASL translation found for this text",
  "code": "TRANSLATION_ERROR"
}
*/ 