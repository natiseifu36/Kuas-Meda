/*
  Warnings:

  - Added the required column `password` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('Admin', 'Owner', 'Agent');

-- AlterTable
ALTER TABLE "Field" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "opening_time" SET DATA TYPE TIME,
ALTER COLUMN "closing_time" SET DATA TYPE TIME,
ALTER COLUMN "break_start" SET DATA TYPE TIME,
ALTER COLUMN "break_end" SET DATA TYPE TIME;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "approval" TEXT NOT NULL DEFAULT 'pending',
ADD COLUMN     "password" TEXT NOT NULL,
ADD COLUMN     "usr_type" "UserRole" NOT NULL DEFAULT 'Owner';
