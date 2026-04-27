import { useState } from "react";
import Header from "@/components/Header";
import DocumentSidebar from "@/components/DocumentSidebar";
import DocumentViewer from "@/components/DocumentViewer";
import ASLVideoPlayer from "@/components/ASLVideoPlayer";
import ChatInterface from "@/components/ChatInterface";
import { useAuth } from "@/contexts/AuthContext";

interface Document {
  id: string;
  filename: string;
  content: string;
  created_at: string;
}

const Upload = () => {
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(
    null
  );
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [selectedSentence, setSelectedSentence] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const { user } = useAuth();

  const handleDocumentSelect = (document: Document) => {
    setSelectedDocument(document);
    setShowChat(false);
    setSelectedSentence(null);
  };

  const handleChatSelect = (chatId: string) => {
    setSelectedChatId(chatId);
    setShowChat(true);
    setSelectedDocument(null);
  };

  const handleNewChat = () => {
    setSelectedChatId(null);
    setShowChat(true);
    setSelectedDocument(null);
  };

  const handleSentenceSelect = (sentence: string) => {
    setSelectedSentence(sentence);
    setIsTranslating(true);

    // Simulate translation process
    setTimeout(() => {
      setIsTranslating(false);
    }, 2000);
  };

  const handleDocumentDrop = (document: Document) => {
    setShowChat(true);
    setSelectedDocument(null);
    // The ChatInterface will handle the document content
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      <Header />
      <div className="pt-20 h-screen flex flex-col">
        <div className="flex-1 p-6 grid grid-cols-12 gap-6 min-h-0">
          {/* Left Sidebar - Fixed */}
          <div className="col-span-3 flex flex-col min-h-0">
            <DocumentSidebar
              onDocumentSelect={handleDocumentSelect}
              onChatSelect={handleChatSelect}
              onNewChat={handleNewChat}
              selectedDocumentId={selectedDocument?.id || null}
              selectedChatId={selectedChatId}
              onDocumentDrop={handleDocumentDrop}
            />
          </div>

          {/* Main Content Area - Scrollable */}
          <div className="col-span-9 flex flex-col min-h-0">
            {showChat ? (
              <ChatInterface
                chatId={selectedChatId}
                isSidebarOpen={true}
                droppedDocument={selectedDocument}
              />
            ) : (
              <div className="grid grid-cols-2 gap-6 h-full min-h-0">
                {/* Left Panel - Document Viewer */}
                <div className="col-span-1 min-h-0">
                  <DocumentViewer
                    document={selectedDocument}
                    onSentenceSelect={handleSentenceSelect}
                  />
                </div>

                {/* Right Panel - ASL Video Player */}
                <div className="col-span-1 min-h-0">
                  <ASLVideoPlayer
                    selectedSentence={selectedSentence}
                    isTranslating={isTranslating}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {!user && (
          <div className="fixed bottom-4 right-4">
            <div className="glass-card p-4 max-w-sm">
              <p className="text-sm text-gray-600 mb-2">
                Sign in to save your documents and chats!
              </p>
              <a
                href="/auth"
                className="text-blue-600 hover:underline text-sm font-medium"
              >
                Sign In →
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Upload;
