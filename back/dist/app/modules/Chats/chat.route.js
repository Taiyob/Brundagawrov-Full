"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatRoute = void 0;
const express_1 = __importDefault(require("express"));
const chat_controller_1 = require("./chat.controller");
const route = express_1.default.Router();
route.get("/:taskId/messages", chat_controller_1.ChatController.getMessagesByTask);
route.post("/send", chat_controller_1.ChatController.sendChatMessage);
exports.ChatRoute = route;
