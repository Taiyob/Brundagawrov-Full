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
exports.ChatService = void 0;
const prisma_1 = __importDefault(require("../../../shared/prisma"));
// const processMessage = async (userId: string, taskId: string, message: string) => {
//   // 1. Save user's message
//   const userMessage = await prisma.message.create({
//     data: {
//       userId,
//       taskId,
//       role: "user",
//       content: message,
//     },
//   });
//   // 2. MOCK AI RESPONSE (Replace this later with LLM API call)
//   const mockAIResponse = `🤖 This is a dummy AI response for: "${message}"`;
//   // 3. Save assistant's response
//   const assistantMessage = await prisma.message.create({
//     data: {
//       userId,
//       taskId,
//       role: "assistant",
//       content: mockAIResponse,
//     },
//   });
//   return {
//     userMessage,
//     assistantMessage,
//   };
// };
const processMessage = (userId, taskId, message) => __awaiter(void 0, void 0, void 0, function* () {
    const userMessage = yield saveMessage({
        userId,
        taskId,
        role: "user",
        content: message,
    });
    let collected = "";
    yield getAIResponseStream(message, (token) => {
        collected += token;
    });
    const assistantMessage = yield saveMessage({
        userId,
        taskId,
        role: "assistant",
        content: collected,
    });
    return {
        userMessage,
        assistantMessage,
    };
});
// const saveMessage = async ({
//   taskId,
//   role,
//   content,
// }: {
//   taskId: string;
//   role: "user" | "assistant";
//   content: string;
// }) => {
//   return await prisma.message.create({
//     data: {
//       taskId,
//       role,
//       content,
//     },
//   });
// };
// const getAIResponse = async (userMessage: string): Promise<string> => {
//   // MOCKED for now
// //   return `🤖 AI says: "${userMessage}" (mock reply)`;
//     return `Echo: ${userMessage}`;
//   // Later, replace this with real API call
// };
const saveMessage = (_a) => __awaiter(void 0, [_a], void 0, function* ({ userId, taskId, role, content, }) {
    const task = yield prisma_1.default.task.findUnique({
        where: { id: taskId },
    });
    if (!task) {
        throw new Error(`Task with ID ${taskId} does not exist`);
    }
    return yield prisma_1.default.message.create({
        data: {
            taskId,
            role,
            content,
            userId, // ✅ This is all you need
        },
    });
});
const getAIResponseStream = (userMessage, onToken) => __awaiter(void 0, void 0, void 0, function* () {
    const fakeResponse = `🤖 Simulated response for "${userMessage}"`;
    for (const char of fakeResponse) {
        yield new Promise((r) => setTimeout(r, 40));
        onToken(char);
    }
});
const getMessagesByTask = (taskId) => __awaiter(void 0, void 0, void 0, function* () {
    return yield prisma_1.default.message.findMany({
        where: { taskId },
        orderBy: { createdAt: "asc" },
    });
});
exports.ChatService = { processMessage, saveMessage, getAIResponseStream, getMessagesByTask };
