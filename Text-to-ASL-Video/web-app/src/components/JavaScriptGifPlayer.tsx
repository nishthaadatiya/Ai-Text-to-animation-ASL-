import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Download, RotateCcw, ExternalLink, RefreshCw } from 'lucide-react';

interface JavaScriptGifPlayerProps {
  videoUrl: string;
  className?: string;
  title?: string;
  onError?: (error: string) => void;
  phrase?: string;
  similarity?: number;
  controls?: boolean;
}

class VideoToGifConverter {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public video: HTMLVideoElement;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d')!;
    this.video = document.createElement('video');
    this.video.crossOrigin = 'anonymous';
    this.video.muted = true;
  }

  async convertVideoToGif(videoUrl: string, options: any = {}) {
    const {
      width = 320,
      height = 240,
      fps = 10,
      duration = null,
      quality = 10,
      startTime = 0
    } = options;

    try {
      const videoBlob = await this.downloadVideo(videoUrl);
      const videoObjectUrl = URL.createObjectURL(videoBlob);
      
      await this.loadVideo(videoObjectUrl);
      
      this.canvas.width = width;
      this.canvas.height = height;
      
      const frames = await this.extractFrames(fps, duration, startTime);
      const gifBlob = await this.framesToGif(frames, fps, quality);
      
      URL.revokeObjectURL(videoObjectUrl);
      
      return gifBlob;
      
    } catch (error) {
      console.error('Error converting video to GIF:', error);
      throw error;
    }
  }

  async downloadVideo(url: string): Promise<Blob> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download video: ${response.statusText}`);
    }
    return await response.blob();
  }

  loadVideo(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.video.onloadedmetadata = () => resolve();
      this.video.onerror = () => reject(new Error('Failed to load video'));
      this.video.src = src;
    });
  }

  async extractFrames(fps: number, duration: number | null, startTime: number): Promise<ImageData[]> {
    const frames: ImageData[] = [];
    const interval = 1 / fps;
    const videoDuration = duration || this.video.duration;
    const endTime = Math.min(startTime + videoDuration, this.video.duration);
    
    for (let time = startTime; time < endTime; time += interval) {
      const frameData = await this.captureFrame(time);
      frames.push(frameData);
    }
    
    return frames;
  }

  captureFrame(time: number): Promise<ImageData> {
    return new Promise((resolve) => {
      this.video.currentTime = time;
      this.video.onseeked = () => {
        this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        resolve(imageData);
      };
    });
  }

  async framesToGif(frames: ImageData[], fps: number, quality: number): Promise<Blob> {
    // Use gif.js if available, otherwise fallback to simplified approach
    if (typeof (window as any).GIF !== 'undefined') {
      return this.createGifWithLibrary(frames, fps, quality);
    } else {
      return this.createSimpleGif(frames, fps, quality);
    }
  }

  createSimpleGif(frames: ImageData[], fps: number, quality: number): Promise<Blob> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      canvas.width = this.canvas.width;
      canvas.height = this.canvas.height;

      let frameIndex = 0;
      const animateFrames = () => {
        if (frameIndex < frames.length) {
          ctx.putImageData(frames[frameIndex], 0, 0);
          frameIndex++;
          setTimeout(animateFrames, 1000 / fps);
        } else {
          canvas.toBlob((blob) => {
            resolve(blob!);
          }, 'image/png', quality / 30);
        }
      };
      
      animateFrames();
    });
  }

  async createGifWithLibrary(frames: ImageData[], fps: number, quality: number): Promise<Blob> {
    const GIF = (window as any).GIF;
    
    return new Promise((resolve, reject) => {
      const gif = new GIF({
        workers: 2,
        quality: quality,
        width: this.canvas.width,
        height: this.canvas.height
      });

      frames.forEach((frame) => {
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d')!;
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;
        tempCtx.putImageData(frame, 0, 0);
        
        gif.addFrame(tempCanvas, { delay: 1000 / fps });
      });

      gif.on('finished', (blob: Blob) => resolve(blob));
      gif.on('error', reject);
      gif.render();
    });
  }

  blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  }
}

const JavaScriptGifPlayer: React.FC<JavaScriptGifPlayerProps> = ({ 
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
  const [progress, setProgress] = useState<number>(0);
  const converterRef = useRef<VideoToGifConverter | null>(null);

  // Load gif.js library
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.min.js';
    script.onload = () => {
      console.log('gif.js library loaded');
    };
    document.head.appendChild(script);

    return () => {
      document.head.removeChild(script);
    };
  }, []);

  const convertToGif = async () => {
    try {
      setStatus('converting');
      setError('');
      setProgress(0);
      
      if (!converterRef.current) {
        converterRef.current = new VideoToGifConverter();
      }

      const converter = converterRef.current;
      
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const gifBlob = await converter.convertVideoToGif(videoUrl, {
        width: 320,
        height: 240,
        fps: 10,
        duration: 10, // Limit to 10 seconds
        quality: 15
      });

      clearInterval(progressInterval);
      setProgress(100);

      const base64Gif = await converter.blobToBase64(gifBlob);
      setGifUrl(base64Gif);
      setStatus('ready');
      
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

  // Auto-convert on mount
  useEffect(() => {
    if (videoUrl) {
      convertToGif();
    }
  }, [videoUrl]);

  if (status === 'loading' || status === 'converting') {
    return (
      <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
        <div className="relative w-16 h-16 mb-4">
          <div className="absolute inset-0 rounded-full border-4 border-gray-200"></div>
          <div 
            className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent"
            style={{ 
              transform: `rotate(${progress * 3.6}deg)`,
              transition: 'transform 0.2s'
            }}
          ></div>
        </div>
        <p className="text-gray-600 text-center">
          {status === 'loading' ? 'Initializing...' : 'Converting to GIF with Canvas API...'}
        </p>
        <p className="text-sm text-gray-500 mt-2">
          {status === 'converting' && `${progress}% complete`}
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Client-side conversion - no server needed!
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
          <br />
          <span className="text-xs text-green-600">
            ⚡ Client-side conversion complete
          </span>
        </div>
      )}
    </div>
  );
};

export default JavaScriptGifPlayer; 