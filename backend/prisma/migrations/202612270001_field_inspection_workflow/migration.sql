CREATE TYPE "FieldOnboardingStatus" AS ENUM (
  'PENDING_INSPECTION',
  'INSPECTION_IN_PROGRESS',
  'CHANGES_REQUIRED',
  'INSPECTED',
  'APPROVED',
  'REJECTED'
);

CREATE TYPE "FieldInspectionStatus" AS ENUM (
  'PASSED',
  'CHANGES_REQUIRED',
  'FAILED'
);

ALTER TABLE "Field"
  ADD COLUMN "hasFloodlights" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "capacity" INTEGER,
  ADD COLUMN "onboardingStatus" "FieldOnboardingStatus" NOT NULL DEFAULT 'PENDING_INSPECTION',
  ADD COLUMN "assignedAgentId" TEXT;

UPDATE "Field" AS f
SET "onboardingStatus" = CASE
  WHEN u."approval" = 'approved' THEN 'APPROVED'::"FieldOnboardingStatus"
  ELSE 'PENDING_INSPECTION'::"FieldOnboardingStatus"
END
FROM "User" AS u
WHERE u."id" = f."ownerId";

CREATE TABLE "FieldInspection" (
  "id" TEXT NOT NULL,
  "fieldId" TEXT NOT NULL,
  "agentId" TEXT NOT NULL,
  "status" "FieldInspectionStatus" NOT NULL,
  "verifiedHasFloodlights" BOOLEAN NOT NULL,
  "verifiedCapacity" INTEGER NOT NULL,
  "verifiedSize" INTEGER NOT NULL,
  "verifiedOpeningHour" INTEGER NOT NULL,
  "verifiedClosingHour" INTEGER NOT NULL,
  "discrepancyNotes" TEXT,
  "evidence" JSONB,
  "inspectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FieldInspection_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Field_assignedAgentId_idx" ON "Field"("assignedAgentId");
CREATE INDEX "Field_onboardingStatus_idx" ON "Field"("onboardingStatus");
CREATE INDEX "FieldInspection_fieldId_inspectedAt_idx" ON "FieldInspection"("fieldId", "inspectedAt");
CREATE INDEX "FieldInspection_agentId_inspectedAt_idx" ON "FieldInspection"("agentId", "inspectedAt");
CREATE INDEX "FieldInspection_status_idx" ON "FieldInspection"("status");

ALTER TABLE "Field"
  ADD CONSTRAINT "Field_assignedAgentId_fkey"
  FOREIGN KEY ("assignedAgentId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "FieldInspection"
  ADD CONSTRAINT "FieldInspection_fieldId_fkey"
  FOREIGN KEY ("fieldId") REFERENCES "Field"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FieldInspection"
  ADD CONSTRAINT "FieldInspection_agentId_fkey"
  FOREIGN KEY ("agentId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
