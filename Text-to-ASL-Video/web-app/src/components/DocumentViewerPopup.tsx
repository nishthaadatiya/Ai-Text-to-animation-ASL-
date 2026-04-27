import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, X } from "lucide-react";

interface Document {
  id: string;
  filename: string;
  content: string;
  created_at: string;
}

interface DocumentViewerPopupProps {
  document: Document | null;
  isOpen: boolean;
  onClose: () => void;
}

const DocumentViewerPopup = ({
  document,
  isOpen,
  onClose,
}: DocumentViewerPopupProps) => {
  if (!document) return null;

  const sentences = document.content
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-white border border-gray-200 max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="text-gray-900 flex items-center gap-2">
            <FileText className="w-5 h-5" />
            {document.filename}
          </DialogTitle>
        </DialogHeader>

        <div className="max-h-96 overflow-y-auto space-y-2 p-4">
          {sentences.map((sentence, index) => (
            <p
              key={index}
              className="p-2 rounded hover:bg-slate-50 cursor-pointer transition-colors"
            >
              {sentence}.
            </p>
          ))}
        </div>

        <div className="flex justify-end p-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DocumentViewerPopup;
