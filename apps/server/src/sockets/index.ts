import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { env } from "@deep/config";
import { RESEARCH_EVENT_NAMES } from "@deep/shared";

class SocketManager {
  io?: Server;

  attach(server: HttpServer) {
    if (this.io) return;
    this.io = new Server(server, {
      cors: {
        origin: env.SOCKET_CORS_ORIGIN,
        credentials: true,
      },
    });

    this.io.on("connection", (socket) => {
      socket.on("research:subscribe", (researchId: string) => {
        socket.join(researchId);
      });
    });
  }

  emit<K extends (typeof RESEARCH_EVENT_NAMES)[number]>(
    room: string,
    event: K,
    payload: unknown,
  ) {
    this.io?.to(room).emit(event, payload);
  }
}

export const socketManager = new SocketManager();
