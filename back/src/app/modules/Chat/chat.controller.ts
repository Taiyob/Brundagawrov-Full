import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import { ChatService } from "./chat.service";

const getUserConversations = catchAsync(async (req, res) => {
  const { userId } = req.params;
  const data = await ChatService.getUserConversations(userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Fetched conversations",
    data,
  });
});

const createConversation = catchAsync(async (req, res) => {
  const { title, content } = req.body;
  const user = req.user;
  console.log("from User finding controller", user);
  const result = await ChatService.createConversation(user, title, content);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Conversation created",
    data: result,
  });
});

const updateConversation = catchAsync(async (req, res) => {
  const { conversationId } = req.params;
  const { content, preview, isFavorite } = req.body;

  const result = await ChatService.updateConversation(
    conversationId,
    content,
    preview,
    isFavorite
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Conversation updated",
    data: result,
  });
});

export const ChatController = {
  getUserConversations,
  createConversation,
  updateConversation,
};
