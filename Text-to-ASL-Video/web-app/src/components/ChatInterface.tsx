import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Send,
  Upload,
  FileText,
  Video,
  Bot,
  User,
  Download,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import DocumentUploadModal from "./DocumentUploadModal";
import ChatDocumentViewer from "./ChatDocumentViewer";
import DictionaryCard from "./DictionaryCard";
import JavaScriptGifPlayer from "./JavaScriptGifPlayer";
import {
  ApiService,
  DictionaryEntry,
  VideoGenerationResponse,
} from "@/services/api";

interface Message {
  id: string;
  type: "user" | "bot";
  content: string;
  timestamp: string;
  attachments?: { name: string; type: string }[];
  document?: Document;
  dictionaryEntry?: {
    term: string;
    entry: DictionaryEntry;
  };
  videoData?: {
    response: VideoGenerationResponse;
    videoBlob?: Blob;
    isDownloading?: boolean;
  };
}

interface Document {
  id: string;
  filename: string;
  content: string;
  created_at: string;
}

interface ChatInterfaceProps {
  chatId: string | null;
  isSidebarOpen: boolean;
  droppedDocument?: Document | null;
}

const ChatInterface = ({
  chatId,
  isSidebarOpen,
  droppedDocument,
}: ChatInterfaceProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [currentChatId, setCurrentChatId] = useState<string | null>(chatId);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (chatId && chatId !== currentChatId) {
      loadChatHistory(chatId);
      setCurrentChatId(chatId);
    } else if (!chatId) {
      setMessages([]);
      setCurrentChatId(null);
    }
  }, [chatId]);

  useEffect(() => {
    if (droppedDocument) {
      handleDocumentDrop(droppedDocument);
    }
  }, [droppedDocument]);

  const handleDocumentDrop = async (document: Document) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: `I'd like to discuss this document: ${document.filename}`,
      timestamp: new Date().toISOString(),
      attachments: [{ name: document.filename, type: "document" }],
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsTyping(true);

    try {
      // For dropped documents, we need to create a File object from the content
      // Since we don't have the original file, we'll create a text file
      const textBlob = new Blob([document.content], { type: "text/plain" });
      const file = new File([textBlob], document.filename, {
        type: "text/plain",
      });

      // Call the video generation API
      const videoResponse = await ApiService.generateASLVideos(file);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "bot",
        content: `I've processed your document "${document.filename}" and generated ASL GIFs. Here are the results:`,
        timestamp: new Date().toISOString(),
        document: document,
        videoData: {
          response: videoResponse,
          isDownloading: false,
        },
      };

      const finalMessages = [...newMessages, botMessage];
      setMessages(finalMessages);
      setIsTyping(false);

      if (user) {
        await saveChat(finalMessages);
      }
    } catch (error) {
      console.error("Error generating videos:", error);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "bot",
        content: `I encountered an error while processing your document "${document.filename}". Please try again or contact support if the issue persists.`,
        timestamp: new Date().toISOString(),
        document: document,
      };

      const finalMessages = [...newMessages, botMessage];
      setMessages(finalMessages);
      setIsTyping(false);

      toast({
        title: "Error",
        description: "Failed to generate ASL GIFs. Please try again.",
        variant: "destructive",
      });

      if (user) {
        await saveChat(finalMessages);
      }
    }
  };

  const loadChatHistory = async (chatId: string) => {
    if (!user) return;

    const { data, error } = await supabase
      .from("chats")
      .select("messages")
      .eq("id", chatId)
      .eq("user_id", user.id)
      .single();

    if (error) {
      console.error("Error loading chat:", error);
      return;
    }

    if (data?.messages) {
      const chatMessages = Array.isArray(data.messages) ? data.messages : [];
      const formattedMessages = chatMessages.map((msg: any) => ({
        ...msg,
        timestamp:
          typeof msg.timestamp === "string"
            ? msg.timestamp
            : new Date(msg.timestamp).toISOString(),
      }));
      setMessages(formattedMessages);
    }
  };

  const saveChat = async (newMessages: Message[]) => {
    if (!user || newMessages.length === 0) return;

    try {
      const messagesForDb = newMessages.map((msg) => ({
        ...msg,
        timestamp:
          typeof msg.timestamp === "string"
            ? msg.timestamp
            : new Date(msg.timestamp).toISOString(),
      }));

      if (currentChatId) {
        // Update existing chat
        const { error } = await supabase
          .from("chats")
          .update({
            messages: messagesForDb as any,
            title: generateChatTitle(newMessages),
          })
          .eq("id", currentChatId)
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        // Create new chat only when there's no current chat
        const { data, error } = await supabase
          .from("chats")
          .insert({
            user_id: user.id,
            title: generateChatTitle(newMessages),
            messages: messagesForDb as any,
          })
          .select()
          .single();

        if (error) throw error;
        setCurrentChatId(data.id);
      }
    } catch (error) {
      console.error("Error saving chat:", error);
      toast({
        title: "Error",
        description: "Failed to save chat.",
        variant: "destructive",
      });
    }
  };

  const generateChatTitle = (messages: Message[]) => {
    const firstUserMessage = messages.find((msg) => msg.type === "user");
    if (firstUserMessage) {
      return (
        firstUserMessage.content.slice(0, 50) +
        (firstUserMessage.content.length > 50 ? "..." : "")
      );
    }
    return "New Chat";
  };

  const handleVideoDownload = async (messageId: string, videoUrl: string) => {
    // Update the message to show downloading state
    setMessages((prevMessages) =>
      prevMessages.map((msg) =>
        msg.id === messageId && msg.videoData
          ? {
              ...msg,
              videoData: {
                ...msg.videoData,
                isDownloading: true,
              },
            }
          : msg
      )
    );

    try {
      // Use R2 download method for videos from Cloudflare R2 bucket
      const videoBlob = await ApiService.downloadVideoFromR2(videoUrl);

      // Create download link
      const url = window.URL.createObjectURL(videoBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `asl-video-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      // Update the message to store the blob and remove downloading state
      setMessages((prevMessages) =>
        prevMessages.map((msg) =>
          msg.id === messageId && msg.videoData
            ? {
                ...msg,
                videoData: {
                  ...msg.videoData,
                  videoBlob: videoBlob,
                  isDownloading: false,
                },
              }
            : msg
        )
      );

      toast({
        title: "Success",
        description: "Video downloaded successfully!",
      });
    } catch (error) {
      console.error("Error downloading video:", error);

      // Reset downloading state
      setMessages((prevMessages) =>
        prevMessages.map((msg) =>
          msg.id === messageId && msg.videoData
            ? {
                ...msg,
                videoData: {
                  ...msg.videoData,
                  isDownloading: false,
                },
              }
            : msg
        )
      );

      toast({
        title: "Error",
        description: "Failed to download video. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentInput = input.trim();
    if (!currentInput) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: currentInput,
      timestamp: new Date().toISOString(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsTyping(true);

    // Call the new, intelligent backend endpoint
    const response = await ApiService.getChatResponse(currentInput);

    let botMessage: Message;

    // Use a switch to handle the different "vibes" or tasks
    switch (response.task) {
      case "definition":
        const { term, ...entry } = response.payload;
        botMessage = {
          id: (Date.now() + 1).toString(),
          type: "bot",
          content: `Here's what I found for "${term}":`,
          timestamp: new Date().toISOString(),
          dictionaryEntry: { term: term || "", entry },
        };
        break;

      case "sentence_example":
        botMessage = {
          id: (Date.now() + 1).toString(),
          type: "bot",
          content:
            response.payload.sentence ||
            "I couldn't form a sentence with that.",
          timestamp: new Date().toISOString(),
        };
        break;

      case "sentence_explanation":
        botMessage = {
          id: (Date.now() + 1).toString(),
          type: "bot",
          content: response.payload.explanation || "I couldn't explain that.",
          timestamp: new Date().toISOString(),
        };
        break;

      case "unrelated":
      default:
        botMessage = {
          id: (Date.now() + 1).toString(),
          type: "bot",
          content:
            response.payload.response ||
            "Sorry, I'm not sure how to help with that.",
          timestamp: new Date().toISOString(),
        };
        break;
    }

    const finalMessages = [...newMessages, botMessage];
    setMessages(finalMessages);
    setIsTyping(false);

    if (user) {
      await saveChat(finalMessages);
    }
  };

  const handleDocumentUploaded = async (document: any) => {
    console.log("Document uploaded:", document);

    // Add a message to the chat about the uploaded document
    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: `Uploaded document: ${document.filename}`,
      timestamp: new Date().toISOString(),
      attachments: [{ name: document.filename, type: "document" }],
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsTyping(true);

    try {
      console.log("Calling video generation API with:", {
        file: document.file,
        content: document.content,
        filename: document.filename,
      });

      // Call the video generation API
      const videoResponse = await ApiService.generateASLVideos(document.file);

      console.log("Video generation response:", videoResponse);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "bot",
        content: `Perfect! I've processed your document "${document.filename}" and generated ASL videos. Here are the results:`,
        timestamp: new Date().toISOString(),
        document: document,
        videoData: {
          response: videoResponse,
          isDownloading: false,
        },
      };

      const finalMessages = [...newMessages, botMessage];
      setMessages(finalMessages);
      setIsTyping(false);

      // Save complete chat conversation once after bot response
      if (user) {
        await saveChat(finalMessages);
      }
    } catch (error) {
      console.error("Error generating videos:", error);

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "bot",
        content: `I encountered an error while processing your document "${document.filename}". Please try again or contact support if the issue persists.`,
        timestamp: new Date().toISOString(),
        document: document,
      };

      const finalMessages = [...newMessages, botMessage];
      setMessages(finalMessages);
      setIsTyping(false);

      toast({
        title: "Error",
        description: "Failed to generate ASL videos. Please try again.",
        variant: "destructive",
      });

      if (user) {
        await saveChat(finalMessages);
      }
    }
  };

  return (
    <div className="flex flex-col h-full border border-white/30 rounded-lg bg-white/10 min-h-0">
      {/* Chat Header */}
      <div className="glass-nav border-b border-white/20 p-4 rounded-t-lg flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {currentChatId ? "Document Chat" : "New Chat"}
            </h1>
            <p className="text-sm text-gray-700">
              Upload documents or type text to convert to ASL videos
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {messages.length === 0 && !currentChatId && (
          <div className="text-center py-12">
            <div className="glass-card rounded-3xl p-8 max-w-md mx-auto">
              <Bot className="w-12 h-12 mx-auto mb-4 text-blue-600" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Welcome to AI-SL Chat
              </h3>
              <p className="text-gray-700 mb-4">
                Upload a document, drag one from the sidebar, or start typing to
                convert text to ASL videos
              </p>
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.type === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`flex gap-3 max-w-full ${
                message.type === "user" ? "flex-row-reverse" : ""
              }`}
            >
              <div
                className={`
                w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                ${
                  message.type === "user"
                    ? "bg-gradient-to-br from-blue-500 to-purple-600"
                    : "bg-gradient-to-br from-green-500 to-blue-500"
                }
              `}
              >
                {message.type === "user" ? (
                  <User className="w-4 h-4 text-white" />
                ) : (
                  <Bot className="w-4 h-4 text-white" />
                )}
              </div>

              <div
                className={`
                glass-card rounded-2xl p-4 w-full
                ${
                  message.type === "user"
                    ? "bg-blue-50/50 max-w-[80%]"
                    : "bg-white/30"
                }
              `}
              >
                <p className="text-gray-900 leading-relaxed mb-2">
                  {message.content}
                </p>

                {message.attachments && (
                  <div className="mt-3 space-y-2">
                    {message.attachments.map((attachment, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 p-2 bg-white/20 rounded-lg"
                      >
                        {attachment.type.includes("pdf") ? (
                          <FileText className="w-4 h-4 text-red-500" />
                        ) : attachment.type.includes("video") ? (
                          <Video className="w-4 h-4 text-purple-500" />
                        ) : (
                          <FileText className="w-4 h-4 text-blue-500" />
                        )}
                        <span className="text-sm text-gray-800">
                          {attachment.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Show document viewer for bot messages with documents */}
                {message.document && message.type === "bot" && (
                  <div className="mt-4">
                    <ChatDocumentViewer document={message.document} />
                  </div>
                )}

                {/* Show dictionary card for bot messages with definitions */}
                {message.dictionaryEntry && message.type === "bot" && (
                  <div className="mt-4">
                    <DictionaryCard
                      term={message.dictionaryEntry.term}
                      entry={message.dictionaryEntry.entry}
                    />
                  </div>
                )}

                {/* Show video data for bot messages with generated videos */}
                {message.videoData && message.type === "bot" && (
                  <div className="mt-4 space-y-4">
                    <div className="glass-card rounded-xl p-4 bg-white/20">
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Video className="w-5 h-5 text-purple-500" />
                        ASL GIF Results
                      </h4>

                      {/* Video count and status */}
                      {message.videoData.response && (
                        <div className="mb-4">
                          <div className="bg-green-50/50 rounded-lg p-3 border border-green-200">
                            <p className="text-sm text-green-800 font-medium">
                              ✓ GIF processing completed successfully
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Final combined video */}
                      {message.videoData.response &&
                        message.videoData.response.video_download_url && (
                          <div className="space-y-3">
                            <h5 className="text-sm font-medium text-gray-800">
                              Final Combined ASL GIF:
                            </h5>
                            <div className="relative group">
                              <JavaScriptGifPlayer
                                videoUrl={message.videoData.response.video_download_url}
                                className="w-full h-80"
                                phrase="Combined ASL Animation"
                                controls={true}
                                onError={(error) => {
                                  console.error("GIF conversion error:", error);
                                  toast({
                                    title: "GIF Conversion Error",
                                    description: error,
                                    variant: "destructive",
                                  });
                                }}
                              />
                            </div>

                            {/* Direct download link as fallback */}
                            <div className="text-center">
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-blue-600 border-blue-300 hover:bg-blue-50"
                                onClick={() => {
                                  const link = document.createElement("a");
                                  link.href =
                                    message.videoData!.response.video_download_url;
                                  link.download = `asl-video-${Date.now()}.mp4`;
                                  link.target = "_blank";
                                  document.body.appendChild(link);
                                  link.click();
                                  document.body.removeChild(link);
                                }}
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Download Original Video
                              </Button>
                            </div>
                          </div>
                        )}

                      {/* Show error if no video URL */}
                      {message.videoData.response &&
                        !message.videoData.response.video_download_url && (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                            <p className="text-yellow-800 text-sm">
                              GIF processing completed but download URL is not
                              available. Please try again.
                            </p>
                          </div>
                        )}
                    </div>
                  </div>
                )}

                <p className="text-xs text-gray-600 mt-2">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[80%]">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-blue-500 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="glass-card rounded-2xl p-4 bg-white/30">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: "0.1s" }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: "0.2s" }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - Fixed at bottom */}
      <div className="glass-nav border-t border-white/20 p-4 rounded-b-lg flex-shrink-0">
        <form onSubmit={handleSubmit} className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="glass-button h-[60px] px-4"
            onClick={() => setShowUploadModal(true)}
          >
            <Upload className="w-4 h-4" />
          </Button>
          <div className="flex-1">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message or upload a document..."
              className="min-h-[60px] glass-card border-white/30 resize-none text-gray-900 placeholder:text-gray-700 font-medium"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
            />
          </div>
          <Button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="glass-button h-[60px] px-4 flex items-center gap-2 text-black"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </div>

      {/* Document Upload Modal */}
      <DocumentUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onDocumentUploaded={handleDocumentUploaded}
      />
    </div>
  );
};

export default ChatInterface;
