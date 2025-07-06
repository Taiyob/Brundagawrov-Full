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
const socket_io_1 = require("socket.io");
const app_1 = __importDefault(require("./app"));
const chat_socket_1 = require("./app/modules/Chat/chat.socket"); // ✅ use register function
const adminNotification_1 = require("./app/modules/Meta/adminNotification");
const chat_webSocket_1 = require("./app/modules/Chats/chat.webSocket");
const port = 5002;
let io;
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        const server = app_1.default.listen(port, () => {
            console.log("Server is running on port:", port);
        });
        (0, chat_webSocket_1.connectWebSocketServer)(server);
        io = new socket_io_1.Server(server, {
            cors: {
                origin: ["http://localhost:5173"],
                methods: ["GET", "POST"],
            },
        });
        // Register notification module with Socket.IO instance
        (0, adminNotification_1.registerAdminNotificationSocket)(io);
        // Initialize chat sockets
        (0, chat_socket_1.initChatSocket)(io);
        const exitHandler = () => {
            if (server) {
                server.close(() => {
                    console.info("Server closed!");
                });
            }
            process.exit(1);
        };
        process.on("uncaughtException", (error) => {
            console.log(error);
            exitHandler();
        });
        process.on("unhandledRejection", (error) => {
            console.log(error);
            exitHandler();
        });
    });
}
main();
