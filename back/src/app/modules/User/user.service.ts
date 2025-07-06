import {
  Prisma,
  User,
  UserProfile,
  UserRole,
  UserStatus,
} from "@prisma/client";
import * as bcrypt from "bcrypt";
import prisma from "../../../shared/prisma";
import { fileUploader } from "../../../helper/fileUploader";
import { IFile } from "../../interfaces/file";
import { Request } from "express";
import { IPaginationOptions } from "../../interfaces/pagination";
import calculatePagination from "../../../helper/pagination";
import { userSearchableFileds } from "./user.constant";
import { IAuthUser } from "../../interfaces/common";
import CustomApiError from "../../errors/customApiError";
import httpStatus from "http-status";
import { randomBytes } from "crypto";
import { addHours } from "date-fns";
import config from "../../../config";
import emailSender from "../../../helper/emailSender";

const createUser = async (req: Request): Promise<UserProfile> => {
  const file = req.file as IFile;

  if (file) {
    const uploadToCloudinary = await fileUploader.uploadToCloudinary(file);
    req.body.user.profilePhoto = uploadToCloudinary?.secure_url;
  }

  const hashedPassword: string = await bcrypt.hash(req.body.password, 12);
  const { planId } = req.body;

  if (planId) {
    const existPlan = await prisma.plan.findUnique({ where: { id: planId } });
    if (!existPlan) {
      throw new CustomApiError(httpStatus.NOT_FOUND, `Invalid plan ID`);
    }
  }

  const verificationToken = randomBytes(32).toString("hex");
  const tokenExpiry = addHours(new Date(), 24);

  const userData = {
    email: req.body.user.email,
    password: hashedPassword,
    role: UserRole.USER,
    emailVerificationToken: verificationToken,
    emailVerificationTokenExpires: tokenExpiry,
    isEmailVerified: false,
    ...(planId && { planId }),
  };

  const result = await prisma.$transaction(async (txClient) => {
    const createdUser = await txClient.user.create({ data: userData });
    await txClient.userProfile.create({ data: req.body.user });
    return createdUser;
  });

  // Send verification email
  if (!config.reset_pass_link) {
    throw new Error("RESET_PASS_LINK is not defined in environment variables");
  }

  const link = `${config.reset_pass_link.replace(
    "/reset-pass",
    "/verify-email"
  )}?id=${result.id}&token=${verificationToken}`;

  await emailSender(
    req.body.user.email,
    `
    <p>Hi,</p>
    <p>Please verify your email by clicking <a href="${link}">here</a>.</p>
  `
  );

  return req.body.user;
};

const getAllUser = async (params: any, options: IPaginationOptions) => {
  const { searchTerm, ...filterData } = params;
  const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

  const andConditions: Prisma.UserWhereInput[] = [];

  if (params.searchTerm) {
    andConditions.push({
      OR: userSearchableFileds.map((field) => ({
        [field]: {
          contains: params.searchTerm,
          mode: "insensitive",
        },
      })),
    });
  }

  //console.dir(andConditions, { depth: Infinity });
  if (Object.keys(filterData).length > 0) {
    console.dir(Object.keys(filterData), { depth: Infinity });

    andConditions.push({
      AND: Object.keys(filterData).map((key) => {
        // Debugging logs
        console.log("Filter Data:", filterData);
        console.log("Accessing key:", key, "Value:", (filterData as any)[key]);

        return {
          [key]: {
            equals: (filterData as any)[key],
          },
        };
      }),
    });
  }

  const whereConditions: Prisma.UserWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const result = await prisma.user.findMany({
    where: whereConditions,
    skip,
    take: limit,
    orderBy:
      options.sortBy && options.sortOrder
        ? {
            [options.sortBy]: options.sortOrder,
          }
        : {
            createdAt: "desc",
          },
    select: {
      id: true,
      email: true,
      role: true,
      needPasswordChange: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      userProfile: true,
    },
  });

  const total = await prisma.user.count({
    where: whereConditions,
  });

  return {
    meta: {
      page,
      limit,
      total,
    },
    data: result,
  };
};

const updateUserStatus = async (id: string, data: { status: UserStatus }) => {
  await prisma.user.findUniqueOrThrow({
    where: {
      id: id,
    },
  });

  const result = await prisma.user.update({
    where: {
      id: id,
    },
    data: {
      status: data.status,
    },
  });

  return result;
};

const updateUserRole = async (id: string, data: { role: UserRole }) => {
  await prisma.user.findUniqueOrThrow({
    where: {
      id: id,
    },
  });

  const result = await prisma.user.update({
    where: {
      id: id,
    },
    data: {
      role: data.role,
    },
  });

  return result;
};

const getMyProfile = async (user: IAuthUser) => {
  const userInfo = await prisma.user.findUniqueOrThrow({
    where: {
      email: user?.email,
    },
    select: {
      id: true,
      email: true,
      needPasswordChange: true,
      role: true,
      status: true,
    },
  });

  let profileInfo;

  if (userInfo.role === UserRole.SUPER_ADMIN) {
    profileInfo = await prisma.user.findUnique({
      where: {
        email: userInfo.email,
      },
    });
  } else if (userInfo.role === UserRole.ADMIN) {
    profileInfo = await prisma.user.findUnique({
      where: {
        email: userInfo.email,
      },
    });
  } else if (userInfo.role === UserRole.USER) {
    profileInfo = await prisma.user.findUnique({
      where: {
        email: userInfo.email,
      },
    });
  }

  return { ...userInfo, ...profileInfo };
};

const updateMyProfile = async (user: IAuthUser, req: Request) => {
  const userInfo = await prisma.user.findUniqueOrThrow({
    where: {
      email: user?.email,
      status: UserStatus.ACTIVE,
    },
    include: {
      userProfile: true,
    },
  });

  const file = req.file as IFile;

  if (file) {
    const uploadToCloudinary = await fileUploader.uploadToCloudinary(file);
    req.body.profilePhoto = uploadToCloudinary?.secure_url;
  }

  const { name, contactNumber, profilePhoto } = req.body;

  const updatedProfile = await prisma.userProfile.update({
    where: {
      email: userInfo.email,
    },
    data: {
      ...(name && { name }),
      ...(contactNumber && { contactNumber }),
      ...(profilePhoto && { profilePhoto }),
    },
  });

  return updatedProfile;
};

const deleteUser = async (id: string): Promise<User> => {
  const existUser = await prisma.user.findUnique({
    where: { id },
    include: { userProfile: true },
  });

  if (!existUser) {
    throw new CustomApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const userEmail = existUser.email;

  const deletedUser = await prisma.$transaction(async (txClient) => {
    const profile = await txClient.userProfile.findUnique({
      where: { email: userEmail },
    });

    if (profile) {
      await txClient.userProfile.delete({ where: { email: userEmail } });
    }

    return await txClient.user.delete({ where: { id } });
  });

  return deletedUser;
};

export const UserService = {
  createUser,
  getAllUser,
  updateUserStatus,
  updateUserRole,
  getMyProfile,
  updateMyProfile,
  deleteUser,
};
