-- SlotLock table
CREATE TABLE IF NOT EXISTS "SlotLock" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "fieldId" text NOT NULL,
  "slotId" text NOT NULL,
  "date" TIMESTAMP NOT NULL,
  "lockedUntil" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP DEFAULT now(),
  CONSTRAINT fk_field FOREIGN KEY("fieldId") REFERENCES "Field"("id"),
  CONSTRAINT fk_slot FOREIGN KEY("slotId") REFERENCES "Slot"("id")
);

-- Booking table
CREATE TABLE IF NOT EXISTS "Booking" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "fieldId" text NOT NULL,
  "slotId" text NOT NULL,
  "userId" text NOT NULL,
  "totalPrice" FLOAT NOT NULL,
  "paymentCode" CHAR(6),
  "status" VARCHAR(20) DEFAULT 'pending',
  "date" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP DEFAULT now(),
  "updatedAt" TIMESTAMP DEFAULT now(),
  CONSTRAINT fk_field_booking FOREIGN KEY("fieldId") REFERENCES "Field"("id"),
  CONSTRAINT fk_slot_booking FOREIGN KEY("slotId") REFERENCES "Slot"("id"),
  CONSTRAINT fk_user_booking FOREIGN KEY("userId") REFERENCES "User"("id")
);