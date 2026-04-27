import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, MessageSquare, Plus, Trash2 } from "lucide-react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import DocumentViewerPopup from "./DocumentViewerPopup";

interface Document {
  id: string;
  filename: string;
  content: string;
  created_at: string;
}

interface Chat {
  id: string;
  title: string;
  messages: any[];
  created_at: string;
}

interface DocumentSidebarProps {
  onDocumentSelect: (document: Document) => void;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
  selectedDocumentId: string | null;
  selectedChatId: string | null;
  onDocumentDrop?: (document: Document) => void;
}

const DocumentSidebar = ({
  onDocumentSelect,
  onChatSelect,
  onNewChat,
  selectedDocumentId,
  selectedChatId,
  onDocumentDrop,
}: DocumentSidebarProps) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [draggedDocument, setDraggedDocument] = useState<Document | null>(null);
  const [popupDocument, setPopupDocument] = useState<Document | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      loadDocuments();
      loadChats();

      // Set up real-time subscriptions for chats
      const chatChannel = supabase
        .channel("chat-changes")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "chats",
            filter: `user_id=eq.${user.id}`,
          },
          () => loadChats()
        )
        .subscribe();

      // Set up real-time subscriptions for documents
      const documentChannel = supabase
        .channel("document-changes")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "documents",
            filter: `user_id=eq.${user.id}`,
          },
          () => loadDocuments()
        )
        .subscribe();

      return () => {
        supabase.removeChannel(chatChannel);
        supabase.removeChannel(documentChannel);
      };
    }
  }, [user]);

  const loadDocuments = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading documents:", error);
      return;
    }

    setDocuments(data || []);
  };

  const loadChats = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("chats")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading chats:", error);
      return;
    }

    // Convert the data to proper Chat format with type safety
    const formattedChats = (data || []).map((chat) => ({
      id: chat.id,
      title: chat.title,
      messages: Array.isArray(chat.messages) ? chat.messages : [],
      created_at: chat.created_at,
    }));

    setChats(formattedChats);
  };

  const handleDocumentClick = (document: Document) => {
    setPopupDocument(document);
    setShowPopup(true);
  };

  const handleDocumentDragStart = (document: Document) => {
    setDraggedDocument(document);
  };

  const handleDocumentDragEnd = () => {
    setDraggedDocument(null);
  };

  const handleChatDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleChatDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedDocument && onDocumentDrop) {
      onDocumentDrop(draggedDocument);
      setDraggedDocument(null);
    }
  };

  const deleteDocument = async (documentId: string) => {
    if (!user) return;

    const { error } = await supabase
      .from("documents")
      .delete()
      .eq("id", documentId)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error deleting document:", error);
      toast({
        title: "Error",
        description: "Failed to delete document.",
        variant: "destructive",
      });
      return;
    }

    setDocuments((prev) => prev.filter((doc) => doc.id !== documentId));
    toast({
      title: "Success",
      description: "Document deleted successfully!",
    });
  };

  const deleteChat = async (chatId: string) => {
    if (!user) return;

    const { error } = await supabase
      .from("chats")
      .delete()
      .eq("id", chatId)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error deleting chat:", error);
      toast({
        title: "Error",
        description: "Failed to delete chat.",
        variant: "destructive",
      });
      return;
    }

    setChats((prev) => prev.filter((chat) => chat.id !== chatId));
    toast({
      title: "Success",
      description: "Chat deleted successfully!",
    });
  };

  if (!user) {
    return (
      <Card className="glass-card h-full border border-white/30">
        <CardHeader>
          <CardTitle className="text-gray-900">Documents & Chats</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 text-center">
            Please log in to save and access your documents and chats.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <PanelGroup direction="vertical" className="h-full flex flex-col min-h-0">
        <Panel defaultSize={50} minSize={20}>
          {/* Saved Chats Section */}
          <Card
            className="glass-card border-2 border-gray-300/50 bg-white/20 flex flex-col h-full"
            onDragOver={handleChatDragOver}
            onDrop={handleChatDrop}
          >
            <CardHeader className="pb-3 flex-shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Saved Chats
                </CardTitle>
                <Button
                  onClick={onNewChat}
                  size="sm"
                  className="glass-button text-gray-900 hover:scale-105 transition-transform"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  New
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 overflow-y-auto flex-grow">
              {chats.length > 0 ? (
                chats.map((chat) => (
                  <div
                    key={chat.id}
                    className={`
                      glass-card rounded-lg p-3 cursor-pointer transition-all duration-200 group border
                      ${
                        selectedChatId === chat.id
                          ? "bg-blue-100/50 border-blue-300/50 scale-105"
                          : "border-white/30 hover:bg-white/30 hover:scale-102"
                      }
                      ${
                        draggedDocument
                          ? "border-dashed border-blue-400 bg-blue-50/30"
                          : ""
                      }
                    `}
                    onClick={() => onChatSelect(chat.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-800 truncate text-sm mb-1">
                          {chat.title}
                        </h3>
                        <p className="text-xs text-gray-600">
                          {new Date(chat.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 p-1 h-auto"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteChat(chat.id);
                        }}
                      >
                        <Trash2 className="w-3 h-3 text-red-500" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-600 text-center py-4">
                  No saved chats
                </p>
              )}
            </CardContent>
          </Card>
        </Panel>
        <PanelResizeHandle className="h-2 bg-transparent hover:bg-blue-200/50 active:bg-blue-300/50 transition-colors" />
        <Panel defaultSize={50} minSize={20}>
          {/* Documents Section */}
          <Card className="glass-card border-2 border-gray-300/50 bg-white/20 flex flex-col h-full">
            <CardHeader className="pb-3 flex-shrink-0">
              <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Documents
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 overflow-y-auto flex-grow">
              {documents.length > 0 ? (
                documents.map((document) => (
                  <div
                    key={document.id}
                    className="glass-card rounded-lg p-3 cursor-pointer transition-all duration-200 group border border-white/30 hover:bg-white/30 hover:scale-102"
                    draggable={true}
                    onDragStart={() => handleDocumentDragStart(document)}
                    onDragEnd={handleDocumentDragEnd}
                    onClick={() => handleDocumentClick(document)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-800 truncate text-sm mb-1">
                          {document.filename}
                        </h3>
                        <p className="text-xs text-gray-600">
                          {new Date(document.created_at).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-blue-600 mt-1">
                          Click to view • Drag to chat
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 p-1 h-auto"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteDocument(document.id);
                        }}
                      >
                        <Trash2 className="w-3 h-3 text-red-500" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-600 text-center py-4">
                  No documents uploaded
                </p>
              )}
            </CardContent>
          </Card>
        </Panel>
      </PanelGroup>

      {showPopup && popupDocument && (
        <DocumentViewerPopup
          document={popupDocument}
          isOpen={showPopup}
          onClose={() => {
            setShowPopup(false);
            setPopupDocument(null);
          }}
        />
      )}
    </>
  );
};

export default DocumentSidebar;
