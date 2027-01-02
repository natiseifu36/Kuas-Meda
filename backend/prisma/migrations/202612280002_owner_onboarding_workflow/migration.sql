ALTER TABLE "User"
  ADD COLUMN "agentLatitude" DOUBLE PRECISION,
  ADD COLUMN "agentLongitude" DOUBLE PRECISION,
  ADD COLUMN "onlineAgreementAcceptedAt" TIMESTAMP(3),
  ADD COLUMN "onlineAgreementVersion" TEXT,
  ADD COLUMN "paperAgreementSignedAt" TIMESTAMP(3),
  ADD COLUMN "trainingCompletedAt" TIMESTAMP(3),
  ADD COLUMN "trainedEmployeeCount" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "User_agentLatitude_agentLongitude_idx" ON "User"("agentLatitude", "agentLongitude");

CREATE TABLE "OwnerAgreementTemplate" (
  "id" TEXT NOT NULL,
  "version" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT false,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OwnerAgreementTemplate_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "OwnerAgreementTemplate_version_key" ON "OwnerAgreementTemplate"("version");
