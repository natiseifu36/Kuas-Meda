ALTER TABLE "Field" ADD COLUMN "slotDurationMinutes" INTEGER NOT NULL DEFAULT 60;
ALTER TABLE "Field" ADD COLUMN "minBookingSlots" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Field" ADD COLUMN "maxBookingSlots" INTEGER NOT NULL DEFAULT 4;
ALTER TABLE "Booking" ADD COLUMN "needsOpponents" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "BookingOtp" ADD COLUMN "slotIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "BookingOtp" ADD COLUMN "needsOpponents" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "BookingSlot" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "slotId" TEXT NOT NULL,
  CONSTRAINT "BookingSlot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BookingSlot_bookingId_slotId_key" ON "BookingSlot"("bookingId", "slotId");
CREATE UNIQUE INDEX "BookingSlot_slotId_key" ON "BookingSlot"("slotId");
CREATE INDEX "BookingSlot_bookingId_idx" ON "BookingSlot"("bookingId");
ALTER TABLE "BookingSlot" ADD CONSTRAINT "BookingSlot_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BookingSlot" ADD CONSTRAINT "BookingSlot_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "Slot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
