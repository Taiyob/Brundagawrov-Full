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
exports.TaskService = void 0;
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const customApiError_1 = __importDefault(require("../../errors/customApiError"));
const http_status_1 = __importDefault(require("http-status"));
const createTask = (payload, userEmail) => __awaiter(void 0, void 0, void 0, function* () {
    const userInfo = yield prisma_1.default.user.findUniqueOrThrow({
        where: {
            email: userEmail
        }
    });
    if (!userInfo) {
        throw new customApiError_1.default(http_status_1.default.NOT_FOUND, 'User Not Found!!!');
    }
    let title = payload.title;
    // If no custom title is given, generate one based on the first message
    // if (!title && payload.content) {
    //   const completion = await openai.createChatCompletion({
    //     model: "gpt-4",
    //     messages: [
    //       {
    //         role: "system",
    //         content: "Generate a short, meaningful title for a task based on the user's input.",
    //       },
    //       {
    //         role: "user",
    //         content: payload.content,
    //       },
    //     ],
    //   });
    //   title = completion.data.choices[0].message.content?.trim() || "Untitled Task";
    // }
    const result = yield prisma_1.default.$transaction((ts) => __awaiter(void 0, void 0, void 0, function* () {
        var _a, _b, _c;
        const task = yield ts.task.create({
            data: {
                title: payload.title,
                content: payload.content || null,
                isFavorite: (_a = payload.isFavorite) !== null && _a !== void 0 ? _a : false,
                isScheduled: (_b = payload.isScheduled) !== null && _b !== void 0 ? _b : false,
                isPublic: (_c = payload.isPublic) !== null && _c !== void 0 ? _c : false,
                rating: payload.rating,
                userId: userInfo.id,
            },
        });
        return task;
    }));
    return result;
});
const getAllTasks = (userEmail) => __awaiter(void 0, void 0, void 0, function* () {
    const userInfo = yield prisma_1.default.user.findUniqueOrThrow({
        where: { email: userEmail },
    });
    const tasks = yield prisma_1.default.task.findMany({
        where: {
            userId: userInfo.id,
        },
        orderBy: {
            createdAt: 'desc',
        },
    });
    return tasks;
});
const getTaskById = (email, id) => __awaiter(void 0, void 0, void 0, function* () {
    const userInfo = yield prisma_1.default.user.findFirstOrThrow({
        where: {
            email: email
        }
    });
    const task = yield prisma_1.default.task.findUniqueOrThrow({
        where: { id: id, userId: userInfo.id },
    });
    return task;
});
const updateTask = (email, id, payload) => __awaiter(void 0, void 0, void 0, function* () {
    const userInfo = yield prisma_1.default.user.findFirstOrThrow({
        where: {
            email: email
        }
    });
    const updated = yield prisma_1.default.task.update({
        where: { id: id, userId: userInfo.id },
        data: payload,
    });
    return updated;
});
const deleteTask = (email, id) => __awaiter(void 0, void 0, void 0, function* () {
    const userInfo = yield prisma_1.default.user.findFirstOrThrow({
        where: {
            email: email
        }
    });
    const deleted = yield prisma_1.default.task.delete({
        where: { id: id, userId: userInfo.id },
    });
    return deleted;
});
exports.TaskService = {
    createTask,
    getAllTasks,
    getTaskById,
    updateTask,
    deleteTask,
};
