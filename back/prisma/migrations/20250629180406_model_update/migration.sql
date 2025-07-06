/*
  Warnings:

  - You are about to drop the `token_usages` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "Status" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED', 'DELETED');

-- DropForeignKey
ALTER TABLE "token_usages" DROP CONSTRAINT "token_usages_userId_fkey";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "monthlyRequestCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "monthlyResetAt" TIMESTAMP(3);

-- DropTable
DROP TABLE "token_usages";

-- CreateTable
CREATE TABLE "ai_chats" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessIdea" TEXT NOT NULL,
    "response" TEXT,
    "status" "Status" NOT NULL DEFAULT 'PROCESSING',
    "expireAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "sessionId" TEXT NOT NULL DEFAULT '',
    "isFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "parentId" TEXT,

    CONSTRAINT "ai_chats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_chats_userId_idx" ON "ai_chats"("userId");

-- CreateIndex
CREATE INDEX "ai_chats_sessionId_idx" ON "ai_chats"("sessionId");

-- CreateIndex
CREATE INDEX "ai_chats_parentId_idx" ON "ai_chats"("parentId");

-- AddForeignKey
ALTER TABLE "ai_chats" ADD CONSTRAINT "ai_chats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_chats" ADD CONSTRAINT "ai_chats_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ai_chats"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
