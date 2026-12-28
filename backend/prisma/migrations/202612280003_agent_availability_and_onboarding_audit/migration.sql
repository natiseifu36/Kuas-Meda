ALTER TABLE "User"
  ADD COLUMN "agentAvailableForInspections" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "onboardingCompletedByAgentId" TEXT;

CREATE INDEX "User_agentAvailableForInspections_idx" ON "User"("agentAvailableForInspections");
CREATE INDEX "User_onboardingCompletedByAgentId_idx" ON "User"("onboardingCompletedByAgentId");

ALTER TABLE "User"
  ADD CONSTRAINT "User_onboardingCompletedByAgentId_fkey"
  FOREIGN KEY ("onboardingCompletedByAgentId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
