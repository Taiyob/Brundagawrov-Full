import { UserStatus } from "@prisma/client";
import { createToken, verifyToken } from "../../../helper/jsonWebToken";
import prisma from "../../../shared/prisma";
import * as bcrypt from "bcrypt";
import CustomApiError from "../../errors/customApiError";
import httpStatus from "http-status";
import config from "../../../config";
import { Secret } from "jsonwebtoken";
import emailSender from "../../../helper/emailSender";
import { addActiveSession, removeActiveSession } from "../Meta/meta.service";
import { emitNewUserRegistered } from "../Meta/adminNotification";

const verifyEmail = async (id: string, token: string) => {
  const user = await prisma.user.findUniqueOrThrow({ where: { id } });

  if (
    user.emailVerificationToken !== token ||
    !user.emailVerificationTokenExpires ||
    user.emailVerificationTokenExpires < new Date()
  ) {
    throw new CustomApiError(
      httpStatus.BAD_REQUEST,
      "Invalid or expired verification token"
    );
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: {
      isEmailVerified: true,
      emailVerificationToken: null,
      emailVerificationTokenExpires: null,
    },
  });

  emitNewUserRegistered(updatedUser);

  return { email: user.email };
};

const loginUser = async (payLoad: { email: string; password: string }) => {
  const existUser = await prisma.user.findUniqueOrThrow({
    where: {
      email: payLoad.email,
      status: UserStatus.ACTIVE,
    },
  });

  if (!existUser.isEmailVerified) {
    throw new CustomApiError(
      httpStatus.UNAUTHORIZED,
      "Please verify your email before logging in."
    );
  }

  const isPasswordMatch: boolean = await bcrypt.compare(
    payLoad.password,
    existUser.password
  );

  if (!isPasswordMatch) {
    throw new Error("Password is incorrect, please give correct passrord!!!");
  }

  const accessToken = createToken(
    existUser.id,
    existUser.email,
    existUser.role,
    process.env.ACCESS_SECRET as string,
    900000
  );

  const refreshToken = createToken(
    existUser.id,
    existUser.email,
    existUser.role,
    process.env.REFRESH_SECRET as string,
    172800000
  );

  addActiveSession(existUser.id);

  const result = {
    accessToken: accessToken,
    refreshToken: refreshToken,
    needPasswordChange: existUser.needPasswordChange,
    user: existUser,
  };
  console.log(result);

  return result;
};

const refreshToken = async (token: string) => {
  let decodedData;
  try {
    decodedData = verifyToken(token, process.env.REFRESH_SECRET as string);
  } catch (error) {
    throw new Error("You are not authorized!");
  }

  const isUserExist = await prisma.user.findUniqueOrThrow({
    where: {
      email: decodedData?.email,
      status: UserStatus.ACTIVE,
    },
  });

  const accessToken = createToken(
    isUserExist.id,
    isUserExist.email,
    isUserExist.role,
    process.env.ACCESS_SECRET as string,
    900000
  );

  return {
    accessToken: accessToken,
    needPasswordChange: isUserExist.needPasswordChange,
  };
};

const changePassword = async (user: any, payLoad: any) => {
  const isUserExist = await prisma.user.findUniqueOrThrow({
    where: {
      email: user.email,
      status: UserStatus.ACTIVE,
    },
  });

  const isPasswordMatch: boolean = await bcrypt.compare(
    payLoad.oldPassword,
    isUserExist.password
  );

  if (!isPasswordMatch) {
    throw new CustomApiError(
      httpStatus.FORBIDDEN,
      "Your previous password is incorrect, please give correct passrord!!!"
    );
  }

  const hashedPassword: string = await bcrypt.hash(payLoad.newPassword, 12);

  await prisma.user.update({
    where: {
      email: user.email,
    },
    data: {
      password: hashedPassword,
      needPasswordChange: false,
    },
  });

  return {
    message: "Password changed successfully",
  };
};

const forgotPassword = async (payLoad: { email: string }) => {
  const isUserExist = await prisma.user.findUniqueOrThrow({
    where: {
      email: payLoad.email,
      status: UserStatus.ACTIVE,
    },
  });

  if (!isUserExist) {
    throw new CustomApiError(
      httpStatus.UNAUTHORIZED,
      "Ihis user is not exist, email is wrong, please give expected email!!!"
    );
  }

  const resetPassToken = createToken(
    isUserExist.id,
    isUserExist.email,
    isUserExist.role,
    config.jwt.reset_secret as Secret,
    300000
  );

  const resetPassLink =
    config.reset_pass_link + `?id=${isUserExist.id}&token=${resetPassToken}`;

  await emailSender(
    isUserExist.email,
    `
      <div>
        <p>Dear User,</p>
        <p>
          Your Password reset link
          <a href=${resetPassLink}>
            Reset Password
          </a>
        </p>
      </div>
    `
  );
};

const resetPassword = async (
  token: string,
  payLoad: { id: string; password: string }
) => {
  const isUserExist = await prisma.user.findUniqueOrThrow({
    where: {
      id: payLoad.id,
      status: UserStatus.ACTIVE,
    },
  });

  if (!isUserExist) {
    throw new CustomApiError(
      httpStatus.NOT_FOUND,
      "Ihis user is not exist, email is wrong, please give expected email!!!"
    );
  }

  const isValidToken = verifyToken(token, config.jwt.reset_secret as Secret);
  if (!isValidToken) {
    throw new CustomApiError(
      httpStatus.FORBIDDEN,
      "Ihis user is not exist, email is wrong, please give expected email!!!"
    );
  }

  const hashedPassword: string = await bcrypt.hash(payLoad.password, 12);

  const result = await prisma.user.update({
    where: {
      id: payLoad.id,
    },
    data: {
      password: hashedPassword,
      needPasswordChange: false,
    },
  });

  return result;
};

const logoutUser = async (refreshToken: string) => {
  let decodedData;
  try {
    decodedData = verifyToken(
      refreshToken,
      process.env.REFRESH_SECRET as string
    );
  } catch (error) {
    throw new CustomApiError(
      httpStatus.FORBIDDEN,
      "Invalid or expired refresh token."
    );
  }

  const isUserExist = await prisma.user.findUnique({
    where: {
      email: decodedData.email,
      status: UserStatus.ACTIVE,
    },
  });

  if (!isUserExist) {
    throw new CustomApiError(httpStatus.NOT_FOUND, "User not found.");
  }

  // You can add additional logic here to track token invalidation (e.g., adding the token to a blacklist)
  // If you want to blacklist tokens server-side, you can create a table for blacklisted tokens.

  removeActiveSession(isUserExist.id);

  // For now, just return success
  return { message: "Logged out successfully" };
};

export const AuthService = {
  verifyEmail,
  loginUser,
  refreshToken,
  changePassword,
  forgotPassword,
  resetPassword,
  logoutUser,
};
