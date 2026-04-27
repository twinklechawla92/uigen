"use client";

import { useEffect, useRef } from "react";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useChat } from "@/lib/contexts/chat-context";

export function ChatInterface() {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { messages, input, handleInputChange, handleSubmit, status, error } = useChat();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector(
        "[data-radix-scroll-area-viewport]"
      );
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  return (
    <div className="flex flex-col h-full p-4 overflow-hidden">
      <div className="flex-1 overflow-hidden">
        {messages.length === 0 ? (
          <MessageList messages={[]} isLoading={false} />
        ) : (
          <ScrollArea ref={scrollAreaRef} className="h-full overflow-hidden">
            <div className="pr-4">
              <MessageList messages={messages} isLoading={status === "streaming"} />
            </div>
          </ScrollArea>
        )}
      </div>
      {error && (
        <div className="mb-2 px-3 py-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg flex-shrink-0">
          {error.message}
        </div>
      )}
      <div className="mt-4 flex-shrink-0">
        <MessageInput
          input={input}
          handleInputChange={handleInputChange}
          handleSubmit={handleSubmit}
          isLoading={status === "submitted" || status === "streaming"}
        />
      </div>
    </div>
  );
}
