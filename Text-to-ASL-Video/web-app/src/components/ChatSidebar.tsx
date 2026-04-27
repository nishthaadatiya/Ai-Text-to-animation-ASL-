
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, MessageSquare, Trash2, Menu, X } from "lucide-react";

interface Chat {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: string;
}

interface ChatSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  selectedChatId: string | null;
  onSelectChat: (chatId: string | null) => void;
}

const ChatSidebar = ({ isOpen, onToggle, selectedChatId, onSelectChat }: ChatSidebarProps) => {
  const [chats] = useState<Chat[]>([
    {
      id: "1",
      title: "Document Translation",
      lastMessage: "Here's your ASL video...",
      timestamp: "2 hours ago"
    },
    {
      id: "2", 
      title: "Quick Text Conversion",
      lastMessage: "Converting your text to ASL...",
      timestamp: "1 day ago"
    },
    {
      id: "3",
      title: "PDF Processing",
      lastMessage: "Processing your PDF document...",
      timestamp: "3 days ago"
    }
  ]);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const handleNewChat = () => {
    onSelectChat(null);
  };

  const handleDeleteChat = (chatId: string) => {
    setShowDeleteConfirm(null);
    // In a real app, this would delete from the backend
    if (selectedChatId === chatId) {
      onSelectChat(null);
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40 md:hidden"
          onClick={onToggle}
        />
      )}
      
      {/* Sidebar */}
      <div className={`
        fixed md:relative left-0 top-20 h-[calc(100vh-5rem)] w-80 
        glass-nav border-r border-white/20 z-50 transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        ${!isOpen ? 'md:w-0 md:overflow-hidden' : ''}
      `}>
        <div className="p-4 h-full flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-800">Chats</h2>
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={onToggle}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* New Chat Button */}
          <Button 
            onClick={handleNewChat}
            className="glass-button w-full mb-4 justify-start text-slate-800 hover:scale-105 transition-transform"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Chat
          </Button>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto space-y-2">
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={`
                  glass-card rounded-lg p-3 cursor-pointer transition-all duration-200 group
                  ${selectedChatId === chat.id ? 'bg-white/40 scale-105' : 'hover:bg-white/30 hover:scale-102'}
                `}
                onClick={() => onSelectChat(chat.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center mb-1">
                      <MessageSquare className="w-4 h-4 mr-2 text-blue-600 flex-shrink-0" />
                      <h3 className="font-medium text-slate-800 truncate text-sm">
                        {chat.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600 truncate mb-1">
                      {chat.lastMessage}
                    </p>
                    <p className="text-xs text-slate-500">
                      {chat.timestamp}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 p-1 h-auto"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowDeleteConfirm(chat.id);
                    }}
                  >
                    <Trash2 className="w-3 h-3 text-red-500" />
                  </Button>
                </div>

                {/* Delete Confirmation */}
                {showDeleteConfirm === chat.id && (
                  <div className="mt-2 p-2 glass-card rounded border border-red-200">
                    <p className="text-xs text-slate-700 mb-2">Delete this chat?</p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-6 px-2 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(chat.id);
                        }}
                      >
                        Delete
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowDeleteConfirm(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Toggle Button for Desktop */}
      {!isOpen && (
        <Button
          variant="ghost"
          size="sm"
          className="fixed left-4 top-24 z-40 glass-button"
          onClick={onToggle}
        >
          <Menu className="w-4 h-4" />
        </Button>
      )}
    </>
  );
};

export default ChatSidebar;
