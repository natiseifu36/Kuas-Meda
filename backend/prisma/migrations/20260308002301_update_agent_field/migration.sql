-- AlterTable
ALTER TABLE "Issue" ADD COLUMN     "agentId" TEXT;

-- CreateIndex
CREATE INDEX "Booking_createdAt_idx" ON "Booking"("createdAt");

-- CreateIndex
CREATE INDEX "Booking_fieldId_idx" ON "Booking"("fieldId");

-- CreateIndex
CREATE INDEX "Booking_userId_idx" ON "Booking"("userId");

-- CreateIndex
CREATE INDEX "Field_ownerId_idx" ON "Field"("ownerId");

-- CreateIndex
CREATE INDEX "Field_createdAt_idx" ON "Field"("createdAt");

-- CreateIndex
CREATE INDEX "Issue_createdAt_idx" ON "Issue"("createdAt");

-- CreateIndex
CREATE INDEX "Issue_status_idx" ON "Issue"("status");

-- CreateIndex
CREATE INDEX "Slot_fieldId_idx" ON "Slot"("fieldId");

-- CreateIndex
CREATE INDEX "Slot_startTime_idx" ON "Slot"("startTime");

-- CreateIndex
CREATE INDEX "Slot_fieldId_startTime_idx" ON "Slot"("fieldId", "startTime");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_approval_idx" ON "User"("approval");
