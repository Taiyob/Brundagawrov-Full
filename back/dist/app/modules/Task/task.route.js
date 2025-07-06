"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskRoutes = void 0;
const express_1 = __importDefault(require("express"));
const task_controller_1 = require("./task.controller");
const auth_1 = __importDefault(require("../../middlewares/auth"));
const client_1 = require("@prisma/client");
const router = express_1.default.Router();
router.post("/", (0, auth_1.default)(client_1.UserRole.USER, client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), task_controller_1.TaskController.createTask);
router.get("/", (0, auth_1.default)(client_1.UserRole.USER, client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), task_controller_1.TaskController.getAllTasks);
router.get("/:id", (0, auth_1.default)(client_1.UserRole.USER, client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), task_controller_1.TaskController.getTaskById);
router.patch("/:id", (0, auth_1.default)(client_1.UserRole.USER, client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), task_controller_1.TaskController.updateTask);
router.delete("/:id", (0, auth_1.default)(client_1.UserRole.USER, client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), task_controller_1.TaskController.deleteTask);
exports.TaskRoutes = router;
