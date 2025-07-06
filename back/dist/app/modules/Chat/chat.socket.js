"use strict";
// import { Server, Socket } from "socket.io";
// import { ChatService } from "./chat.service";
// import { checkUserTokenLimit } from "../Token/token.service";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAdminSockets = exports.initChatSocket = void 0;
const chat_service_1 = require("./chat.service");
const jsonWebToken_1 = require("../../../helper/jsonWebToken");
const client_1 = require("@prisma/client");
const adminSockets = new Map();
const initChatSocket = (io) => {
    io.on("connection", (socket) => __awaiter(void 0, void 0, void 0, function* () {
        var _a;
        console.log("User connected:", socket.id);
        try {
            // ✅ Get token from handshake auth
            const token = (_a = socket.handshake.auth) === null || _a === void 0 ? void 0 : _a.token;
            if (!token) {
                console.log("No auth token provided for socket:", socket.id);
                socket.disconnect();
                return;
            }
            const decoded = (0, jsonWebToken_1.verifyToken)(token, process.env.ACCESS_SECRET);
            if (!decoded) {
                console.log("Invalid token for socket:", socket.id);
                socket.disconnect();
                return;
            }
            socket.userRole = decoded.role;
            socket.userId = decoded.userId;
            if (decoded.role === client_1.UserRole.ADMIN || decoded.role === client_1.UserRole.SUPER_ADMIN) {
                adminSockets.set(socket.id, socket);
                console.log(`✅ Admin socket stored: ${socket.id}`);
            }
        }
        catch (error) {
            console.log("Socket auth failed:", error.message);
            socket.disconnect();
        }
        // Chat message event
        socket.on("user_message", (_a) => __awaiter(void 0, [_a], void 0, function* ({ userId, taskId, message }) {
            try {
                const userMessage = yield chat_service_1.ChatService.saveMessage({
                    userId,
                    taskId,
                    role: "user",
                    content: message,
                });
                socket.emit("message_saved", userMessage);
                let collectedResponse = "";
                yield chat_service_1.ChatService.getAIResponseStream(message, (token) => {
                    collectedResponse += token;
                    socket.emit("assistant_message_token", { token });
                });
                const assistantMessage = yield chat_service_1.ChatService.saveMessage({
                    userId,
                    taskId,
                    role: "assistant",
                    content: collectedResponse,
                });
                socket.emit("assistant_message_done", assistantMessage);
            }
            catch (error) {
                console.error("Chat Error:", error);
                socket.emit("error_message", {
                    error: "Something went wrong in chat processing.",
                });
            }
        }));
        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.id);
            adminSockets.delete(socket.id);
        });
    }));
};
exports.initChatSocket = initChatSocket;
// Export helper for other modules
const getAdminSockets = () => Array.from(adminSockets.values());
exports.getAdminSockets = getAdminSockets;
