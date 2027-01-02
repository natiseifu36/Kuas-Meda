ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'Employee';

CREATE TYPE "EmployeeRole" AS ENUM ('FIELD_MANAGER', 'FIELD_ATTENDANT');

ALTER TABLE "User"
  ADD COLUMN "employeeOwnerId" TEXT,
  ADD COLUMN "employeeRole" "EmployeeRole",
  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "User"
  ADD CONSTRAINT "User_employeeOwnerId_fkey"
  FOREIGN KEY ("employeeOwnerId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "User_employeeOwnerId_idx" ON "User"("employeeOwnerId");

CREATE TABLE "EmployeeFieldAssignment" (
  "id" TEXT NOT NULL,
  "employeeId" TEXT NOT NULL,
  "fieldId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EmployeeFieldAssignment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployeeFieldAssignment_employeeId_fieldId_key"
  ON "EmployeeFieldAssignment"("employeeId", "fieldId");
CREATE INDEX "EmployeeFieldAssignment_fieldId_idx"
  ON "EmployeeFieldAssignment"("fieldId");

ALTER TABLE "EmployeeFieldAssignment"
  ADD CONSTRAINT "EmployeeFieldAssignment_employeeId_fkey"
  FOREIGN KEY ("employeeId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeeFieldAssignment"
  ADD CONSTRAINT "EmployeeFieldAssignment_fieldId_fkey"
  FOREIGN KEY ("fieldId") REFERENCES "Field"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "BookingCheckIn" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "fieldId" TEXT NOT NULL,
  "employeeId" TEXT NOT NULL,
  "scannedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BookingCheckIn_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BookingCheckIn_bookingId_key"
  ON "BookingCheckIn"("bookingId");
CREATE INDEX "BookingCheckIn_fieldId_scannedAt_idx"
  ON "BookingCheckIn"("fieldId", "scannedAt");
CREATE INDEX "BookingCheckIn_employeeId_scannedAt_idx"
  ON "BookingCheckIn"("employeeId", "scannedAt");

ALTER TABLE "BookingCheckIn"
  ADD CONSTRAINT "BookingCheckIn_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "Booking"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BookingCheckIn"
  ADD CONSTRAINT "BookingCheckIn_fieldId_fkey"
  FOREIGN KEY ("fieldId") REFERENCES "Field"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BookingCheckIn"
  ADD CONSTRAINT "BookingCheckIn_employeeId_fkey"
  FOREIGN KEY ("employeeId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
