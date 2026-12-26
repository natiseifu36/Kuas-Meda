CREATE TABLE "BookingOtp" (
  "id" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "additionalPhone" TEXT,
  "fieldId" TEXT NOT NULL,
  "slotId" TEXT NOT NULL,
  "termsAccepted" BOOLEAN NOT NULL DEFAULT false,
  "codeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BookingOtp_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "BookingOtp_email_slotId_idx" ON "BookingOtp"("email", "slotId");
CREATE INDEX "BookingOtp_expiresAt_idx" ON "BookingOtp"("expiresAt");
