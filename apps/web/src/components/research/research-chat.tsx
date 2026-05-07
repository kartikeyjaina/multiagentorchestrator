"use client";

import React, { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, Loader } from "lucide-react";
import { api } from "../../lib/api";
import type { ResearchMessageRecord } from "@deep/shared";
import { useResearchSocket } from "../../hooks/use-research-socket";

interface ChatProps {
  researchId: string;
}

export function ResearchChat({ researchId }: ChatProps) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ResearchMessageRecord[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Fetch messages
  const {
    data: messagesData,
    isLoading,
    refetch,
  } = useQuery<{ messages: ResearchMessageRecord[] }>({
    queryKey: ["research-chat", researchId],
    queryFn: () => api.get(`/api/researches/${researchId}/chat`),
    refetchInterval: 2000, // Poll for new messages
  });

  useEffect(() => {
    if (messagesData?.messages) {
      setMessages(messagesData.messages);
    }
  }, [messagesData]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Socket listener for real-time messages
  useResearchSocket(researchId, {
    onCompleted: () => {
      // Refetch messages when research completes
      refetch();
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (msg: string) => {
      const response = await api.post<ResearchMessageRecord>(
        `/api/researches/${researchId}/chat`,
        { message: msg },
      );
      return response;
    },
    onSuccess: () => {
      setMessage("");
      // Refetch messages
      refetch();
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    sendMessageMutation.mutate(message);
  };

  return (
    <div className="flex flex-col h-150 border border-white/10 rounded-lg bg-white/2 overflow-hidden">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading && (
          <div className="flex justify-center items-center h-full">
            <Loader className="h-5 w-5 animate-spin text-cyan-400" />
          </div>
        )}

        {messages.length === 0 && !isLoading && (
          <div className="flex items-center justify-center h-full text-center">
            <div className="text-white/40">
              <p className="text-sm">
                Start a conversation about this research
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                msg.role === "user"
                  ? "bg-cyan-500/20 text-cyan-100 border border-cyan-500/30"
                  : "bg-emerald-500/20 text-emerald-100 border border-emerald-500/30"
              }`}
            >
              <p className="text-sm wrap-break-word">{msg.content}</p>
              <p className="text-xs opacity-50 mt-1">
                {msg.confidence &&
                  `${Math.round(msg.confidence * 100)}% confident`}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSendMessage}
        className="border-t border-white/10 p-4 bg-white/1"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask a question about the research..."
            disabled={sendMessageMutation.isPending}
            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-sm text-white placeholder-white/40 focus:outline-none focus:border-cyan-500/50 focus:bg-white/10 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={sendMessageMutation.isPending || !message.trim()}
            className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-cyan-300 hover:bg-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {sendMessageMutation.isPending ? (
              <Loader className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
