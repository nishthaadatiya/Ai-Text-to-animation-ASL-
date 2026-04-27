import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Download, RotateCcw, ExternalLink } from 'lucide-react';

interface VideoPlayerProps {
  videoUrl: string;
  className?: string;
  title?: string;
  onError?: (error: string) => void;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ videoUrl, className = '', title, onError }) => {
  const [status, setStatus] = useState<'loading' | 'downloading' | 'ready' | 'error'>('loading');
  const [localVideoUrl, setLocalVideoUrl] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const downloadVideo = async (retryAttempt = 0) => {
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
        setStatus('ready');
        return true;
      } else {
        throw new Error(result.error || 'Download failed');
      }
    } catch (err) {
      console.error('Video download error:', err);
      setError(err instanceof Error ? err.message : 'Download failed');
      setStatus('error');
      return false;
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    downloadVideo(retryCount + 1);
  };

  const handleVideoError = () => {
    console.error('Video playback error');
    setError('Video playback failed');
    setStatus('error');
  };

  const handleVideoLoad = () => {
    console.log('Video loaded successfully');
    setStatus('ready');
  };

  // Auto-download on mount
  useEffect(() => {
    if (videoUrl) {
      downloadVideo();
    }
  }, [videoUrl]);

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
          <button
            onClick={handleRetry}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
          >
            Retry ({retryCount}/3)
          </button>
          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded inline-block"
          >
            Direct Link
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      <video
        ref={videoRef}
        controls
        preload="metadata"
        onError={handleVideoError}
        onLoadedData={handleVideoLoad}
        className="w-full max-w-lg mx-auto rounded-lg shadow-lg"
        style={{ maxHeight: '400px' }}
      >
        <source src={localVideoUrl} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      
      {status === 'ready' && (
        <div className="mt-2 text-sm text-gray-500 text-center">
          ✅ Video ready to play
        </div>
      )}
    </div>
  );
};

export default VideoPlayer; 