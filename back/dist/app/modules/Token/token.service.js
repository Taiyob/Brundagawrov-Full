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
exports.checkUserTokenLimit = void 0;
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const checkUserTokenLimit = (userId) => __awaiter(void 0, void 0, void 0, function* () {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    //  Get user's plan + token limit
    const user = yield prisma_1.default.user.findUnique({
        where: { id: userId },
        // include: {
        //   plan: true, 
        // },
    });
    // if (!user?.plan) {
    //   throw new Error("No plan assigned to user.");
    // }
    //const tokenLimit = user.plan.tokenLimit;
    const usage = yield prisma_1.default.tokenUsage.findUnique({
        where: {
            userId_month_year: {
                userId,
                month,
                year,
            },
        },
    });
    if (usage && usage.usedCount >= 10) {
        throw new Error("Monthly question limit reached.");
    }
    if (usage) {
        yield prisma_1.default.tokenUsage.update({
            where: {
                userId_month_year: {
                    userId,
                    month,
                    year,
                },
            },
            data: {
                usedCount: { increment: 1 },
            },
        });
    }
    else {
        yield prisma_1.default.tokenUsage.create({
            data: {
                userId,
                month,
                year,
                usedCount: 1,
            },
        });
    }
});
exports.checkUserTokenLimit = checkUserTokenLimit;
