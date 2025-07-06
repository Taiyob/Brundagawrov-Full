"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitNewUserRegistered = exports.registerAdminNotificationSocket = void 0;
let io = null;
const registerAdminNotificationSocket = (ioInstance) => {
    io = ioInstance;
};
exports.registerAdminNotificationSocket = registerAdminNotificationSocket;
const emitNewUserRegistered = (user) => {
    if (!io)
        return;
    io.emit("new_user_registered", {
        id: user.id,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
    });
};
exports.emitNewUserRegistered = emitNewUserRegistered;
