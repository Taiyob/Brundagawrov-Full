import prisma from "../../../shared/prisma";
import { IAuthUser } from "../../interfaces/common";
import { UserRole, PaymentStatus } from "@prisma/client";

// Active session tracking (in-memory store, ideally Redis in production)
const activeUserSessions = new Set<string>();

const fetchDashboardMetaData = async (user: IAuthUser) => {
  let metaData;
  switch (user?.role) {
    case UserRole.SUPER_ADMIN:
    case UserRole.ADMIN:
      metaData = await getAdminOrSuperAdminMetaData();
      break;
    default:
      throw new Error("Unauthorized access");
  }
  return metaData;
};

const getAdminOrSuperAdminMetaData = async () => {
  const totalUsers = await prisma.user.count();
  const totalTasks = await prisma.task.count();
  const totalMessages = await prisma.message.count();

  const totalRevenue = await prisma.payment.aggregate({
    _sum: { amount: true },
    where: { status: PaymentStatus.PAID },
  });

  const barChartData = await getMonthlyTaskCount();
  const pieChartData = await getUserStatusPieChart();

  return {
    totalUsers,
    totalTasks,
    totalMessages,
    totalRevenue: totalRevenue._sum.amount || 0,
    currentlyLoggedInUsers: Array.from(activeUserSessions),
    currentlyLoggedInCount: activeUserSessions.size,
    barChartData,
    pieChartData,
  };
};

const getMonthlyTaskCount = async () => {
  const taskCountsByMonth: { month: Date; count: number }[] =
    await prisma.$queryRaw`
      SELECT DATE_TRUNC('month', "createdAt") AS month,
      COUNT(*)::int AS count
      FROM "tasks"
      GROUP BY month
      ORDER BY month ASC;
    `;
  return taskCountsByMonth;
};

const getUserStatusPieChart = async () => {
  const statusCounts = await prisma.user.groupBy({
    by: ["status"],
    _count: { id: true },
  });

  return statusCounts.map(({ status, _count }) => ({
    status,
    count: Number(_count.id),
  }));
};

// Track login/logout sessions from auth controller
export const addActiveSession = (userId: string) => {
  activeUserSessions.add(userId);
};

export const removeActiveSession = (userId: string) => {
  activeUserSessions.delete(userId);
};

export const MetaService = {
  fetchDashboardMetaData,
  addActiveSession,
  removeActiveSession,
};
