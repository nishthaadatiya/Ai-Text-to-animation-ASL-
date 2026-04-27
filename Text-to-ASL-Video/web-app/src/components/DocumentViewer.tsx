import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, RotateCcw } from "lucide-react";

interface DocumentViewerProps {
  document: {
    id: string;
    filename: string;
    content: string;
  } | null;
  onSentenceSelect: (sentence: string) => void;
}

const DocumentViewer = ({
  document,
  onSentenceSelect,
}: DocumentViewerProps) => {
  const [highlightedSentences, setHighlightedSentences] = useState<Set<number>>(
    new Set()
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState([1]);

  if (!document) {
    return (
      <Card className="bg-white h-full">
        <CardHeader>
          <CardTitle>No Document Selected</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-600">
            Upload a document to view its content here.
          </p>
        </CardContent>
      </Card>
    );
  }

  const sentences = document.content
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const handleSentenceClick = (sentence: string, index: number) => {
    const newHighlighted = new Set(highlightedSentences);
    if (newHighlighted.has(index)) {
      newHighlighted.delete(index);
    } else {
      newHighlighted.add(index);
    }
    setHighlightedSentences(newHighlighted);
    onSentenceSelect(sentence);
  };

  const clearHighlights = () => {
    setHighlightedSentences(new Set());
  };

  return (
    <div className="h-full flex flex-col">
      {/* Document Title and Controls */}
      <Card className="bg-white mb-4">
        <CardHeader>
          <CardTitle className="text-lg">{document.filename}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsPlaying(!isPlaying)}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={clearHighlights}>
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2 min-w-32">
              <span className="text-sm text-slate-600">Speed:</span>
              <Slider
                value={playbackSpeed}
                onValueChange={setPlaybackSpeed}
                max={2}
                min={0.5}
                step={0.1}
                className="flex-1"
              />
              <span className="text-sm text-slate-600 min-w-8">
                {playbackSpeed[0]}x
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Document Content */}
      <Card className="bg-white flex-1">
        <CardHeader>
          <CardTitle className="text-lg">Document Content</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {sentences.map((sentence, index) => (
              <p
                key={index}
                className={`
                  cursor-pointer p-2 rounded transition-all duration-200
                  ${
                    highlightedSentences.has(index)
                      ? "bg-blue-100 border-l-4 border-blue-500"
                      : "hover:bg-slate-50"
                  }
                `}
                onClick={() => handleSentenceClick(sentence, index)}
              >
                {sentence}.
              </p>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DocumentViewer;
