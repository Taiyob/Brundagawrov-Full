"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetaService = exports.removeActiveSession = exports.addActiveSession = void 0;
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const client_1 = require("@prisma/client");
// Active session tracking (in-memory store, ideally Redis in production)
const activeUserSessions = new Set();
const fetchDashboardMetaData = (user) => __awaiter(void 0, void 0, void 0, function* () {
    let metaData;
    switch (user === null || user === void 0 ? void 0 : user.role) {
        case client_1.UserRole.SUPER_ADMIN:
        case client_1.UserRole.ADMIN:
            metaData = yield getAdminOrSuperAdminMetaData();
            break;
        default:
            throw new Error("Unauthorized access");
    }
    return metaData;
});
const getAdminOrSuperAdminMetaData = () => __awaiter(void 0, void 0, void 0, function* () {
    const totalUsers = yield prisma_1.default.user.count();
    const totalTasks = yield prisma_1.default.task.count();
    const totalMessages = yield prisma_1.default.message.count();
    const totalRevenue = yield prisma_1.default.payment.aggregate({
        _sum: { amount: true },
        where: { status: client_1.PaymentStatus.PAID },
    });
    const barChartData = yield getMonthlyTaskCount();
    const pieChartData = yield getUserStatusPieChart();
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
});
const getMonthlyTaskCount = () => __awaiter(void 0, void 0, void 0, function* () {
    const taskCountsByMonth = yield prisma_1.default.$queryRaw `
      SELECT DATE_TRUNC('month', "createdAt") AS month,
      COUNT(*)::int AS count
      FROM "tasks"
      GROUP BY month
      ORDER BY month ASC;
    `;
    return taskCountsByMonth;
});
const getUserStatusPieChart = () => __awaiter(void 0, void 0, void 0, function* () {
    const statusCounts = yield prisma_1.default.user.groupBy({
        by: ["status"],
        _count: { id: true },
    });
    return statusCounts.map(({ status, _count }) => ({
        status,
        count: Number(_count.id),
    }));
});
// Track login/logout sessions from auth controller
const addActiveSession = (userId) => {
    activeUserSessions.add(userId);
};
exports.addActiveSession = addActiveSession;
const removeActiveSession = (userId) => {
    activeUserSessions.delete(userId);
};
exports.removeActiveSession = removeActiveSession;
exports.MetaService = {
    fetchDashboardMetaData,
    addActiveSession: exports.addActiveSession,
    removeActiveSession: exports.removeActiveSession,
};
