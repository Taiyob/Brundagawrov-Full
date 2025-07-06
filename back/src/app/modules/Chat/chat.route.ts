import express from "express";
import { ChatController } from "./chat.controller";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";

const router = express.Router();

router.get("/:userId", ChatController.getUserConversations);
router.post(
  "/",
  auth(UserRole.ADMIN, UserRole.USER),
  ChatController.createConversation
);
router.put("/:conversationId", ChatController.updateConversation);

export const ChatRoute = router;
