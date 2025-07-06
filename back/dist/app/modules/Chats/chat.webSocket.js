"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWebSocketServer = exports.connectWebSocketServer = void 0;
const http_status_1 = __importDefault(require("http-status"));
const client_1 = require("@prisma/client");
const ws_1 = require("ws");
const chatHelpers_1 = require("../../../helper/chatHelpers");
const crypto_1 = require("crypto");
const uuid_1 = require("uuid");
const verifyToken_1 = require("../../../helper/verifyToken");
const prisma = new client_1.PrismaClient();
let wss;
const activeSessions = new Map();
const connectWebSocketServer = (server) => {
    wss = new ws_1.WebSocketServer({ server });
    wss.on("connection", (ws) => {
        console.log("✅ WebSocket client connected");
        let userId = null;
        const generateSessionId = () => (0, crypto_1.randomUUID)();
        ws.on("message", (message) => __awaiter(void 0, void 0, void 0, function* () {
            try {
                let data;
                try {
                    data = JSON.parse(message.toString());
                    if (typeof data !== "object" || data === null) {
                        throw (0, chatHelpers_1.createError)("Invalid message format", "payload", http_status_1.default.BAD_REQUEST);
                    }
                    if (typeof data.type !== "string") {
                        throw (0, chatHelpers_1.createError)("Message type must be string", "type", http_status_1.default.BAD_REQUEST);
                    }
                }
                catch (parseError) {
                    throw (0, chatHelpers_1.createError)("Invalid JSON format", "payload", http_status_1.default.BAD_REQUEST);
                }
                if (data.type === "authenticate") {
                    try {
                        if (data.token) {
                            if (typeof data.token !== "string" || !data.token.trim()) {
                                throw (0, chatHelpers_1.createError)("Valid token required", "token", http_status_1.default.BAD_REQUEST);
                            }
                            const decoded = (0, verifyToken_1.verifyToken)(data.token);
                            if (!decoded.userId) {
                                throw (0, chatHelpers_1.createError)("Token must contain userId", "token", http_status_1.default.UNAUTHORIZED);
                            }
                            data.userId = decoded.userId;
                        }
                        if (!data.userId ||
                            typeof data.userId !== "string" ||
                            !data.userId.trim()) {
                            throw (0, chatHelpers_1.createError)("Valid UserId required", "userId", http_status_1.default.BAD_REQUEST);
                        }
                        const normalizedUserId = data.userId;
                        if (!(0, uuid_1.validate)(normalizedUserId)) {
                            throw (0, chatHelpers_1.createError)("Invalid UserId format", "userId", http_status_1.default.BAD_REQUEST);
                        }
                        const user = yield prisma.user.findUnique({
                            where: { id: normalizedUserId },
                            select: {
                                id: true,
                                email: true,
                                isEmailVerified: true,
                                role: true,
                            },
                        });
                        if (!user) {
                            throw (0, chatHelpers_1.createError)("User not found", "userId", http_status_1.default.NOT_FOUND);
                        }
                        if (!user.isEmailVerified) {
                            throw (0, chatHelpers_1.createError)("Email not verified", "auth", http_status_1.default.FORBIDDEN);
                        }
                        userId = normalizedUserId;
                        activeSessions.set(userId, { userId, currentSessionId: null, ws });
                        ws.send(JSON.stringify({
                            type: "authenticated",
                            success: true,
                            user: { id: user.id, email: user.email, role: user.role },
                            timestamp: new Date().toISOString(),
                        }));
                        return;
                    }
                    catch (error) {
                        console.error("Authentication error:", error);
                        throw error instanceof Error
                            ? error
                            : (0, chatHelpers_1.createError)("Authentication failed", "auth", http_status_1.default.UNAUTHORIZED);
                    }
                }
                if (!userId) {
                    throw (0, chatHelpers_1.createError)("Authentication required", "auth", http_status_1.default.UNAUTHORIZED);
                }
                switch (data.type) {
                    case "newSession":
                        const sessionId = generateSessionId();
                        const session = activeSessions.get(userId);
                        if (session)
                            session.currentSessionId = sessionId;
                        ws.send(JSON.stringify({ type: "sessionCreated", sessionId }));
                        return;
                    case "getSessions":
                        const sessions = yield prisma.aIChat.findMany({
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
                        const sessionMap = new Map();
                        sessions.forEach((chat) => {
                            if (!sessionMap.has(chat.sessionId)) {
                                sessionMap.set(chat.sessionId, {
                                    sessionId: chat.sessionId,
                                    title: chat.businessIdea.length > 30
                                        ? `${chat.businessIdea.substring(0, 30)}...`
                                        : chat.businessIdea,
                                    createdAt: chat.createdAt,
                                    lastMessageId: chat.id,
                                });
                            }
                        });
                        ws.send(JSON.stringify({
                            type: "sessions",
                            data: Array.from(sessionMap.values()),
                        }));
                        return;
                    case "getConversation":
                        const currentSession = activeSessions.get(userId);
                        if (!(currentSession === null || currentSession === void 0 ? void 0 : currentSession.currentSessionId)) {
                            throw (0, chatHelpers_1.createError)("No active session", "session", http_status_1.default.BAD_REQUEST);
                        }
                        yield (0, chatHelpers_1.handleConversationRequest)(ws, currentSession.currentSessionId);
                        return;
                    case "switchSession":
                        if (!data.sessionId || !(0, uuid_1.validate)(data.sessionId)) {
                            throw (0, chatHelpers_1.createError)("Valid sessionId required", "sessionId", http_status_1.default.BAD_REQUEST);
                        }
                        const existing = yield prisma.aIChat.findFirst({
                            where: { sessionId: data.sessionId, userId },
                        });
                        if (!existing) {
                            throw (0, chatHelpers_1.createError)("Session not found", "sessionId", http_status_1.default.NOT_FOUND);
                        }
                        const userSession = activeSessions.get(userId);
                        if (userSession)
                            userSession.currentSessionId = data.sessionId;
                        yield (0, chatHelpers_1.handleConversationRequest)(ws, data.sessionId);
                        return;
                    case "followUp":
                        if (!data.business_idea) {
                            throw (0, chatHelpers_1.createError)("Business idea required", "business_idea", http_status_1.default.BAD_REQUEST);
                        }
                        const followUpSession = activeSessions.get(userId);
                        if (!(followUpSession === null || followUpSession === void 0 ? void 0 : followUpSession.currentSessionId)) {
                            throw (0, chatHelpers_1.createError)("No active session", "session", http_status_1.default.BAD_REQUEST);
                        }
                        const lastMessage = yield prisma.aIChat.findFirst({
                            where: { sessionId: followUpSession.currentSessionId, userId },
                            orderBy: { createdAt: "desc" },
                            select: { id: true },
                        });
                        if (!lastMessage) {
                            throw (0, chatHelpers_1.createError)("No messages in session", "session", http_status_1.default.BAD_REQUEST);
                        }
                        yield (0, chatHelpers_1.handleMessage)(data.business_idea, userId, followUpSession.currentSessionId, true, lastMessage.id, activeSessions);
                        return;
                    case "message":
                        if (!data.business_idea) {
                            throw (0, chatHelpers_1.createError)("Business idea required", "business_idea", http_status_1.default.BAD_REQUEST);
                        }
                        const messageSession = activeSessions.get(userId);
                        const newSessionId = (messageSession === null || messageSession === void 0 ? void 0 : messageSession.currentSessionId) || generateSessionId();
                        if (messageSession && !messageSession.currentSessionId) {
                            messageSession.currentSessionId = newSessionId;
                        }
                        yield (0, chatHelpers_1.handleMessage)(data.business_idea, userId, newSessionId, false, undefined, activeSessions);
                        return;
                    case "fileUpload":
                        if (!data.file || !data.fileName) {
                            throw (0, chatHelpers_1.createError)("file and fileName required", "file", http_status_1.default.BAD_REQUEST);
                        }
                        const uploadSession = activeSessions.get(userId);
                        if (!(uploadSession === null || uploadSession === void 0 ? void 0 : uploadSession.currentSessionId)) {
                            throw (0, chatHelpers_1.createError)("No active session", "session", http_status_1.default.BAD_REQUEST);
                        }
                        try {
                            const aiResponse = yield (0, chatHelpers_1.uploadFileToAI)(data.file, data.fileName);
                            const uploadedChat = yield prisma.aIChat.create({
                                data: {
                                    userId,
                                    businessIdea: `Uploaded file: ${data.fileName}`,
                                    status: "COMPLETED",
                                    sessionId: uploadSession.currentSessionId,
                                    isFollowUp: false,
                                    response: (0, chatHelpers_1.extractAnswer)(aiResponse),
                                },
                            });
                            ws.send(JSON.stringify({
                                type: "message",
                                response: uploadedChat.response,
                                fileName: data.fileName,
                            }));
                        }
                        catch (error) {
                            console.error("Upload error:", error);
                            ws.send(JSON.stringify((0, chatHelpers_1.formatWsError)(error)));
                        }
                        return;
                    default:
                        throw (0, chatHelpers_1.createError)("Invalid message type", "type", http_status_1.default.BAD_REQUEST);
                }
            }
            catch (err) {
                console.error("❌ WebSocket error:", err);
                ws.send(JSON.stringify((0, chatHelpers_1.formatWsError)(err)));
            }
        }));
        ws.on("close", () => {
            console.log("❌ WebSocket client disconnected");
            if (userId)
                activeSessions.delete(userId);
        });
    });
    console.log(`🚀 WebSocket running on port: ${server.address().port}`);
};
exports.connectWebSocketServer = connectWebSocketServer;
const getWebSocketServer = () => wss;
exports.getWebSocketServer = getWebSocketServer;
