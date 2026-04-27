import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { ApiService } from "@/services/api";

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDocumentUploaded?: (document: any) => void;
}

const DocumentUploadModal = ({
  isOpen,
  onClose,
  onDocumentUploaded,
}: DocumentUploadModalProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState<string>("");
  const { user } = useAuth();
  const { toast } = useToast();

  const handleFileUpload = async (file: File) => {
    if (!user) return;

    setIsUploading(true);
    setUploadedFile(file);
    setExtractionStatus("");

    try {
      let content = "";

      // Check if file type is supported by our API
      if (ApiService.isFileTypeSupported(file.name)) {
        setExtractionStatus("Extracting text from document...");

        // Use Flask API to extract text
        const extractionResult = await ApiService.extractTextFromFile(file);

        if (extractionResult.success && extractionResult.text) {
          content = extractionResult.text;
          setExtractionStatus("Text extracted successfully!");
        } else {
          // Fallback for unsupported files or extraction failures
          if (file.type === "application/pdf") {
            content = `[PDF Document: ${file.name}]\n\nThis is a PDF document. Text extraction failed or is not supported for this file.`;
            setExtractionStatus("PDF detected but text extraction failed");
          } else if (file.type === "text/plain") {
            content = await file.text();
            setExtractionStatus("Text file processed");
          } else {
            content = `[Document: ${file.name}]\n\nThis document type is not supported for text extraction.`;
            setExtractionStatus("Unsupported file type");
          }
        }
      } else {
        // Handle unsupported file types
        if (file.type === "text/plain") {
          content = await file.text();
          setExtractionStatus("Text file processed");
        } else {
          content = `[Document: ${file.name}]\n\nThis document type is not supported for text extraction.`;
          setExtractionStatus("Unsupported file type");
        }
      }

      setExtractionStatus("Saving to database...");

      // Save to Supabase
      const { data, error } = await supabase
        .from("documents")
        .insert({
          filename: file.name,
          content: content,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setExtractionStatus("Document saved successfully!");

      toast({
        title: "Success",
        description: `Document "${file.name}" uploaded and processed successfully!`,
      });

      if (onDocumentUploaded) {
        onDocumentUploaded({
          ...data,
          file: file,
        });
      }

      // Close modal after a short delay
      setTimeout(() => {
        onClose();
        setUploadedFile(null);
        setExtractionStatus("");
      }, 2000);
    } catch (error) {
      console.error("Error uploading document:", error);
      setExtractionStatus("Error occurred during processing");
      toast({
        title: "Error",
        description: "Failed to upload document.",
        variant: "destructive",
      });
      setUploadedFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const file = files[0];
      handleFileUpload(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  };

  const triggerFileInput = () => {
    const fileInput = document.getElementById("file-input") as HTMLInputElement;
    fileInput?.click();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card bg-white border border-white/30 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-gray-900 flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Upload Document
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!isUploading && !uploadedFile && (
            <div
              className={`
                border-2 border-dashed rounded-lg p-8 text-center transition-colors
                ${
                  dragActive
                    ? "border-blue-400 bg-blue-50/30"
                    : "border-gray-300 hover:border-gray-400"
                }
              `}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Upload your document
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Drag and drop a file here, or click to select
              </p>

              <input
                id="file-input"
                type="file"
                accept=".txt,.pdf,.docx,.doc,.epub"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button
                onClick={triggerFileInput}
                className="glass-button text-gray-900"
              >
                Choose File
              </Button>

              <p className="text-xs text-gray-500 mt-2">
                Supports .txt, .pdf, .docx, .doc, and .epub files
              </p>
            </div>
          )}

          {isUploading && (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Processing Document...
              </h3>
              <p className="text-sm text-gray-600 mb-2">{uploadedFile?.name}</p>
              {extractionStatus && (
                <p className="text-xs text-blue-600">{extractionStatus}</p>
              )}
            </div>
          )}

          {uploadedFile && !isUploading && (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Upload Complete!
              </h3>
              <p className="text-sm text-gray-600">
                {uploadedFile.name} has been uploaded and processed
                successfully.
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isUploading}
              className="glass-button"
            >
              {isUploading ? "Processing..." : "Close"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DocumentUploadModal;
