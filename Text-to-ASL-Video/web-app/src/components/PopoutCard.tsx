import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X, Maximize2, Minimize2 } from "lucide-react";

interface PopoutCardProps {
  children: React.ReactNode;
  title?: string;
  className?: string;
  isPopout?: boolean;
  onPopoutChange?: (isPopout: boolean) => void;
}

const PopoutCard = ({
  children,
  title,
  className = "",
  isPopout = false,
  onPopoutChange,
}: PopoutCardProps) => {
  const [isExpanded, setIsExpanded] = useState(isPopout);

  // Sync with external state
  useEffect(() => {
    setIsExpanded(isPopout);
  }, [isPopout]);

  const handleTogglePopout = () => {
    const newState = !isExpanded;
    setIsExpanded(newState);
    onPopoutChange?.(newState);
  };

  // Handle escape key to close popout
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isExpanded) {
        handleTogglePopout();
      }
    };

    if (isExpanded) {
      document.addEventListener("keydown", handleEscape);
      // Prevent body scroll when popout is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isExpanded]);

  if (isExpanded) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <div
          className={`bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] flex flex-col ${className}`}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-200 flex-shrink-0">
            <h2 className="text-xl font-semibold text-slate-800 truncate">
              {title}
            </h2>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleTogglePopout}
                className="text-slate-500 hover:bg-slate-100"
                title="Minimize"
              >
                <Minimize2 className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleTogglePopout}
                className="text-slate-500 hover:bg-slate-100"
                title="Close"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 overflow-y-auto">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative group ${className}`}>
      {/* Popout Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleTogglePopout}
        className="absolute top-2 right-2 z-10 glass-button bg-white/20 hover:bg-white/30 opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg"
        title="Expand to full screen"
      >
        <Maximize2 className="w-4 h-4" />
      </Button>

      {/* Card Content */}
      <div>{children}</div>
    </div>
  );
};

export default PopoutCard;
