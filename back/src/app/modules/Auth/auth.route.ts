import express from "express";
import { AuthController } from "./auth.controller";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";

const route = express.Router();

route.get("/verify-email", AuthController.verifyEmail);
route.post("/login", AuthController.loginUserFromDB);
route.post("/refresh-token", AuthController.refreshToken);

route.post(
  "/change-password",
  auth(UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.USER),
  AuthController.changePassword
);

route.post("/forgot-password", AuthController.forgotPassword);
route.post("/reset-password", AuthController.resetPassword);

route.post("/logout", AuthController.logoutUser);

export const AuthRoute = route;
