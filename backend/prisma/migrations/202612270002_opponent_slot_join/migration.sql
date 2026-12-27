-- Allow two separate team bookings to reference the same opponent-needed slot.
DROP INDEX IF EXISTS "BookingSlot_slotId_key";
CREATE INDEX IF NOT EXISTS "BookingSlot_slotId_idx" ON "BookingSlot"("slotId");
