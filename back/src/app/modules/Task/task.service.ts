import prisma from "../../../shared/prisma";
import { Task } from "@prisma/client";
import CustomApiError from "../../errors/customApiError";
import httpStatus from "http-status";

interface ICreateTaskInput {
  title: string;
  content?: string | null;
  isFavorite?: boolean;
  isScheduled?: boolean;
  isPublic?: boolean;
  rating?: number;
}

const createTask = async (payload: ICreateTaskInput, userEmail: string) => {
  const userInfo = await prisma.user.findUniqueOrThrow({
    where: {
        email: userEmail
    }
  })

  if(!userInfo) {
    throw new CustomApiError(httpStatus.NOT_FOUND, 'User Not Found!!!')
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

  const result = await prisma.$transaction(async (ts) => {
  const task = await ts.task.create({
    data: {
      title: payload.title,
      content: payload.content || null,
      isFavorite: payload.isFavorite ?? false,
      isScheduled: payload.isScheduled ?? false,
      isPublic: payload.isPublic ?? false,
      rating: payload.rating,
      userId: userInfo.id,
    },
  });
    return task; 
  });

  return result;

};

const getAllTasks = async (userEmail: string) => {
  const userInfo = await prisma.user.findUniqueOrThrow({
    where: { email: userEmail },
  });
  const tasks = await prisma.task.findMany({
    where: {
      userId: userInfo.id,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
 
  return tasks;
};

const getTaskById = async (email:string, id: string) => {
  const userInfo = await prisma.user.findFirstOrThrow({
    where: {
      email: email
    }
  })
  const task = await prisma.task.findUniqueOrThrow({
    where: { id: id, userId: userInfo.id },
  });
  return task;
};

const updateTask = async (email: string, id: string, payload: Partial<Task>) => {
  const userInfo = await prisma.user.findFirstOrThrow({
    where: {
      email: email
    }
  })
  const updated = await prisma.task.update({
    where: { id: id, userId: userInfo.id },
    data: payload,
  });
  return updated;
};

const deleteTask = async (email:string, id: string) => {
  const userInfo = await prisma.user.findFirstOrThrow({
    where: {
      email: email
    }
  })
  const deleted = await prisma.task.delete({
     where: { id: id, userId: userInfo.id },
  });
  return deleted;
};

export const TaskService = {
  createTask,
  getAllTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
