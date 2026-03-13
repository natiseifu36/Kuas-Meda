/*
  Warnings:

  - You are about to drop the column `usr_type` on the `User` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "User" DROP COLUMN "usr_type",
ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'Owner',
ALTER COLUMN "first_login" SET DEFAULT true;

-- CreateTable
CREATE TABLE "Slot" (
    "id" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Slot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Slot_fieldId_startTime_endTime_key" ON "Slot"("fieldId", "startTime", "endTime");

-- AddForeignKey
ALTER TABLE "Slot" ADD CONSTRAINT "Slot_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "Field"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
