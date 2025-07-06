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
exports.uploadFileToAI = exports.handleMessage = exports.formatWsError = exports.extractSources = exports.extractAnswer = exports.callAI = exports.handleConversationRequest = exports.createError = void 0;
const axios_1 = __importDefault(require("axios"));
const http_status_1 = __importDefault(require("http-status"));
const prisma_1 = __importDefault(require("../shared/prisma"));
const client_1 = require("@prisma/client");
// Error creation utility
const createError = (message, path, statusCode = http_status_1.default.BAD_REQUEST) => {
    return { message, path, statusCode };
};
exports.createError = createError;
// Handle conversation request
const handleConversationRequest = (ws, sessionId) => __awaiter(void 0, void 0, void 0, function* () {
    const prisma = new client_1.PrismaClient();
    try {
        const conversation = yield prisma.aIChat.findMany({
            where: { sessionId },
            orderBy: { createdAt: "asc" },
            include: { children: true },
        });
        ws.send(JSON.stringify({
            type: "conversation",
            data: conversation,
            sessionId,
        }));
    }
    catch (error) {
        console.error("Error fetching conversation:", error);
        ws.send(JSON.stringify({
            type: "error",
            message: "Failed to fetch conversation",
            statusCode: http_status_1.default.INTERNAL_SERVER_ERROR,
        }));
    }
    finally {
        yield prisma.$disconnect();
    }
});
exports.handleConversationRequest = handleConversationRequest;
// Call AI service
const callAI = (business_idea) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const response = yield axios_1.default.post("http://172.252.13.71:8070/validate", { business_idea }, {
            timeout: 600000,
            headers: { "Content-Type": "application/json" },
        });
        return response.data;
    }
    catch (error) {
        console.error("AI Service Error:", error);
        throw (0, exports.createError)("Failed to get AI response", "aiService", http_status_1.default.INTERNAL_SERVER_ERROR);
    }
});
exports.callAI = callAI;
// Extract answer from AI response
const extractAnswer = (res) => {
    var _a;
    if (!res)
        throw (0, exports.createError)("Empty AI response", "aiResponse");
    // Handle different response formats
    if (typeof res === "string")
        return res;
    if (res.answer)
        return res.answer;
    if (res.response)
        return res.response;
    if ((_a = res.data) === null || _a === void 0 ? void 0 : _a.answer)
        return res.data.answer;
    throw (0, exports.createError)("Invalid AI response format", "aiResponse");
};
exports.extractAnswer = extractAnswer;
// Extract sources from AI response
const extractSources = (res) => {
    var _a;
    if (!res)
        return [];
    // Handle different response formats
    if (Array.isArray(res.sources))
        return res.sources;
    if (Array.isArray(res.data_sources))
        return res.data_sources;
    if (Array.isArray((_a = res.data) === null || _a === void 0 ? void 0 : _a.sources))
        return res.data.sources;
    return [];
};
exports.extractSources = extractSources;
// Format WebSocket error response
const formatWsError = (err) => {
    const isKnown = typeof err === "object" && err !== null && "statusCode" in err;
    return {
        type: "error",
        message: isKnown ? err.message : "Operation failed",
        statusCode: isKnown ? err.statusCode : http_status_1.default.INTERNAL_SERVER_ERROR,
        errors: [
            Object.assign({ path: isKnown ? err.path : "unknown", message: err instanceof Error ? err.message : "Unknown error" }, (process.env.NODE_ENV === "development" && {
                stack: err instanceof Error ? err.stack : undefined,
            })),
        ],
        timestamp: new Date().toISOString(),
    };
};
exports.formatWsError = formatWsError;
new Map();
const handleMessage = (businessIdea, userId, sessionId, isFollowUp, parentId, activeSessions) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const apiResponse = yield (0, exports.callAI)(businessIdea);
        const updatedChat = yield prisma_1.default.$transaction((tx) => __awaiter(void 0, void 0, void 0, function* () {
            const user = yield tx.user.findUnique({ where: { id: userId } });
            if (!user) {
                throw (0, exports.createError)("User not found", "userId", http_status_1.default.NOT_FOUND);
            }
            const now = new Date();
            const firstOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const nextReset = new Date(now.getFullYear(), now.getMonth() + 1, 1);
            // Check and reset quota if needed
            if (!user.monthlyResetAt || user.monthlyResetAt < firstOfThisMonth) {
                yield tx.user.update({
                    where: { id: userId },
                    data: {
                        monthlyRequestCount: 1,
                        monthlyResetAt: nextReset,
                    },
                });
            }
            else if (user.monthlyRequestCount >= 10) {
                throw (0, exports.createError)("Monthly quota exceeded. Wait for next month.", "quota", http_status_1.default.FORBIDDEN);
            }
            else {
                yield tx.user.update({
                    where: { id: userId },
                    data: {
                        monthlyRequestCount: {
                            increment: 1,
                        },
                    },
                });
            }
            const createdChat = yield tx.aIChat.create({
                data: {
                    userId,
                    businessIdea,
                    status: "PROCESSING",
                    sessionId,
                    isFollowUp,
                    parentId,
                },
            });
            const updated = yield tx.aIChat.update({
                where: { id: createdChat.id },
                data: {
                    response: (0, exports.extractAnswer)(apiResponse),
                    status: "COMPLETED",
                },
                include: { children: true },
            });
            return { updated, user };
        }));
        const session = activeSessions === null || activeSessions === void 0 ? void 0 : activeSessions.get(userId);
        if (session) {
            session.ws.send(JSON.stringify({
                type: "message",
                response: updatedChat.updated.response,
            }));
        }
        return updatedChat.updated;
    }
    catch (error) {
        console.error("Transaction error:", error);
        throw error;
    }
});
exports.handleMessage = handleMessage;
const uploadFileToAI = (base64File, fileName) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        // Convert base64 to Blob
        const byteCharacters = atob(base64File.split(",")[1]);
        const byteNumbers = new Array(byteCharacters.length)
            .fill(null)
            .map((_, i) => byteCharacters.charCodeAt(i));
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray]);
        // Create FormData and append the file
        const formData = new FormData();
        formData.append("file", blob, fileName); // <-- field name must be "file"
        const response = yield axios_1.default.post("http://172.252.13.71:8070/upload", formData, {
            timeout: 600000,
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    }
    catch (error) {
        console.error("AI Upload Service Error:", error);
        throw (0, exports.createError)("Failed to process uploaded file", "uploadService", http_status_1.default.INTERNAL_SERVER_ERROR);
    }
});
exports.uploadFileToAI = uploadFileToAI;
