import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Video, AlertCircle, Loader2 } from "lucide-react";
import PopoutCard from "./PopoutCard";
import JavaScriptGifPlayer from "./JavaScriptGifPlayer";

interface VideoData {
  phrase: string;
  query: string;
  video_url: string | null;
  similarity?: number;
  matching_word?: string;
  error?: string;
}

interface ASLVideoPlayerProps {
  selectedSentence: string | null;
  isTranslating: boolean;
}

const ASLVideoPlayer = ({
  selectedSentence,
  isTranslating,
}: ASLVideoPlayerProps) => {
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [translationData, setTranslationData] = useState<{
    gloss: string;
    videos: VideoData[];
    original_text: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset video index when translation data changes
  useEffect(() => {
    setCurrentVideoIndex(0);
  }, [translationData]);

  const handleTranslate = async () => {
    if (!selectedSentence) return;
    
    setIsLoading(true);
    setError(null);
    setTranslationData(null);
    
    try {
      const response = await fetch('/api/text-to-asl-complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: selectedSentence }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setTranslationData(data);
      } else {
        setError(data.error || 'Translation failed');
      }
    } catch (err) {
      console.error('Translation error:', err);
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const currentVideo = translationData?.videos[currentVideoIndex];
  const availableVideos = translationData?.videos.filter(v => v.video_url) || [];

  return (
    <PopoutCard title="ASL Video Player">
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="w-5 h-5" />
            ASL Video Player
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Video Display Area */}
          <div className="aspect-video bg-slate-100 rounded-lg flex items-center justify-center relative overflow-hidden">
            {isLoading ? (
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-2" />
                <p className="text-slate-600">Generating ASL video...</p>
              </div>
            ) : error ? (
              <div className="text-center p-4">
                <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-2" />
                <p className="text-red-600 text-sm mb-2">Error</p>
                <p className="text-slate-500 text-xs">{error}</p>
              </div>
            ) : currentVideo?.video_url ? (
              <JavaScriptGifPlayer
                videoUrl={currentVideo.video_url}
                phrase={currentVideo.phrase}
                similarity={currentVideo.similarity}
                className="w-full h-full"
                controls={true}
              />
            ) : translationData ? (
              <div className="text-center p-4">
                <Video className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                <p className="text-slate-600 text-sm mb-2">
                  No videos available for this phrase
                </p>
                <p className="text-slate-500 text-xs">
                  Gloss: "{translationData.gloss}"
                </p>
                {translationData.videos.length > 0 && (
                  <div className="mt-4 text-left">
                    <p className="text-slate-600 text-sm font-medium mb-2">Available phrases:</p>
                    <div className="space-y-1">
                      {translationData.videos.map((video, index) => (
                        <div key={index} className="text-xs text-slate-500 flex justify-between">
                          <span>{video.phrase}</span>
                          <span className={video.video_url ? "text-green-600" : "text-red-500"}>
                            {video.video_url ? "✓ Available" : "✗ No video"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : selectedSentence ? (
              <div className="text-center p-4">
                <Video className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                <p className="text-slate-600 text-sm">
                  Click "Translate to ASL" to generate video
                </p>
                <p className="text-slate-500 text-xs mt-2">
                  Selected: "{selectedSentence}"
                </p>
              </div>
            ) : (
              <div className="text-center">
                <Video className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                <p className="text-slate-600">
                  Select a sentence to generate ASL video
                </p>
              </div>
            )}
          </div>

          {/* Video Info */}
          {currentVideo && (
            <div className="bg-slate-50 rounded-lg p-3 text-sm">
              <p className="font-medium text-slate-700">
                Sign: {currentVideo.phrase}
              </p>
              {currentVideo.matching_word && (
                <p className="text-slate-500">
                  Matched: {currentVideo.matching_word}
                </p>
              )}
              {currentVideo.similarity && (
                <p className="text-slate-500">
                  Similarity: {(currentVideo.similarity * 100).toFixed(1)}%
                </p>
              )}
              <p className="text-blue-600 text-xs mt-1">
                <a 
                  href={currentVideo.video_url || ''} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Open video in new tab →
                </a>
              </p>
            </div>
          )}

          {/* Video Navigation */}
          {availableVideos.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600">Video:</span>
              <div className="flex gap-1 flex-1">
                {availableVideos.map((video, index) => (
                  <Button
                    key={index}
                    variant={index === currentVideoIndex ? "default" : "outline"}
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => setCurrentVideoIndex(index)}
                  >
                    {video.phrase}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Translate Button */}
          <Button
            onClick={handleTranslate}
            disabled={!selectedSentence || isLoading}
            className="w-full glass-button"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Translating...
              </>
            ) : (
              "Translate to ASL"
            )}
          </Button>

          {/* Translation Results */}
          {translationData && (
            <div className="bg-blue-50 rounded-lg p-3 text-sm">
              <p className="font-medium text-blue-700 mb-1">ASL Gloss:</p>
              <p className="text-blue-800">{translationData.gloss}</p>
              {translationData.videos.length > 0 && (
                <p className="text-blue-600 text-xs mt-2">
                  {availableVideos.length} of {translationData.videos.length} videos available
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </PopoutCard>
  );
};

export default ASLVideoPlayer;
