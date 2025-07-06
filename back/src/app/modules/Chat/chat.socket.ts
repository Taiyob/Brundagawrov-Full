import { Server, Socket } from "socket.io";
import { ChatService } from "./chat.service";
import { verifyToken } from "../../../helper/jsonWebToken";
import { UserRole } from "@prisma/client";

const adminSockets = new Map<string, Socket>();

export const initChatSocket = (io: Server) => {
  io.on("connection", async (socket: Socket) => {
    console.log("User connected:", socket.id);

    try {
      // ✅ Get token from handshake auth
      const token = socket.handshake.auth?.token;

      if (!token) {
        console.log("No auth token provided for socket:", socket.id);
        socket.disconnect();
        return;
      }

      const decoded: any = verifyToken(
        token,
        process.env.ACCESS_SECRET as string
      );

      if (!decoded) {
        console.log("Invalid token for socket:", socket.id);
        socket.disconnect();
        return;
      }

      (socket as any).userRole = decoded.role;
      (socket as any).userId = decoded.userId;

      if (
        decoded.role === UserRole.ADMIN ||
        decoded.role === UserRole.SUPER_ADMIN
      ) {
        adminSockets.set(socket.id, socket);
        console.log(`✅ Admin socket stored: ${socket.id}`);
      }
    } catch (error: any) {
      console.log("Socket auth failed:", error.message);
      socket.disconnect();
    }

    // Chat message event
    socket.on("user_message", async ({ userId, taskId, message }) => {
      try {
        const userMessage = await ChatService.saveMessage({
          userId,
          taskId,
          role: "user",
          content: message,
        });

        socket.emit("message_saved", userMessage);

        let collectedResponse = "";
        await ChatService.getAIResponseStream(message, (token: string) => {
          collectedResponse += token;
          socket.emit("assistant_message_token", { token });
        });

        const assistantMessage = await ChatService.saveMessage({
          userId,
          taskId,
          role: "assistant",
          content: collectedResponse,
        });

        socket.emit("assistant_message_done", assistantMessage);
      } catch (error) {
        console.error("Chat Error:", error);
        socket.emit("error_message", {
          error: "Something went wrong in chat processing.",
        });
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
      adminSockets.delete(socket.id);
    });
  });
};

// Export helper for other modules
export const getAdminSockets = () => Array.from(adminSockets.values());
