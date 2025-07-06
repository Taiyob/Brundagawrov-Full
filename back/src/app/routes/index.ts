import express from "express";
import { adminRoute } from "../modules/Admin/admin.route";
import { userRoute } from "../modules/User/user.route";
import { AuthRoute } from "../modules/Auth/auth.route";
import { MetaRoute } from "../modules/Meta/meta.route";
import { PlanRoute } from "../modules/Plan/plan.route";
import { TaskRoutes } from "../modules/Task/task.route";
import { ChatRoute } from "../modules/Chat/chat.route";

const route = express.Router();

const moduleRoutes = [
  {
    path: "/user",
    route: userRoute,
  },
  {
    path: "/admin",
    route: adminRoute,
  },
  {
    path: "/auth",
    route: AuthRoute,
  },
  {
    path: "/plan",
    route: PlanRoute,
  },
  {
    path: "/task",
    route: TaskRoutes,
  },
  {
    path: "/chat",
    route: ChatRoute,
  },
  {
    path: "/meta",
    route: MetaRoute,
  },
];

moduleRoutes.forEach((router) => route.use(router.path, router.route));

export default route;
