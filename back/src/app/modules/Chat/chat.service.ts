import prisma from "../../../shared/prisma";

const getUserConversations = async (userId: string) => {
  const values = await prisma.conversation.findMany({
    where: { userId: userId },
    orderBy: { updatedAt: "desc" },
  });

  return values;
};

const createConversation = async (
  user: any,
  title: string,
  content: string
) => {
  const userinfo = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
  });
  return await prisma.conversation.create({
    data: {
      userId: userinfo.id,
      title,
      preview: content.slice(0, 50),
      content,
    },
  });
};

const updateConversation = async (
  conversationId: string,
  content: string,
  preview?: string,
  isFavorite?: boolean
) => {
  return await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      content,
      preview,
      isFavorite,
    },
  });
};

export const ChatService = {
  getUserConversations,
  createConversation,
  updateConversation,
};
