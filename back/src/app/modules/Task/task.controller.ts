import { Request, Response } from "express";
import catchAsync from "../../../shared/catchAsync";
import sendResponse from "../../../shared/sendResponse";
import httpStatus from "http-status";
import { TaskService } from "./task.service";
import { IAuthUser } from "../../interfaces/common";

const createTask = catchAsync(async (req: Request & { user?: IAuthUser }, res: Response) => {
  const result = await TaskService.createTask(req.body, req.user!.email);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Task created successfully!",
    data: result,
  });
});

const getAllTasks = catchAsync(async (req: Request & { user?: IAuthUser }, res: Response) => {
  const result = await TaskService.getAllTasks(req.user!.email);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Tasks retrieved successfully!",
    data: result,
  });
});

const getTaskById = catchAsync(async (req: Request & { user?: IAuthUser }, res: Response) => {
  const result = await TaskService.getTaskById(req.user!.email, req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Task retrieved successfully!",
    data: result,
  });
});

const updateTask = catchAsync(async (req: Request & { user?: IAuthUser }, res: Response) => {
  const result = await TaskService.updateTask(req.user!.email, req.params.id, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Task updated successfully!",
    data: result,
  });
});

const deleteTask = catchAsync(async (req: Request & { user?: IAuthUser }, res: Response) => {
  const result = await TaskService.deleteTask(req.user!.email, req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Task deleted successfully!",
    data: result,
  });
});

export const TaskController = {
  createTask,
  getAllTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
