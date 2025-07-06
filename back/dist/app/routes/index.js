"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const admin_route_1 = require("../modules/Admin/admin.route");
const user_route_1 = require("../modules/User/user.route");
const auth_route_1 = require("../modules/Auth/auth.route");
const meta_route_1 = require("../modules/Meta/meta.route");
const plan_route_1 = require("../modules/Plan/plan.route");
const task_route_1 = require("../modules/Task/task.route");
const chat_route_1 = require("../modules/Chat/chat.route");
const route = express_1.default.Router();
const moduleRoutes = [
    {
        path: "/user",
        route: user_route_1.userRoute,
    },
    {
        path: "/admin",
        route: admin_route_1.adminRoute,
    },
    {
        path: "/auth",
        route: auth_route_1.AuthRoute,
    },
    {
        path: "/plan",
        route: plan_route_1.PlanRoute,
    },
    {
        path: "/task",
        route: task_route_1.TaskRoutes
    },
    {
        path: "/chat",
        route: chat_route_1.ChatRoute
    },
    {
        path: "/meta",
        route: meta_route_1.MetaRoute,
    },
];
moduleRoutes.forEach((router) => route.use(router.path, router.route));
exports.default = route;
