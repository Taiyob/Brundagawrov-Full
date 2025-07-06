import { Server } from "http";
import status from "http-status";
import { PrismaClient } from "@prisma/client";
import { WebSocketServer, WebSocket } from "ws";
import {
  createError,
  formatWsError,
  handleConversationRequest,
  handleMessage,
  uploadFileToAI,
  extractAnswer,
} from "../../../helper/chatHelpers";
import config from "../../../config";
import { randomUUID } from "crypto";
import { validate as isValidUUID } from "uuid";
import { verifyToken } from "../../../helper/verifyToken";

const prisma = new PrismaClient();
let wss: WebSocketServer;

export type ActiveSession = {
  userId: string;
  currentSessionId: string | null;
  ws: WebSocket;
};

const activeSessions = new Map<string, ActiveSession>();

export const connectWebSocketServer = (server: Server) => {
  wss = new WebSocketServer({ server });

  wss.on("connection", (ws) => {
    console.log("✅ WebSocket client connected");
    let userId: string | null = null;

    const generateSessionId = (): string => randomUUID();

    ws.on("message", async (message) => {
      try {
        let data;
        try {
          data = JSON.parse(message.toString());
          if (typeof data !== "object" || data === null) {
            throw createError(
              "Invalid message format",
              "payload",
              status.BAD_REQUEST
            );
          }
          if (typeof data.type !== "string") {
            throw createError(
              "Message type must be string",
              "type",
              status.BAD_REQUEST
            );
          }
        } catch (parseError) {
          throw createError(
            "Invalid JSON format",
            "payload",
            status.BAD_REQUEST
          );
        }

        if (data.type === "authenticate") {
          try {
            if (data.token) {
              if (typeof data.token !== "string" || !data.token.trim()) {
                throw createError(
                  "Valid token required",
                  "token",
                  status.BAD_REQUEST
                );
              }

              const decoded = verifyToken(data.token);
              if (!decoded.userId) {
                throw createError(
                  "Token must contain userId",
                  "token",
                  status.UNAUTHORIZED
                );
              }

              data.userId = decoded.userId;
            }

            if (
              !data.userId ||
              typeof data.userId !== "string" ||
              !data.userId.trim()
            ) {
              throw createError(
                "Valid UserId required",
                "userId",
                status.BAD_REQUEST
              );
            }

            const normalizedUserId = data.userId;

            if (!isValidUUID(normalizedUserId)) {
              throw createError(
                "Invalid UserId format",
                "userId",
                status.BAD_REQUEST
              );
            }

            const user = await prisma.user.findUnique({
              where: { id: normalizedUserId },
              select: {
                id: true,
                email: true,
                isEmailVerified: true,
                role: true,
              },
            });

            if (!user) {
              throw createError("User not found", "userId", status.NOT_FOUND);
            }
            if (!user.isEmailVerified) {
              throw createError("Email not verified", "auth", status.FORBIDDEN);
            }

            userId = normalizedUserId as string;
            activeSessions.set(userId, { userId, currentSessionId: null, ws });

            ws.send(
              JSON.stringify({
                type: "authenticated",
                success: true,
                user: { id: user.id, email: user.email, role: user.role },
                timestamp: new Date().toISOString(),
              })
            );
            return;
          } catch (error) {
            console.error("Authentication error:", error);
            throw error instanceof Error
              ? error
              : createError(
                  "Authentication failed",
                  "auth",
                  status.UNAUTHORIZED
                );
          }
        }

        if (!userId) {
          throw createError(
            "Authentication required",
            "auth",
            status.UNAUTHORIZED
          );
        }

        switch (data.type) {
          case "newSession":
            const sessionId = generateSessionId();
            const session = activeSessions.get(userId);
            if (session) session.currentSessionId = sessionId;
            ws.send(JSON.stringify({ type: "sessionCreated", sessionId }));
            return;

          case "getSessions":
            const sessions = await prisma.aIChat.findMany({
              where: { userId },
              distinct: ["sessionId"],
              orderBy: { createdAt: "desc" },
              select: {
                sessionId: true,
                createdAt: true,
                businessIdea: true,
                id: true,
              },
            });

            const sessionMap = new Map<string, any>();
            sessions.forEach((chat) => {
              if (!sessionMap.has(chat.sessionId)) {
                sessionMap.set(chat.sessionId, {
                  sessionId: chat.sessionId,
                  title:
                    chat.businessIdea.length > 30
                      ? `${chat.businessIdea.substring(0, 30)}...`
                      : chat.businessIdea,
                  createdAt: chat.createdAt,
                  lastMessageId: chat.id,
                });
              }
            });

            ws.send(
              JSON.stringify({
                type: "sessions",
                data: Array.from(sessionMap.values()),
              })
            );
            return;

          case "getConversation":
            const currentSession = activeSessions.get(userId);
            if (!currentSession?.currentSessionId) {
              throw createError(
                "No active session",
                "session",
                status.BAD_REQUEST
              );
            }
            await handleConversationRequest(
              ws,
              currentSession.currentSessionId
            );
            return;

          case "switchSession":
            if (!data.sessionId || !isValidUUID(data.sessionId)) {
              throw createError(
                "Valid sessionId required",
                "sessionId",
                status.BAD_REQUEST
              );
            }

            const existing = await prisma.aIChat.findFirst({
              where: { sessionId: data.sessionId, userId },
            });

            if (!existing) {
              throw createError(
                "Session not found",
                "sessionId",
                status.NOT_FOUND
              );
            }

            const userSession = activeSessions.get(userId);
            if (userSession) userSession.currentSessionId = data.sessionId;
            await handleConversationRequest(ws, data.sessionId);
            return;

          case "followUp":
            if (!data.business_idea) {
              throw createError(
                "Business idea required",
                "business_idea",
                status.BAD_REQUEST
              );
            }

            const followUpSession = activeSessions.get(userId);
            if (!followUpSession?.currentSessionId) {
              throw createError(
                "No active session",
                "session",
                status.BAD_REQUEST
              );
            }

            const lastMessage = await prisma.aIChat.findFirst({
              where: { sessionId: followUpSession.currentSessionId, userId },
              orderBy: { createdAt: "desc" },
              select: { id: true },
            });

            if (!lastMessage) {
              throw createError(
                "No messages in session",
                "session",
                status.BAD_REQUEST
              );
            }

            await handleMessage(
              data.business_idea,
              userId,
              followUpSession.currentSessionId,
              true,
              lastMessage.id,
              activeSessions
            );
            return;

          case "message":
            if (!data.business_idea) {
              throw createError(
                "Business idea required",
                "business_idea",
                status.BAD_REQUEST
              );
            }

            const messageSession = activeSessions.get(userId);
            const newSessionId =
              messageSession?.currentSessionId || generateSessionId();

            if (messageSession && !messageSession.currentSessionId) {
              messageSession.currentSessionId = newSessionId;
            }

            await handleMessage(
              data.business_idea,
              userId,
              newSessionId,
              false,
              undefined,
              activeSessions
            );
            return;

          case "fileUpload":
            if (!data.file || !data.fileName) {
              throw createError(
                "file and fileName required",
                "file",
                status.BAD_REQUEST
              );
            }

            const uploadSession = activeSessions.get(userId);
            if (!uploadSession?.currentSessionId) {
              throw createError(
                "No active session",
                "session",
                status.BAD_REQUEST
              );
            }

            try {
              const aiResponse = await uploadFileToAI(data.file, data.fileName);

              const uploadedChat = await prisma.aIChat.create({
                data: {
                  userId,
                  businessIdea: `Uploaded file: ${data.fileName}`,
                  status: "COMPLETED",
                  sessionId: uploadSession.currentSessionId,
                  isFollowUp: false,
                  response: extractAnswer(aiResponse),
                },
              });

              ws.send(
                JSON.stringify({
                  type: "message",
                  response: uploadedChat.response,
                  fileName: data.fileName,
                })
              );
            } catch (error) {
              console.error("Upload error:", error);
              ws.send(JSON.stringify(formatWsError(error)));
            }
            return;

          default:
            throw createError(
              "Invalid message type",
              "type",
              status.BAD_REQUEST
            );
        }
      } catch (err) {
        console.error("❌ WebSocket error:", err);
        ws.send(JSON.stringify(formatWsError(err)));
      }
    });

    ws.on("close", () => {
      console.log("❌ WebSocket client disconnected");
      if (userId) activeSessions.delete(userId);
    });
  });

  console.log(
    `🚀 WebSocket running on port: ${(server.address() as any).port}`
  );
};

export const getWebSocketServer = () => wss;
