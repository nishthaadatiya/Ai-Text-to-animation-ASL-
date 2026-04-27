import React, { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Upload, Video, Image } from 'lucide-react';
import JavaScriptGifPlayer from './JavaScriptGifPlayer';

const VideoToGifDemo: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('video/')) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setVideoUrl(url);
    } else {
      alert('Please select a valid video file.');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    try {
      // Simulate upload delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      // In a real implementation, you would upload to your server here
      console.log('File uploaded:', selectedFile.name);
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="w-6 h-6 text-blue-500" />
            Video to GIF Converter Demo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* File Upload Section */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <input
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="hidden"
              id="video-upload"
            />
            <label
              htmlFor="video-upload"
              className="cursor-pointer flex flex-col items-center gap-3"
            >
              <Upload className="w-12 h-12 text-gray-400" />
              <div>
                <p className="text-lg font-medium text-gray-700">
                  Click to upload a video file
                </p>
                <p className="text-sm text-gray-500">
                  Supports MP4, WebM, AVI, and other video formats
                </p>
              </div>
            </label>
          </div>

          {/* Selected File Info */}
          {selectedFile && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Video className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="font-medium text-blue-900">{selectedFile.name}</p>
                    <p className="text-sm text-blue-700">
                      Size: {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleUpload}
                    disabled={isUploading}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {isUploading ? 'Uploading...' : 'Process'}
                  </Button>
                  <Button
                    onClick={clearSelection}
                    variant="outline"
                    size="sm"
                  >
                    Clear
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* GIF Conversion Section */}
          {videoUrl && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Original Video */}
              <div className="space-y-3">
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <Video className="w-5 h-5 text-gray-600" />
                  Original Video
                </h3>
                <video
                  controls
                  className="w-full rounded-lg border border-gray-300"
                  style={{ maxHeight: '300px' }}
                >
                  <source src={videoUrl} type={selectedFile?.type || 'video/mp4'} />
                  Your browser does not support the video tag.
                </video>
              </div>

              {/* Converted GIF */}
              <div className="space-y-3">
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <Image className="w-5 h-5 text-green-600" />
                  Converted GIF
                </h3>
                <JavaScriptGifPlayer
                  videoUrl={videoUrl}
                  className="w-full"
                  phrase={selectedFile?.name || 'Demo Video'}
                  controls={true}
                  onError={(error) => {
                    console.error('GIF conversion failed:', error);
                  }}
                />
              </div>
            </div>
          )}

          {/* Demo Instructions */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-2">How it works:</h4>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• Upload any video file using the upload area above</li>
              <li>• The original video will be displayed on the left</li>
              <li>• Our system automatically converts the video to an optimized GIF</li>
              <li>• The converted GIF appears on the right with download controls</li>
              <li>• GIFs are optimized for web display with reduced file size</li>
            </ul>
          </div>

          {/* Sample Video URLs for Testing */}
          <div className="bg-yellow-50 rounded-lg p-4">
            <h4 className="font-medium text-yellow-900 mb-2">Test with Sample URLs:</h4>
            <div className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const sampleUrl = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
                  setVideoUrl(sampleUrl);
                  setSelectedFile(null);
                }}
                className="mr-2"
              >
                Test with Big Buck Bunny
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const sampleUrl = 'https://www.learningcontainer.com/wp-content/uploads/2020/05/sample-mp4-file.mp4';
                  setVideoUrl(sampleUrl);
                  setSelectedFile(null);
                }}
              >
                Test with Sample MP4
              </Button>
            </div>
            <p className="text-xs text-yellow-700 mt-2">
              Note: External URLs may not work due to CORS restrictions. Upload local files for best results.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default VideoToGifDemo; 