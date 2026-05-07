"use client";

import { useEffect } from "react";
import { io, type Socket } from "socket.io-client";
import { webEnv } from "../lib/env";
import type {
  ResearchComplete,
  ResearchProgress,
  CriticUpdate,
} from "@deep/shared";

type ResearchSocketHandlers = {
  onPlanning?: (payload: ResearchProgress) => void;
  onTaskProgress?: (payload: ResearchProgress) => void;
  onCriticUpdate?: (payload: CriticUpdate) => void;
  onCompleted?: (payload: ResearchComplete) => void;
};

let socket: Socket | undefined;

function getSocket() {
  if (!socket) {
    socket = io(webEnv.NEXT_PUBLIC_SOCKET_URL, {
      transports: ["websocket"],
      withCredentials: true,
    });
  }

  return socket;
}

export function useResearchSocket(
  researchId: string,
  handlers: ResearchSocketHandlers,
) {
  useEffect(() => {
    const current = getSocket();
    current.emit("research:subscribe", researchId);

    if (handlers.onPlanning)
      current.on("research:planning", handlers.onPlanning);
    if (handlers.onTaskProgress)
      current.on("research:task-progress", handlers.onTaskProgress);
    if (handlers.onCriticUpdate)
      current.on("research:critic-update", handlers.onCriticUpdate);
    if (handlers.onCompleted)
      current.on("research:completed", handlers.onCompleted);

    return () => {
      if (handlers.onPlanning)
        current.off("research:planning", handlers.onPlanning);
      if (handlers.onTaskProgress)
        current.off("research:task-progress", handlers.onTaskProgress);
      if (handlers.onCriticUpdate)
        current.off("research:critic-update", handlers.onCriticUpdate);
      if (handlers.onCompleted)
        current.off("research:completed", handlers.onCompleted);
    };
  }, [handlers, researchId]);
}
