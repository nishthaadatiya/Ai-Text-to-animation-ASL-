import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";
import PopoutCard from "./PopoutCard";

interface Document {
  id: string;
  filename: string;
  content: string;
  created_at: string;
}

interface ChatDocumentViewerProps {
  document: Document;
  onSentenceSelect?: (sentence: string) => void;
}

const ChatDocumentViewer = ({
  document,
  onSentenceSelect,
}: ChatDocumentViewerProps) => {
  const [selectedSentence, setSelectedSentence] = useState<string | null>(null);

  const sentences = document.content
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const handleSentenceClick = (sentence: string) => {
    setSelectedSentence(sentence);
    if (onSentenceSelect) {
      onSentenceSelect(sentence);
    }
  };

  return (
    <div className="w-full max-w-4xl space-y-4">
      <PopoutCard title={`Document: ${document.filename}`}>
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="w-5 h-5" />
              {document.filename}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-64 md:max-h-96 overflow-y-auto space-y-2 pr-2">
              {sentences.map((sentence, index) => (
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
                  onClick={() => handleSentenceClick(sentence)}
                >
                  {sentence}.
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      </PopoutCard>
    </div>
  );
};

export default ChatDocumentViewer;
