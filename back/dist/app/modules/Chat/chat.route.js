"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatRoute = void 0;
const express_1 = __importDefault(require("express"));
//import { ChatController } from "./chat.controller";
const router = express_1.default.Router();
// router.post("/send", ChatController.sendChatMessage);
exports.ChatRoute = router;
