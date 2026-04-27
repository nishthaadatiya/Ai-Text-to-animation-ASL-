import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Download, RotateCcw, ExternalLink, RefreshCw } from 'lucide-react';

interface ServerGifPlayerProps {
  videoUrl: string;
  className?: string;
  title?: string;
  onError?: (error: string) => void;
  phrase?: string;
  similarity?: number;
  controls?: boolean;
}

const ServerGifPlayer: React.FC<ServerGifPlayerProps> = ({ 
  videoUrl, 
  className = '', 
  title, 
  onError, 
  phrase,
  similarity,
  controls = true 
}) => {
  const [status, setStatus] = useState<'loading' | 'converting' | 'ready' | 'error'>('loading');
  const [gifUrl, setGifUrl] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const [gifSize, setGifSize] = useState<number>(0);

  // Convert video to GIF using backend endpoint
  const convertToGif = async () => {
    try {
      setStatus('converting');
      setError('');
      
      const response = await fetch('http://localhost:5001/api/convert-to-gif', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video_url: videoUrl }),
      });

      if (!response.ok) {
        throw new Error(`Conversion failed: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        const fullGifUrl = `http://localhost:5001${result.gif_url}`;
        setGifUrl(fullGifUrl);
        setGifSize(result.gif_size || 0);
        setStatus('ready');
      } else {
        throw new Error(result.error || 'Conversion failed');
      }
    } catch (err) {
      console.error('GIF conversion error:', err);
      setError(err instanceof Error ? err.message : 'Conversion failed');
      setStatus('error');
      if (onError) {
        onError(err instanceof Error ? err.message : 'Conversion failed');
      }
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    convertToGif();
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

  const openOriginal = () => {
    window.open(videoUrl, '_blank');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Auto-convert on mount
  useEffect(() => {
    if (videoUrl) {
      convertToGif();
    }
  }, [videoUrl]);

  if (status === 'loading' || status === 'converting') {
    return (
      <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600 text-center">
          {status === 'loading' ? 'Initializing...' : 'Converting to GIF with MoviePy...'}
        </p>
        <p className="text-sm text-gray-500 mt-2">
          This is much faster than browser conversion!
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
            onClick={openOriginal}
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
          src={gifUrl}
          alt={`ASL sign for ${phrase || 'unknown'}`}
          className="w-full max-w-lg mx-auto rounded-lg shadow-lg"
          style={{ 
            maxHeight: '400px',
            objectFit: 'contain'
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
                  onClick={() => window.location.reload()}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white hover:bg-opacity-20"
                  title="Refresh page"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
                <Button
                  onClick={openOriginal}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white hover:bg-opacity-20"
                  title="Open original video"
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
              <Button
                onClick={downloadGif}
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20"
                title="Download GIF"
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
          {gifSize > 0 && ` • ${formatFileSize(gifSize)}`}
        </div>
      )}
    </div>
  );
};

export default ServerGifPlayer; 