import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Download, RotateCcw, ExternalLink, Play, Pause, RefreshCw } from 'lucide-react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

interface GifPlayerProps {
  videoUrl: string;
  className?: string;
  title?: string;
  onError?: (error: string) => void;
  phrase?: string;
  similarity?: number;
  controls?: boolean;
}

const GifPlayer: React.FC<GifPlayerProps> = ({ 
  videoUrl, 
  className = '', 
  title, 
  onError, 
  phrase,
  similarity,
  controls = true 
}) => {
  const [status, setStatus] = useState<'loading' | 'downloading' | 'converting' | 'ready' | 'error'>('loading');
  const [localVideoUrl, setLocalVideoUrl] = useState<string>('');
  const [gifUrl, setGifUrl] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const [conversionProgress, setConversionProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const ffmpegRef = useRef<FFmpeg>(new FFmpeg());
  const gifRef = useRef<HTMLImageElement>(null);

  // Initialize FFmpeg
  const initFFmpeg = async () => {
    const ffmpeg = ffmpegRef.current;
    
    if (!ffmpeg.loaded) {
      try {
        const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.2/dist/umd';
        ffmpeg.on('log', ({ message }) => {
          console.log('FFmpeg:', message);
        });
        
        ffmpeg.on('progress', ({ progress }) => {
          setConversionProgress(Math.round(progress * 100));
        });

        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        });
        
        console.log('FFmpeg loaded successfully');
      } catch (error) {
        console.error('Failed to load FFmpeg:', error);
        throw new Error('Failed to initialize video converter');
      }
    }
  };

  // Download video from URL
  const downloadVideo = async () => {
    try {
      setStatus('downloading');
      setError('');
      
      const downloadResponse = await fetch('http://localhost:5000/api/download-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video_url: videoUrl }),
      });

      if (!downloadResponse.ok) {
        throw new Error(`Download failed: ${downloadResponse.status}`);
      }

      const result = await downloadResponse.json();
      
      if (result.success && result.filename) {
        const serveUrl = `http://localhost:5000/api/serve-video/${result.filename}`;
        setLocalVideoUrl(serveUrl);
        return serveUrl;
      } else {
        throw new Error(result.error || 'Download failed');
      }
    } catch (err) {
      console.error('Video download error:', err);
      throw err;
    }
  };

  // Convert MP4 to GIF using FFmpeg
  const convertToGif = async (videoUrl: string) => {
    try {
      setStatus('converting');
      setConversionProgress(0);
      
      await initFFmpeg();
      
      const ffmpeg = ffmpegRef.current;
      
      // Fetch the video file
      const videoData = await fetchFile(videoUrl);
      await ffmpeg.writeFile('input.mp4', videoData);
      
      // Convert to GIF with optimized settings
      await ffmpeg.exec([
        '-i', 'input.mp4',
        '-vf', 'fps=10,scale=320:-1:flags=lanczos,palettegen',
        'palette.png'
      ]);
      
      await ffmpeg.exec([
        '-i', 'input.mp4',
        '-i', 'palette.png',
        '-vf', 'fps=10,scale=320:-1:flags=lanczos',
        '-lavfi', 'paletteuse',
        '-loop', '0',
        'output.gif'
      ]);
      
      // Read the output GIF
      const gifData = await ffmpeg.readFile('output.gif');
      const gifBlob = new Blob([gifData], { type: 'image/gif' });
      const gifObjectUrl = URL.createObjectURL(gifBlob);
      
      setGifUrl(gifObjectUrl);
      setStatus('ready');
      
      // Clean up FFmpeg files
      await ffmpeg.deleteFile('input.mp4');
      await ffmpeg.deleteFile('palette.png');
      await ffmpeg.deleteFile('output.gif');
      
      return gifObjectUrl;
    } catch (err) {
      console.error('GIF conversion error:', err);
      throw new Error('Failed to convert video to GIF');
    }
  };

  // Process video: download and convert to GIF
  const processVideo = async () => {
    try {
      setError('');
      const downloadedVideoUrl = await downloadVideo();
      await convertToGif(downloadedVideoUrl);
    } catch (err) {
      console.error('Video processing error:', err);
      setError(err instanceof Error ? err.message : 'Processing failed');
      setStatus('error');
      if (onError) {
        onError(err instanceof Error ? err.message : 'Processing failed');
      }
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    processVideo();
  };

  const togglePlayback = () => {
    if (gifRef.current) {
      // For GIFs, we can't actually pause/play, but we can simulate it
      // by toggling a CSS class that pauses animation
      setIsPlaying(prev => {
        const newState = !prev;
        if (gifRef.current) {
          gifRef.current.style.animationPlayState = newState ? 'running' : 'paused';
        }
        return newState;
      });
    }
  };

  const downloadGif = () => {
    if (gifUrl) {
      const link = document.createElement('a');
      link.href = gifUrl;
      link.download = `asl-${phrase || 'animation'}-${Date.now()}.gif`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Auto-process on mount
  useEffect(() => {
    if (videoUrl) {
      processVideo();
    }
  }, [videoUrl]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (gifUrl) {
        URL.revokeObjectURL(gifUrl);
      }
    };
  }, [gifUrl]);

  if (status === 'loading' || status === 'downloading') {
    return (
      <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600">
          {status === 'loading' ? 'Initializing...' : 'Downloading video...'}
        </p>
      </div>
    );
  }

  if (status === 'converting') {
    return (
      <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
        <div className="relative w-16 h-16 mb-4">
          <div className="absolute inset-0 rounded-full border-4 border-gray-200"></div>
          <div 
            className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"
            style={{ 
              background: `conic-gradient(from 0deg, transparent, transparent ${conversionProgress * 3.6}deg, #3b82f6 ${conversionProgress * 3.6}deg)`,
              borderImage: `conic-gradient(from 0deg, #3b82f6 ${conversionProgress * 3.6}deg, transparent ${conversionProgress * 3.6}deg) 1`
            }}
          ></div>
        </div>
        <p className="text-gray-600 mb-2">Converting to GIF...</p>
        <p className="text-sm text-gray-500">{conversionProgress}% complete</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
        <div className="text-red-500 mb-4">
          <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-red-600 mb-4 text-center">{error}</p>
        <div className="space-x-2">
          <Button
            onClick={handleRetry}
            disabled={retryCount >= 3}
            variant="outline"
            size="sm"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Retry ({retryCount}/3)
          </Button>
          <Button
            onClick={() => window.open(videoUrl, '_blank')}
            variant="outline"
            size="sm"
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Open Original
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      <div className="relative group">
        <img
          ref={gifRef}
          src={gifUrl}
          alt={`ASL sign for ${phrase || 'unknown'}`}
          className="w-full max-w-lg mx-auto rounded-lg shadow-lg"
          style={{ 
            maxHeight: '400px',
            objectFit: 'contain',
            animationPlayState: isPlaying ? 'running' : 'paused'
          }}
          onLoad={() => console.log('GIF loaded successfully')}
          onError={() => {
            setError('GIF failed to load');
            setStatus('error');
          }}
        />
        
        {controls && (
          <div className="absolute bottom-2 left-2 right-2 bg-black bg-opacity-50 rounded p-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex justify-between items-center">
              <div className="flex space-x-2">
                <Button
                  onClick={togglePlayback}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white hover:bg-opacity-20"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                <Button
                  onClick={() => window.location.reload()}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white hover:bg-opacity-20"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
              <Button
                onClick={downloadGif}
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
      
      {status === 'ready' && (
        <div className="mt-2 text-sm text-gray-500 text-center">
          ✅ GIF ready • {phrase && `Sign: ${phrase}`} 
          {similarity && ` • ${(similarity * 100).toFixed(1)}% match`}
        </div>
      )}
    </div>
  );
};

export default GifPlayer; 