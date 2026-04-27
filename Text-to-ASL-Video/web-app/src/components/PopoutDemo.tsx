import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Video, Settings, BarChart3 } from "lucide-react";
import PopoutCard from "./PopoutCard";

const PopoutDemo = () => {
  const [selectedSentence, setSelectedSentence] = useState<string | null>(null);

  const sampleSentences = [
    "Hello, how are you today?",
    "The weather is beautiful outside.",
    "I love learning American Sign Language.",
    "This is a sample document for testing.",
    "The quick brown fox jumps over the lazy dog.",
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
      {/* Document Viewer Demo */}
      <PopoutCard title="Sample Document">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Sample Document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-64 overflow-y-auto space-y-2 pr-2">
              {sampleSentences.map((sentence, index) => (
                <p
                  key={index}
                  className={`
                    cursor-pointer p-3 rounded-lg transition-all duration-200 text-sm leading-relaxed
                    ${
                      selectedSentence === sentence
                        ? "bg-blue-100 border-l-4 border-blue-500 shadow-sm"
                        : "hover:bg-slate-50 hover:shadow-sm"
                    }
                  `}
                  onClick={() => setSelectedSentence(sentence)}
                >
                  {sentence}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      </PopoutCard>

      {/* ASL Video Player Demo */}
      <PopoutCard title="ASL Video Player">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="w-5 h-5" />
              ASL Video Player
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="aspect-video bg-slate-100 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <Video className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                <p className="text-slate-600">ASL video will appear here</p>
                {selectedSentence && (
                  <p className="text-slate-500 text-xs mt-2">
                    Selected: "{selectedSentence}"
                  </p>
                )}
              </div>
            </div>
            <Button
              className="w-full glass-button"
              disabled={!selectedSentence}
            >
              Translate to ASL
            </Button>
          </CardContent>
        </Card>
      </PopoutCard>

      {/* Settings Demo */}
      <PopoutCard title="Settings Panel">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Video Quality</span>
                <select className="glass-card border-white/30 rounded px-2 py-1 text-sm">
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Auto-play</span>
                <input type="checkbox" className="rounded" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Show Subtitles</span>
                <input type="checkbox" className="rounded" defaultChecked />
              </div>
            </div>
            <Button className="w-full glass-button">Save Settings</Button>
          </CardContent>
        </Card>
      </PopoutCard>

      {/* Analytics Demo */}
      <PopoutCard title="Analytics Dashboard">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">1,234</div>
                  <div className="text-xs text-gray-600">Videos Generated</div>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">567</div>
                  <div className="text-xs text-gray-600">
                    Documents Processed
                  </div>
                </div>
              </div>
              <div className="h-32 bg-slate-100 rounded-lg flex items-center justify-center">
                <p className="text-slate-500 text-sm">Chart would go here</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </PopoutCard>
    </div>
  );
};

export default PopoutDemo;
