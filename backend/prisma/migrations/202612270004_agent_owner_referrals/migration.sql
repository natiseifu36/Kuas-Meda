ALTER TABLE "User" ADD COLUMN "referredByAgentId" TEXT;

CREATE INDEX "User_referredByAgentId_idx" ON "User"("referredByAgentId");

ALTER TABLE "User"
  ADD CONSTRAINT "User_referredByAgentId_fkey"
  FOREIGN KEY ("referredByAgentId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
