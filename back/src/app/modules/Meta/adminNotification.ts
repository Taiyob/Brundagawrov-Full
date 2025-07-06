import { Server as SocketIOServer } from "socket.io";
import { User } from "@prisma/client";

let io: SocketIOServer | null = null;

export const registerAdminNotificationSocket = (ioInstance: SocketIOServer) => {
  io = ioInstance;
};

export const emitNewUserRegistered = (user: User) => {
  if (!io) return;
  io.emit("new_user_registered", {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  });
};
